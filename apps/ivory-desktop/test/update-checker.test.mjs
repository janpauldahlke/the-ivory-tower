import test from 'node:test'
import assert from 'node:assert/strict'
import {
  ALLOWED_MAILTO_PREFIX,
  ALLOWED_RELEASE_PREFIX,
  checkForUpdates,
  compareSemver,
  isAllowedExternalUrl,
  pickPlatformAsset,
} from '../src/update-checker.mjs'

const RELEASE_HTML_URL = `${ALLOWED_RELEASE_PREFIX}releases/tag/v0.3.0`
const DL_PREFIX = `${ALLOWED_RELEASE_PREFIX}releases/download/v0.3.0/`

test('compareSemver handles equal, newer, older, v-prefix, and prereleases', () => {
  assert.equal(compareSemver('0.2.9', '0.2.9'), 0)
  assert.equal(compareSemver('v0.2.9', '0.2.9'), 0)
  assert.equal(compareSemver('0.2.9', 'v0.2.9'), 0)

  assert.equal(compareSemver('0.2.9', '0.2.10'), -1)
  assert.equal(compareSemver('0.2.9', '0.3.0'), -1)
  assert.equal(compareSemver('v0.9.9', 'v1.0.0'), -1)

  assert.equal(compareSemver('0.3.0', '0.2.9'), 1)
  assert.equal(compareSemver('1.0.0', '0.9.9'), 1)
  assert.equal(compareSemver('v0.2.10', 'v0.2.9'), 1)

  // Prerelease precedence
  assert.equal(compareSemver('0.3.0-rc.1', '0.3.0'), -1)
  assert.equal(compareSemver('0.3.0', '0.3.0-rc.1'), 1)
  assert.equal(compareSemver('0.3.0-alpha.1', '0.3.0-alpha.2'), -1)
  assert.equal(compareSemver('0.3.0-alpha.2', '0.3.0-alpha.10'), -1)
  assert.equal(compareSemver('0.3.0-alpha.1', '0.3.0-beta.1'), -1)
  assert.equal(compareSemver('0.3.0-rc.1', 'v0.3.0-rc.1'), 0)
})

test('isAllowedExternalUrl accepts repo GitHub URLs and support mailto, rejects unsafe URLs', () => {
  assert.equal(isAllowedExternalUrl(RELEASE_HTML_URL), true)
  assert.equal(isAllowedExternalUrl(`${DL_PREFIX}Ivory-Tower-0.3.0-arm64.dmg`), true)
  assert.equal(isAllowedExternalUrl(ALLOWED_MAILTO_PREFIX), true)
  assert.equal(isAllowedExternalUrl(`${ALLOWED_MAILTO_PREFIX}?subject=Feedback`), true)

  // Rejected origins, schemes, traversal, other mailto, and control chars
  assert.equal(isAllowedExternalUrl('https://evil.example'), false)
  assert.equal(isAllowedExternalUrl('https://evil.example/janpauldahlke/the-ivory-tower/'), false)
  assert.equal(isAllowedExternalUrl('https://github.com/other/repo/releases'), false)
  assert.equal(
    isAllowedExternalUrl('https://github.com/janpauldahlke/the-ivory-tower/../../other/repo'),
    false,
  )
  assert.equal(isAllowedExternalUrl('javascript:alert(1)'), false)
  assert.equal(isAllowedExternalUrl('file:///etc/passwd'), false)
  assert.equal(isAllowedExternalUrl('mailto:other@example.com'), false)
  assert.equal(isAllowedExternalUrl('mailto:support@the-ivory-tower.app.evil.com'), false)
  assert.equal(isAllowedExternalUrl(`${RELEASE_HTML_URL}\r\n`), false)
  assert.equal(isAllowedExternalUrl(`${ALLOWED_MAILTO_PREFIX}?subject=hi\ncc=evil@example.com`), false)
  assert.equal(isAllowedExternalUrl(`${ALLOWED_MAILTO_PREFIX}\0`), false)
  assert.equal(isAllowedExternalUrl(''), false)
  assert.equal(isAllowedExternalUrl(null), false)
})

test('pickPlatformAsset selects darwin-arm64, win32-x64, and linux-x64 (AppImage vs .deb)', () => {
  const assets = [
    { name: 'Ivory-Tower-0.3.0-x64.dmg', browser_download_url: `${DL_PREFIX}Ivory-Tower-0.3.0-x64.dmg` },
    { name: 'Ivory-Tower-0.3.0-arm64.dmg', browser_download_url: `${DL_PREFIX}Ivory-Tower-0.3.0-arm64.dmg` },
    { name: 'Ivory-Tower-Setup-0.3.0.exe', browser_download_url: `${DL_PREFIX}Ivory-Tower-Setup-0.3.0.exe` },
    { name: 'Ivory-Tower-0.3.0-amd64.deb', browser_download_url: `${DL_PREFIX}Ivory-Tower-0.3.0-amd64.deb` },
    { name: 'Ivory-Tower-0.3.0-x86_64.AppImage', browser_download_url: `${DL_PREFIX}Ivory-Tower-0.3.0-x86_64.AppImage` },
  ]

  assert.equal(
    pickPlatformAsset(assets, 'darwin', 'arm64', RELEASE_HTML_URL, false),
    `${DL_PREFIX}Ivory-Tower-0.3.0-arm64.dmg`,
  )
  assert.equal(
    pickPlatformAsset(assets, 'darwin', 'x64', RELEASE_HTML_URL, false),
    `${DL_PREFIX}Ivory-Tower-0.3.0-x64.dmg`,
  )
  assert.equal(
    pickPlatformAsset(assets, 'win32', 'x64', RELEASE_HTML_URL, false),
    `${DL_PREFIX}Ivory-Tower-Setup-0.3.0.exe`,
  )
  assert.equal(
    pickPlatformAsset(assets, 'linux', 'x64', RELEASE_HTML_URL, true),
    `${DL_PREFIX}Ivory-Tower-0.3.0-x86_64.AppImage`,
  )
  assert.equal(
    pickPlatformAsset(assets, 'linux', 'x64', RELEASE_HTML_URL, false),
    `${DL_PREFIX}Ivory-Tower-0.3.0-amd64.deb`,
  )

  // Linux falls back to .AppImage when no .deb is present
  const appImageOnly = assets.filter((a) => !a.name.endsWith('.deb'))
  assert.equal(
    pickPlatformAsset(appImageOnly, 'linux', 'x64', RELEASE_HTML_URL, false),
    `${DL_PREFIX}Ivory-Tower-0.3.0-x86_64.AppImage`,
  )
})

test('checkForUpdates returns update-available with headers and capped releaseNotesSummary', async () => {
  let capturedUrl = null
  let capturedInit = null
  const longNotes = `# Release v0.3.0\n\n${'Great **improvements** to [Galley](https://example.com) and desktop shell. '.repeat(20)}`

  const result = await checkForUpdates({
    currentVersion: '0.2.9',
    platform: 'darwin',
    arch: 'arm64',
    fetchImpl: async (url, init) => {
      capturedUrl = url
      capturedInit = init
      return {
        ok: true,
        status: 200,
        json: async () => ({
          tag_name: 'v0.3.0',
          html_url: RELEASE_HTML_URL,
          body: longNotes,
          assets: [
            { name: 'Ivory-Tower-0.3.0-arm64.dmg', browser_download_url: `${DL_PREFIX}Ivory-Tower-0.3.0-arm64.dmg` },
          ],
        }),
      }
    },
  })

  assert.equal(
    capturedUrl,
    'https://api.github.com/repos/janpauldahlke/the-ivory-tower/releases/latest',
  )
  assert.equal(capturedInit.headers.Accept, 'application/vnd.github+json')
  assert.equal(capturedInit.headers['User-Agent'], 'IvoryTower/0.2.9')
  assert.ok(capturedInit.signal)

  assert.equal(result.ok, true)
  assert.equal(result.status, 'update-available')
  assert.equal(result.currentVersion, '0.2.9')
  assert.equal(result.latestVersion, '0.3.0')
  assert.equal(result.releaseUrl, RELEASE_HTML_URL)
  assert.equal(result.downloadUrl, `${DL_PREFIX}Ivory-Tower-0.3.0-arm64.dmg`)
  assert.ok(typeof result.releaseNotesSummary === 'string')
  assert.ok(result.releaseNotesSummary.length <= 400)
})

test('checkForUpdates returns up-to-date when currentVersion >= latestVersion', async () => {
  const result = await checkForUpdates({
    currentVersion: '0.3.0',
    platform: 'linux',
    arch: 'x64',
    isAppImage: true,
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v0.3.0',
        html_url: RELEASE_HTML_URL,
        body: 'Current release',
        assets: [],
      }),
    }),
  })

  assert.equal(result.ok, true)
  assert.equal(result.status, 'up-to-date')
  assert.equal(result.currentVersion, '0.3.0')
  assert.equal(result.latestVersion, '0.3.0')
})

test('checkForUpdates fails open on timeout/offline network errors without throwing', async () => {
  const result = await checkForUpdates({
    currentVersion: '0.2.9',
    fetchImpl: async () => {
      throw new DOMException('The operation was aborted due to timeout', 'TimeoutError')
    },
  })

  assert.equal(result.ok, false)
  assert.equal(result.status, 'error')
  assert.equal(result.currentVersion, '0.2.9')
  assert.match(result.error ?? '', /timeout|aborted/i)
})

test('checkForUpdates rejects spoofed asset URLs and falls back to validated release html_url', async () => {
  const result = await checkForUpdates({
    currentVersion: '0.2.9',
    platform: 'win32',
    arch: 'x64',
    fetchImpl: async () => ({
      ok: true,
      status: 200,
      json: async () => ({
        tag_name: 'v0.3.0',
        html_url: RELEASE_HTML_URL,
        assets: [
          {
            name: 'Ivory-Tower-Setup-0.3.0.exe',
            browser_download_url: 'https://evil.example/Ivory-Tower-Setup-0.3.0.exe',
          },
        ],
      }),
    }),
  })

  assert.equal(result.ok, true)
  assert.equal(result.status, 'update-available')
  assert.equal(result.releaseUrl, RELEASE_HTML_URL)
  assert.equal(result.downloadUrl, RELEASE_HTML_URL)
})
