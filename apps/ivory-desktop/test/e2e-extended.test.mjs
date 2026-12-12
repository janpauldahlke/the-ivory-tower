/**
 * Ivory Tower Desktop — Extended Sprint 3 & Track C Playwright E2E Suite (<25s).
 *
 * Zero LLM calls, zero vision tokens, isolated DSH_IVORY_HOME + IVORY_FUNDUS_DIR.
 * Covers the rich Sprint 3 + Track C UI journeys while keeping `desktop:e2e` (<20s) fast:
 *   1. Plane 3 Ivory Tower Drawer: 8 leaves healthy, dsh-echo mode toggle, desktop update row
 *   2. Track C Tier-1 Opt-In Error Reporting: completion card (GitHub/Email/Folder) + URL allowlist
 *   3. Bidirectional Galley <-> Fundus Spotlight: between-block '+' gap -> From Library -> 1-click insert
 *   4. Paper-Card Overlay: 90ms block handoff + outside-click close + zero page/API errors
 */
import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { _electron as electron } from 'playwright-core'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_ROOT = resolve(__dirname, '..')
const require = createRequire(import.meta.url)

describe('Ivory Tower Desktop — Extended Sprint 3 & Track C E2E (4 journeys)', { timeout: 75_000 }, () => {
  let tmpRoot
  let electronApp
  let page
  const pageErrors = []
  const failedApiResponses = []

  before(async () => {
    tmpRoot = mkdtempSync(join(tmpdir(), 'ivory-e2e-ext-'))
    const dshHome = join(tmpRoot, 'Ivory Tower', 'dsh-home')
    const coursesRoot = join(tmpRoot, 'IvoryTower', 'Courses')
    const fundusDir = join(tmpRoot, 'fundus-vault')
    const userDataDir = join(tmpRoot, 'electron-userdata')
    const executablePath = process.env.IVORY_E2E_EXECUTABLE || require('electron')
    const args = process.env.IVORY_E2E_EXECUTABLE
      ? [`--user-data-dir=${userDataDir}`, '--no-sandbox']
      : [APP_ROOT, `--user-data-dir=${userDataDir}`, '--no-sandbox']

    electronApp = await electron.launch({
      executablePath,
      args,
      env: {
        ...process.env,
        IVORY_DESKTOP_E2E: '1',
        DSH_IVORY_HOME: dshHome,
        IVORY_COURSES_ROOT: coursesRoot,
        IVORY_FUNDUS_DIR: fundusDir,
      },
      timeout: 30_000,
    })

    page = await electronApp.firstWindow()
    page.on('pageerror', (err) => pageErrors.push(err.message || String(err)))
    page.on('response', (res) => {
      const url = res.url()
      if (url.includes('/api/') && res.status() >= 400) {
        failedApiResponses.push(`${res.status()} ${url}`)
      }
    })

    await page.waitForFunction(
      () => window.location.protocol === 'http:' && window.location.hostname === '127.0.0.1',
      undefined,
      { timeout: 25_000 },
    )
    await page.waitForSelector('style[data-ivory-shell], .ivory-status-bar, .ivory-shelf', {
      timeout: 15_000,
    })
  })

  after(async () => {
    if (electronApp) {
      await electronApp.close()
    }
    if (tmpRoot) {
      rmSync(tmpRoot, { recursive: true, force: true })
    }
  })

  it('1. Plane 3 Ivory Tower Drawer probes all 8 leaves, toggles dsh-echo mode, and exposes desktop update row', async () => {
    const towerBtn = page.locator('.ivory-leaves-tower-plaque').first()
    await towerBtn.waitFor({ state: 'visible', timeout: 10_000 })
    await towerBtn.click()

    const modal = page.locator('[data-testid="ivory-leaves-modal"]')
    await modal.waitFor({ state: 'visible', timeout: 5_000 })

    // Wait for all 8 leaf rows to finish probing (none stuck on 'checking' or 'fault')
    await page.waitForFunction(
      () => {
        const rows = [...document.querySelectorAll('[data-testid^="ivory-leaf-row-"]')]
        return (
          rows.length >= 8 &&
          rows.every((el) => {
            const st = el.getAttribute('data-leaf-status')
            return st && st !== 'checking' && st !== 'fault'
          })
        )
      },
      undefined,
      { timeout: 10_000 },
    )

    // Desktop-only Plane 3 update footer must be visible
    await page.locator('[data-testid="ivory-leaves-update-row"]').waitFor({ state: 'visible', timeout: 5_000 })
    const appVersion = await page.evaluate(() => window.__IVORY_DESKTOP__?.getAppVersion?.())
    assert.equal(typeof appVersion, 'string')
    assert.ok(appVersion.length >= 3, `expected valid app version, got "${appVersion}"`)

    // Toggle dsh-echo mode to 'full' via Plane 3 control, verify backend /api/echo/health, then restore 'course-only'
    await page.locator('[data-testid="ivory-leaf-row-dsh-echo"]').click()
    await page.locator('[data-testid="ivory-leaf-opt-dsh-echo-full"]').click()
    await page.waitForFunction(
      async () => {
        const r = await fetch('/api/echo/health', { cache: 'no-store' })
        const j = await r.json()
        return j?.mode === 'full'
      },
      undefined,
      { timeout: 5_000 },
    )
    await page.locator('[data-testid="ivory-leaf-opt-dsh-echo-course-only"]').click()
    await page.waitForFunction(
      async () => {
        const r = await fetch('/api/echo/health', { cache: 'no-store' })
        const j = await r.json()
        return j?.mode === 'course-only'
      },
      undefined,
      { timeout: 5_000 },
    )
  })

  it('2. Track C Tier-1 Opt-In Error Reporting shows GitHub/Email/Folder completion actions & enforces URL allowlist', async () => {
    // Trigger Report Issue directly from the open Ivory Tower Drawer
    await page.locator('[data-testid="ivory-report-issue-btn"]').click()
    const reportModal = page.locator('[data-testid="ivory-report-modal"]')
    await reportModal.waitFor({ state: 'visible', timeout: 5_000 })

    await page.locator('[data-testid="ivory-report-title"]').fill('E2E Test Issue')
    await page.locator('[data-testid="ivory-report-summary"]').fill('Testing Tier-1 opt-in completion actions.')
    const screenshotCb = page.locator('[data-testid="ivory-report-screenshot"]')
    if (await screenshotCb.isChecked()) {
      await screenshotCb.uncheck()
    }
    await page.locator('[data-testid="ivory-report-submit"]').click()

    await page.locator('[data-testid="ivory-report-bundle-name"]').waitFor({ state: 'visible', timeout: 8_000 })
    await page.locator('[data-testid="ivory-report-github-btn"]').waitFor({ state: 'visible', timeout: 3_000 })
    await page.locator('[data-testid="ivory-report-email-btn"]').waitFor({ state: 'visible', timeout: 3_000 })
    await page.locator('[data-testid="ivory-report-reveal-btn"]').waitFor({ state: 'visible', timeout: 3_000 })

    // Verify Electron openExternalUrl IPC strictly blocks untrusted origins
    const blocked = await page.evaluate(() =>
      window.__IVORY_DESKTOP__?.openExternalUrl?.('https://evil.example/phish'),
    )
    assert.equal(blocked?.ok, false)
    assert.equal(blocked?.error, 'URL_NOT_ALLOWED')

    // Close report modal
    await page.locator('[data-testid="ivory-report-cancel"]').click()
    await reportModal.waitFor({ state: 'hidden', timeout: 5_000 })
  })

  it('3. Between-block + gap opens Fundus Spotlight and inserts a verbatim quote with zero Typst errors', async () => {
    // Seed a verbatim source passage (with $ and {{...}} characters) into the isolated Fundus vault
    const seeded = await page.evaluate(async () => {
      const content =
        '# Kant Primärquelle\n\nAufklärung ist der Ausgang des Menschen aus seiner selbstverschuldeten Unmündigkeit (Formel $a^2+b^2$ und {{Lücke}}).'
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'ingest',
          filename: 'kant-aufklaerung.md',
          title: 'Kant Aufklärung E2E',
          fileBase64: btoa(unescape(encodeURIComponent(content))),
          tags: ['philosophie'],
        }),
      })
      return res.json()
    })
    assert.equal(seeded?.ok, true, `expected fundus seed ok, got ${JSON.stringify(seeded)}`)

    // Open Galley and create a worksheet
    const galleyTab = page.locator('.ivory-organ-tab').first()
    await galleyTab.waitFor({ state: 'visible', timeout: 10_000 })
    await galleyTab.click()

    const openWorksheetBtn = page.locator('[data-testid="galley-open-worksheet"]')
    await openWorksheetBtn.waitFor({ state: 'visible', timeout: 10_000 })
    await openWorksheetBtn.click()
    await page.waitForSelector('[data-testid="galley-proof-page-1"]', { timeout: 15_000 })

    // Click a between-block '+' insertion gap hairline on the proof
    const gapBtn = page.locator('[data-testid^="galley-insert-gap-"]').first()
    await gapBtn.waitFor({ state: 'attached', timeout: 8_000 })
    await gapBtn.click({ force: true })

    // Open inline Fundus Spotlight from the '+ Block' popover
    const fromFundusBtn = page.locator('[data-testid="galley-paper-from-fundus-btn"]')
    await fromFundusBtn.waitFor({ state: 'visible', timeout: 8_000 })
    await fromFundusBtn.click()

    const spotlight = page.locator('[data-testid="galley-fundus-spotlight"]')
    await spotlight.waitFor({ state: 'visible', timeout: 5_000 })

    // Expand seeded source and click Insert passage
    const sourceRow = spotlight.getByText('Kant Aufklärung E2E').first()
    await sourceRow.waitFor({ state: 'visible', timeout: 8_000 })
    await sourceRow.click()

    const insertPassageBtn = spotlight.locator('[data-testid^="galley-spotlight-insert-pas-"]').first()
    await insertPassageBtn.waitFor({ state: 'visible', timeout: 8_000 })
    await insertPassageBtn.click()

    await spotlight.waitFor({ state: 'hidden', timeout: 8_000 })
    await page.waitForSelector('[data-testid="galley-proof-page-1"] svg.typst-doc', { timeout: 10_000 })
    assert.equal(await page.locator('[data-testid="galley-compile-error"]').count(), 0)
  })

  it('4. Paper-Card overlay hands off smoothly between blocks and closes cleanly on outside click', async () => {
    const hitBands = page.locator('[data-testid^="galley-hitband-"]')
    const count = await hitBands.count()
    assert.ok(count >= 2, `expected >= 2 paper hit-bands, got ${count}`)

    await hitBands.nth(0).click()
    const overlay = page.locator('[data-testid="galley-paper-overlay"]')
    await overlay.waitFor({ state: 'visible', timeout: 5_000 })

    // Switch to another block (triggers 90ms handoff)
    await hitBands.nth(1).click()
    await page.waitForTimeout(180)
    await overlay.waitFor({ state: 'visible', timeout: 5_000 })

    // Click outside on the proof viewport container to auto-close overlay
    await page.locator('[data-testid="galley-proof-page-1"]').click({ position: { x: 4, y: 4 } })
    await overlay.waitFor({ state: 'hidden', timeout: 5_000 })

    assert.deepEqual(pageErrors, [], `unexpected page errors: ${pageErrors.join('; ')}`)
    assert.deepEqual(failedApiResponses, [], `unexpected failed /api/* responses: ${failedApiResponses.join('; ')}`)
  })
})
