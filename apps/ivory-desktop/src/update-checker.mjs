// Pure ESM update checker & external-URL allowlist for Ivory Desktop.
// Zero external dependencies (Node built-ins + global fetch only).

export const ALLOWED_RELEASE_PREFIX = 'https://github.com/janpauldahlke/the-ivory-tower/'
export const ALLOWED_MAILTO_PREFIX = 'mailto:support@the-ivory-tower.app'
export const DEFAULT_RELEASES_API_URL =
  'https://api.github.com/repos/janpauldahlke/the-ivory-tower/releases/latest'

const CONTROL_CHAR_RE = /[\x00-\x1f\x7f]/
const ALLOWED_REPO_PATH_PREFIX = '/janpauldahlke/the-ivory-tower/'

/**
 * Returns true ONLY when rawUrl is a string starting with ALLOWED_RELEASE_PREFIX
 * (and parsed URL origin is https://github.com within the repo path) OR
 * ALLOWED_MAILTO_PREFIX (with no control characters such as \r, \n, \0).
 *
 * @param {unknown} rawUrl
 * @returns {boolean}
 */
export function isAllowedExternalUrl(rawUrl) {
  if (typeof rawUrl !== 'string' || rawUrl.length === 0) return false
  if (CONTROL_CHAR_RE.test(rawUrl)) return false

  if (rawUrl.startsWith(ALLOWED_RELEASE_PREFIX)) {
    try {
      const parsed = new URL(rawUrl)
      return (
        parsed.origin === 'https://github.com' &&
        parsed.pathname.startsWith(ALLOWED_REPO_PATH_PREFIX)
      )
    } catch {
      return false
    }
  }

  if (
    rawUrl === ALLOWED_MAILTO_PREFIX ||
    rawUrl.startsWith(`${ALLOWED_MAILTO_PREFIX}?`)
  ) {
    try {
      const parsed = new URL(rawUrl)
      return parsed.protocol === 'mailto:'
    } catch {
      return false
    }
  }

  return false
}

/**
 * Parse a semver string (optional leading "v", numeric major.minor.patch, optional prerelease).
 * @param {string} raw
 */
function parseSemver(raw) {
  const cleaned = String(raw ?? '')
    .trim()
    .replace(/^v/i, '')
    .split('+')[0]

  const dashIdx = cleaned.indexOf('-')
  const corePart = dashIdx === -1 ? cleaned : cleaned.slice(0, dashIdx)
  const prePart = dashIdx === -1 ? '' : cleaned.slice(dashIdx + 1)

  const corePieces = corePart.split('.')
  const major = Number.parseInt(corePieces[0] ?? '0', 10)
  const minor = Number.parseInt(corePieces[1] ?? '0', 10)
  const patch = Number.parseInt(corePieces[2] ?? '0', 10)

  const prerelease = prePart ? prePart.split('.').filter(Boolean) : []

  return {
    major: Number.isFinite(major) ? major : 0,
    minor: Number.isFinite(minor) ? minor : 0,
    patch: Number.isFinite(patch) ? patch : 0,
    prerelease,
  }
}

/**
 * Compare two semver strings.
 * Returns -1 if current < latest, 0 if equal, 1 if current > latest.
 *
 * @param {string} current
 * @param {string} latest
 * @returns {-1 | 0 | 1}
 */
export function compareSemver(current, latest) {
  const a = parseSemver(current)
  const b = parseSemver(latest)

  if (a.major !== b.major) return a.major < b.major ? -1 : 1
  if (a.minor !== b.minor) return a.minor < b.minor ? -1 : 1
  if (a.patch !== b.patch) return a.patch < b.patch ? -1 : 1

  const aHasPre = a.prerelease.length > 0
  const bHasPre = b.prerelease.length > 0
  if (!aHasPre && !bHasPre) return 0
  if (aHasPre && !bHasPre) return -1
  if (!aHasPre && bHasPre) return 1

  const len = Math.max(a.prerelease.length, b.prerelease.length)
  for (let i = 0; i < len; i++) {
    const ai = a.prerelease[i]
    const bi = b.prerelease[i]
    if (ai === undefined) return -1
    if (bi === undefined) return 1
    if (ai === bi) continue

    const aNum = /^\d+$/.test(ai)
    const bNum = /^\d+$/.test(bi)
    if (aNum && bNum) {
      const an = Number(ai)
      const bn = Number(bi)
      if (an !== bn) return an < bn ? -1 : 1
    } else if (aNum && !bNum) {
      return -1
    } else if (!aNum && bNum) {
      return 1
    } else {
      return ai < bi ? -1 : 1
    }
  }

  return 0
}

function matchesArch(assetName, arch) {
  const lower = assetName.toLowerCase()
  if (arch === 'arm64') {
    return /(?:^|[-_.])(arm64|aarch64)(?:[-_.]|$)/.test(lower) || lower.includes('arm64') || lower.includes('aarch64')
  }
  if (arch === 'x64') {
    return (
      /(?:^|[-_.])(x64|x86_64|amd64)(?:[-_.]|$)/.test(lower) ||
      lower.includes('x64') ||
      lower.includes('x86_64') ||
      lower.includes('amd64')
    )
  }
  return false
}

/**
 * Pick the best platform installer asset whose browser_download_url passes isAllowedExternalUrl().
 * Falls back to validated fallbackUrl (e.g. release html_url).
 *
 * @param {Array<{ name?: string, browser_download_url?: string }> | null | undefined} assets
 * @param {string} platform
 * @param {string} arch
 * @param {string | undefined} fallbackUrl
 * @param {boolean} [isAppImage=false]
 * @returns {string | undefined}
 */
export function pickPlatformAsset(assets, platform, arch, fallbackUrl, isAppImage = false) {
  const safeFallback = isAllowedExternalUrl(fallbackUrl) ? fallbackUrl : undefined
  if (!Array.isArray(assets) || assets.length === 0) {
    return safeFallback
  }

  const validAssets = assets
    .filter(
      (asset) =>
        asset &&
        typeof asset === 'object' &&
        typeof asset.browser_download_url === 'string' &&
        isAllowedExternalUrl(asset.browser_download_url),
    )
    .map((asset) => ({
      name: String(asset.name ?? asset.browser_download_url),
      lowerName: String(asset.name ?? asset.browser_download_url).toLowerCase(),
      url: asset.browser_download_url,
    }))

  if (validAssets.length === 0) {
    return safeFallback
  }

  const pickByExt = (ext, preferArch = false) => {
    const candidates = validAssets.filter((a) => a.lowerName.endsWith(ext))
    if (candidates.length === 0) return undefined
    if (preferArch && arch) {
      const archMatch = candidates.find((a) => matchesArch(a.lowerName, arch))
      if (archMatch) return archMatch.url
    }
    return candidates[0].url
  }

  if (platform === 'darwin') {
    return pickByExt('.dmg', true) ?? safeFallback
  }

  if (platform === 'win32') {
    return pickByExt('.exe', true) ?? safeFallback
  }

  if (platform === 'linux') {
    if (isAppImage) {
      return pickByExt('.appimage', true) ?? pickByExt('.deb', true) ?? safeFallback
    }
    return pickByExt('.deb', true) ?? pickByExt('.appimage', true) ?? safeFallback
  }

  return safeFallback
}

/**
 * Normalize and cap release notes to <= 400 plain characters.
 * @param {unknown} rawBody
 * @param {number} [maxLen=400]
 * @returns {string | undefined}
 */
function summarizeReleaseNotes(rawBody, maxLen = 400) {
  if (typeof rawBody !== 'string') return undefined
  const plain = rawBody
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{2,}/g, '\n')
    .trim()

  if (!plain) return undefined
  if (plain.length <= maxLen) return plain
  return `${plain.slice(0, maxLen - 1).trimEnd()}…`
}

/**
 * @typedef {{
 *   ok: boolean,
 *   status: 'up-to-date' | 'update-available' | 'error',
 *   currentVersion: string,
 *   latestVersion?: string,
 *   releaseUrl?: string,
 *   downloadUrl?: string,
 *   releaseNotesSummary?: string,
 *   error?: string,
 * }} IvoryDesktopUpdateResult
 */

/**
 * Query GitHub Releases API for the latest release. Never throws.
 *
 * @param {{
 *   currentVersion: string,
 *   platform?: string,
 *   arch?: string,
 *   isAppImage?: boolean,
 *   apiUrl?: string,
 *   fetchImpl?: typeof fetch,
 *   timeoutMs?: number,
 * }} options
 * @returns {Promise<IvoryDesktopUpdateResult>}
 */
export async function checkForUpdates({
  currentVersion,
  platform = process.platform,
  arch = process.arch,
  isAppImage = Boolean(process.env.APPIMAGE),
  apiUrl = DEFAULT_RELEASES_API_URL,
  fetchImpl = globalThis.fetch,
  timeoutMs = 5000,
} = {}) {
  const cleanCurrent = String(currentVersion ?? '0.0.0')
    .trim()
    .replace(/^v/i, '')

  try {
    if (typeof fetchImpl !== 'function') {
      return {
        ok: false,
        status: 'error',
        currentVersion: cleanCurrent,
        error: 'FETCH_UNAVAILABLE',
      }
    }

    const res = await fetchImpl(apiUrl, {
      method: 'GET',
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': `IvoryTower/${cleanCurrent}`,
      },
      signal: typeof AbortSignal?.timeout === 'function' ? AbortSignal.timeout(timeoutMs) : undefined,
    })

    if (!res || !res.ok) {
      return {
        ok: false,
        status: 'error',
        currentVersion: cleanCurrent,
        error: `HTTP ${res?.status ?? 'UNKNOWN'}`,
      }
    }

    const data = await res.json()
    const rawTag = typeof data?.tag_name === 'string' && data.tag_name.trim()
      ? data.tag_name.trim()
      : typeof data?.name === 'string' && data.name.trim()
        ? data.name.trim()
        : ''

    const latestVersion = rawTag.replace(/^v/i, '')
    if (!latestVersion) {
      return {
        ok: false,
        status: 'error',
        currentVersion: cleanCurrent,
        error: 'MISSING_RELEASE_VERSION',
      }
    }

    const releaseUrl = isAllowedExternalUrl(data?.html_url) ? data.html_url : undefined
    const downloadUrl = pickPlatformAsset(data?.assets, platform, arch, releaseUrl, isAppImage)
    const releaseNotesSummary = summarizeReleaseNotes(data?.body, 400)

    const cmp = compareSemver(cleanCurrent, latestVersion)
    const status = cmp < 0 ? 'update-available' : 'up-to-date'

    return {
      ok: true,
      status,
      currentVersion: cleanCurrent,
      latestVersion,
      ...(releaseUrl ? { releaseUrl } : {}),
      ...(downloadUrl ? { downloadUrl } : {}),
      ...(releaseNotesSummary ? { releaseNotesSummary } : {}),
    }
  } catch (err) {
    return {
      ok: false,
      status: 'error',
      currentVersion: cleanCurrent,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}
