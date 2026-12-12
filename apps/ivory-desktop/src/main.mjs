// The Ivory Tower — Zero-Fork Electron Desktop Shell (`apps/ivory-desktop`).
//
// Spawns `@deepseek-ai/dsh` (`web --port 0 --no-open`) as a managed child process
// using Electron's own Node 24 runtime (`ELECTRON_RUN_AS_NODE=1`), seeds/updates a
// zero-symlink 11-module Studio profile (incl. Pauline primary + `pauline-compact`
// sidecar sharing 1 single key, plus optional Serper key), persists HiDPI zoom,
// syncs Course window titles, and gates diagnostic window screenshots behind a
// native OS confirmation dialog.
import { app, BrowserWindow, dialog, ipcMain, Menu, nativeImage, shell } from 'electron'
import { spawn } from 'node:child_process'
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mergeWebProfileCordisPatch } from './profile-merge.mjs'
import { resolveDesktopLocale, tDesktop } from './i18n.mjs'
import { checkForUpdates, isAllowedExternalUrl } from './update-checker.mjs'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_ROOT = resolve(__dirname, '..')
const IS_SMOKE = process.env.IVORY_DESKTOP_SMOKE === '1'
const IS_E2E = process.env.IVORY_DESKTOP_E2E === '1'
const IS_AUTOMATED = IS_SMOKE || IS_E2E
const DESKTOP_ID = 'io.github.janpauldahlke.ivorytower.desktop'
const DESKTOP_ICON_ID = 'io.github.janpauldahlke.ivorytower'

const PAPER_BG = '#FAF7F2'
const INK_FG = '#1C1917'
const ZOOM_PRESETS = [0.85, 0.9, 1.0, 1.1, 1.25, 1.4]

app.setName('Ivory Tower')
if (typeof app.setDesktopName === 'function') {
  app.setDesktopName(DESKTOP_ID)
}

/** @type {BrowserWindow | null} */
let mainWindow = null
/** @type {import('node:child_process').ChildProcess | null} */
let hostChild = null
/** @type {string | null} */
let activeHostOrigin = null
let activeCourseTitle = ''
let isQuitting = false
let onboardingGateOpen = false
/** @type {(() => void) | null} */
let onboardingDoneResolver = null
/** @type {import('./update-checker.mjs').IvoryDesktopUpdateResult | null} */
let lastUpdateResult = null
/** @type {Promise<import('./update-checker.mjs').IvoryDesktopUpdateResult> | null} */
let updateCheckInFlight = null
let startupUpdateCheckScheduled = false

if (!IS_AUTOMATED) {
  const gotLock = app.requestSingleInstanceLock()
  if (!gotLock) {
    app.quit()
  } else {
    app.on('second-instance', () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        if (mainWindow.isMinimized()) mainWindow.restore()
        mainWindow.focus()
      }
    })
  }
}

function resolveBundledResourcesRoot() {
  if (app.isPackaged) {
    return process.resourcesPath
  }
  return join(APP_ROOT, '.staged')
}

function resolveWindowIcon(resourcesRoot) {
  const candidates = [join(resourcesRoot, 'icon.png'), join(APP_ROOT, 'build', 'icon.png')]
  for (const p of candidates) {
    if (existsSync(p)) {
      const img = nativeImage.createFromPath(p)
      if (!img.isEmpty()) return { image: img, path: p }
    }
  }
  return null
}

/**
 * On Linux/Wayland, standalone AppImages display raw `io.github...desktop` in the top bar
 * with a generic gear icon unless `~/.local/share/applications/<desktopId>` exists.
 */
function ensureLinuxDesktopIntegration(iconPath) {
  if (process.platform !== 'linux' || IS_AUTOMATED) return
  try {
    const dataHome = process.env.XDG_DATA_HOME || join(homedir(), '.local', 'share')
    const appsDir = join(dataHome, 'applications')
    const iconsDir = join(dataHome, 'icons', 'hicolor', '512x512', 'apps')
    mkdirSync(appsDir, { recursive: true })
    mkdirSync(iconsDir, { recursive: true })

    let resolvedIconRef = DESKTOP_ICON_ID
    if (iconPath && existsSync(iconPath)) {
      const installedIconPath = join(iconsDir, `${DESKTOP_ICON_ID}.png`)
      cpSync(iconPath, installedIconPath)
      resolvedIconRef = installedIconPath
    }

    const execTarget = process.env.APPIMAGE || process.execPath
    const desktopEntry = [
      '[Desktop Entry]',
      'Type=Application',
      'Version=1.0',
      'Name=Ivory Tower',
      'GenericName=Document & Research Studio',
      'Comment=Human + Agent Document, Research & Visual Co-Authoring Studio',
      `Exec="${execTarget}" %U`,
      `Icon=${resolvedIconRef}`,
      'Terminal=false',
      'Categories=Office;Education;',
      'StartupWMClass=ivory-desktop',
      '',
    ].join('\n')
    writeFileSync(join(appsDir, DESKTOP_ID), desktopEntry, 'utf8')
  } catch {
    /* non-fatal on read-only home dirs */
  }
}

function resolveUserPaths() {
  const dshHome = process.env.DSH_IVORY_HOME || join(app.getPath('userData'), 'dsh-home')
  // P1-6: Always default coursesRoot to ~/IvoryTower/Courses (never ~/Documents,
  // avoiding macOS TCC prompts and automatic iCloud Drive sync of student material/ledgers).
  const coursesRoot = process.env.IVORY_COURSES_ROOT || join(homedir(), 'IvoryTower', 'Courses')
  return { dshHome, coursesRoot }
}

function clampZoomFactor(raw) {
  const n = Number(raw)
  if (!Number.isFinite(n)) return 1.0
  return Math.round(Math.min(2.0, Math.max(0.8, n)) * 100) / 100
}

function readDesktopPrefs(dshHome) {
  const p = join(dshHome, 'desktop-prefs.json')
  if (!existsSync(p)) return { zoomFactor: 1.0 }
  try {
    const parsed = JSON.parse(readFileSync(p, 'utf8'))
    return {
      zoomFactor: clampZoomFactor(parsed?.zoomFactor ?? 1.0),
    }
  } catch {
    return { zoomFactor: 1.0 }
  }
}

function writeDesktopPrefs(dshHome, nextPrefs) {
  mkdirSync(dshHome, { recursive: true })
  const p = join(dshHome, 'desktop-prefs.json')
  const safe = {
    zoomFactor: clampZoomFactor(nextPrefs?.zoomFactor ?? 1.0),
  }
  writeFileSync(p, `${JSON.stringify(safe, null, 2)}\n`, 'utf8')
  return safe
}

function readOnboardingMeta(seedDir) {
  const p = join(seedDir, 'onboarding.json')
  if (!existsSync(p)) return null
  try {
    return JSON.parse(readFileSync(p, 'utf8'))
  } catch {
    return null
  }
}

function resolveKeyDialogMeta(onboardingMeta) {
  if (onboardingMeta) return onboardingMeta
  return {
    providerId: 'openrouter',
    compactProviderId: '',
    displayName: 'OpenRouter',
    apiKeyEnv: 'OPENROUTER_API_KEY',
    serperApiKeyEnv: 'SERPER_API_KEY',
    baseURL: 'https://openrouter.ai/api/v1',
    assistantDisplayName: 'OpenRouter Cloud Models',
    compactionDisplayName: 'Automatic Context Compaction',
    locale: 'en',
  }
}

function parseDotEnvFile(envPath) {
  /** @type {Record<string, string>} */
  const out = {}
  if (!existsSync(envPath)) return out
  for (const rawLine of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const line = rawLine.trim()
    if (!line || line.startsWith('#')) continue
    const eq = line.indexOf('=')
    if (eq <= 0) continue
    const k = line.slice(0, eq).trim()
    const v = line
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '')
    if (k) out[k] = v
  }
  return out
}

function escapeRegExp(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function scrubLogSecrets(raw) {
  return String(raw ?? '')
    .replace(/(\?token=)[^\s\r\n&"']+/gi, '$1[REDACTED]')
    .replace(/\bsk-[A-Za-z0-9_-]{8,}\b/g, '[REDACTED]')
    .replace(/\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi, 'Bearer [REDACTED]')
}

function writeDotEnvKey(dshHome, keyName, keyValue) {
  mkdirSync(dshHome, { recursive: true, mode: 0o700 })
  const envPath = join(dshHome, '.env')
  const existing = existsSync(envPath) ? readFileSync(envPath, 'utf8').split(/\r?\n/) : []
  const prefix = `${keyName}=`
  let replaced = false
  const nextLines = existing
    .filter((l, idx, arr) => !(idx === arr.length - 1 && l === ''))
    .map((line) => {
      if (line.trim().startsWith(prefix)) {
        replaced = true
        return `${keyName}=${keyValue}`
      }
      return line
    })
  if (!replaced) {
    nextLines.push(`${keyName}=${keyValue}`)
  }
  // P3-4: Write atomically with mode 0o600 from creation so .env is never transiently world-readable.
  const tmpPath = `${envPath}.tmp.${process.pid}`
  writeFileSync(tmpPath, `${nextLines.join('\n')}\n`, { encoding: 'utf8', mode: 0o600 })
  if (process.platform !== 'win32') {
    try {
      chmodSync(tmpPath, 0o600)
    } catch {}
  }
  renameSync(tmpPath, envPath)
}

function hasConfiguredKey(dshHome, apiKeyEnv) {
  if (!apiKeyEnv) return true
  if (process.env[apiKeyEnv]?.trim()) return true
  const dotEnv = parseDotEnvFile(join(dshHome, '.env'))
  if (dotEnv[apiKeyEnv]?.trim()) return true
  const credPath = join(dshHome, '.credentials.yaml')
  if (existsSync(credPath)) {
    const raw = readFileSync(credPath, 'utf8')
    const keyLineRe = new RegExp(`^\\s*['"]?${escapeRegExp(apiKeyEnv)}['"]?\\s*:\\s*\\S+`, 'm')
    if (keyLineRe.test(raw)) return true
  }
  return false
}

function ensureNodeShimBin(dshHome) {
  const binDir = join(dshHome, '.bin')
  mkdirSync(binDir, { recursive: true })
  if (process.platform === 'win32') {
    const cmdPath = join(binDir, 'node.cmd')
    writeFileSync(
      cmdPath,
      `@echo off\r\nset ELECTRON_RUN_AS_NODE=1\r\n"%DSH_DESKTOP_NODE_EXECUTABLE%" %*\r\n`,
      'utf8',
    )
  } else {
    const shPath = join(binDir, 'node')
    writeFileSync(
      shPath,
      `#!/bin/sh\nELECTRON_RUN_AS_NODE=1 exec "$DSH_DESKTOP_NODE_EXECUTABLE" "$@"\n`,
      'utf8',
    )
    chmodSync(shPath, 0o755)
  }
  return binDir
}

function seedOrUpdateStudioHome(dshHome, seedDir, onboardingMeta) {
  mkdirSync(dshHome, { recursive: true })
  if (process.platform !== 'win32') {
    try {
      chmodSync(dshHome, 0o700)
    } catch {}
  }

  const seedStampFile = join(seedDir, '.studio-bundle-stamp')
  const userStampFile = join(dshHome, '.studio-bundle-stamp')
  const seedStamp = existsSync(seedStampFile) ? readFileSync(seedStampFile, 'utf8').trim() : 'dev'
  const userStamp = existsSync(userStampFile) ? readFileSync(userStampFile, 'utf8').trim() : ''
  const webPkgJson = join(dshHome, 'profiles', 'web', 'package.json')

  const seedHomePatch = join(seedDir, 'cordis.patch.yml')
  const userHomePatch = join(dshHome, 'cordis.patch.yml')
  const seedWebPatch = join(seedDir, 'profiles', 'web', 'cordis.patch.yml')
  const userWebPatch = join(dshHome, 'profiles', 'web', 'cordis.patch.yml')
  const expectedCompactProvider =
    onboardingMeta?.compactProviderId ||
    (onboardingMeta?.providerId ? `${onboardingMeta.providerId}-compact` : null)

  const legacyHomePatchText = existsSync(userHomePatch) ? readFileSync(userHomePatch, 'utf8') : ''
  const existingWebPatchText = existsSync(userWebPatch) ? readFileSync(userWebPatch, 'utf8') : ''
  // #W8-MODELS-1: Detect 0.2.4 installs where `llm-pi-ai` lived in `$DSH_HOME/cordis.patch.yml`
  // so we automatically migrate custom providers into `profiles/web/cordis.patch.yml` and clear the home override!
  const hasLegacyHomeLlmOverride = /^- id:\s*llm-pi-ai\b/m.test(legacyHomePatchText)
  const needsPresetUpgrade = Boolean(
    onboardingMeta?.providerId &&
      (!existingWebPatchText.includes(`${onboardingMeta.providerId}:`) ||
        (expectedCompactProvider && !existingWebPatchText.includes(`${expectedCompactProvider}:`))),
  )
  const stampChanged = seedStamp !== userStamp

  if (
    existsSync(seedHomePatch) &&
    (!existsSync(userHomePatch) || stampChanged || hasLegacyHomeLlmOverride)
  ) {
    cpSync(seedHomePatch, userHomePatch)
  }

  if (!existsSync(webPkgJson) || stampChanged || needsPresetUpgrade || hasLegacyHomeLlmOverride) {
    mkdirSync(join(dshHome, 'profiles', 'web'), { recursive: true })
    if (existsSync(join(seedDir, 'tarballs'))) {
      rmSync(join(dshHome, 'tarballs'), { recursive: true, force: true })
      cpSync(join(seedDir, 'tarballs'), join(dshHome, 'tarballs'), { recursive: true, dereference: true })
    }
    for (const item of ['node_modules', 'package.json', 'cordis.yml', '.npmrc']) {
      const src = join(seedDir, 'profiles', 'web', item)
      const dst = join(dshHome, 'profiles', 'web', item)
      if (existsSync(src)) {
        rmSync(dst, { recursive: true, force: true })
        cpSync(src, dst, { recursive: true, dereference: true })
      }
    }
    if (existsSync(seedWebPatch)) {
      const seedWebText = readFileSync(seedWebPatch, 'utf8')
      const managedIds = new Set(
        [
          onboardingMeta?.providerId || 'pauline',
          expectedCompactProvider || 'pauline-compact',
          'llama-local',
        ].filter(Boolean),
      )
      const mergedWebText =
        existingWebPatchText || legacyHomePatchText
          ? mergeWebProfileCordisPatch({
              seedWebPatchYaml: seedWebText,
              existingWebPatchYaml: existingWebPatchText,
              legacyHomePatchYaml: legacyHomePatchText,
              managedProviderIds: managedIds,
            })
          : seedWebText
      writeFileSync(userWebPatch, mergedWebText, 'utf8')
      if (process.platform !== 'win32') {
        try {
          chmodSync(userWebPatch, 0o600)
        } catch {}
      }
    }
    writeFileSync(userStampFile, `${seedStamp}\n`, 'utf8')
  }

  // Ensure local llama.cpp (:8080) stub credential is always present (never LLAMA_API_KEY!)
  if (!hasConfiguredKey(dshHome, 'LLAMACPP_API_KEY')) {
    writeDotEnvKey(dshHome, 'LLAMACPP_API_KEY', 'local-llama-stub')
  }
}

function buildStatusDataUrl(title, subtitle, detail = '') {
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const html = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8" />
<title>Ivory Tower</title>
<style>
  html, body {
    margin: 0; height: 100%; background: ${PAPER_BG}; color: ${INK_FG};
    font-family: Georgia, "Liberation Serif", serif;
    display: flex; align-items: center; justify-content: center;
  }
  .card {
    max-width: 560px; padding: 36px 42px; background: #EFE9DF;
    border: 1px solid #E3DCD0; border-radius: 12px; text-align: center;
    box-shadow: 0 8px 28px rgba(28, 25, 23, 0.06);
  }
  .brand { letter-spacing: 0.16em; font-size: 13px; text-transform: uppercase; color: #6B645C; margin-bottom: 12px; }
  h1 { font-size: 21px; font-weight: 600; margin: 0 0 10px; }
  p { font-family: system-ui, -apple-system, sans-serif; font-size: 14px; color: #57534E; margin: 0; line-height: 1.5; }
  pre {
    margin-top: 16px; padding: 12px; background: #FAF7F2; border: 1px solid #E3DCD0;
    border-radius: 6px; text-align: left; font-size: 11.5px; max-height: 240px; overflow: auto;
    white-space: pre-wrap; word-break: break-word;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="brand">IVORY TOWER</div>
    <h1>${esc(title)}</h1>
    <p>${esc(subtitle)}</p>
    ${detail ? `<pre>${esc(detail)}</pre>` : ''}
  </div>
</body>
</html>`
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
}

function buildKeyOnboardingDataUrl(meta, { hasExisting = false, hasSerper = false, locale } = {}) {
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const loc = resolveDesktopLocale(locale ?? meta?.locale, undefined)
  const heading = tDesktop(loc, hasExisting ? 'keyUpdateHeading' : 'keyWelcomeHeading')
  const lead = tDesktop(loc, 'keyLead', {
    displayName: meta.displayName,
    assistantDisplayName: meta.assistantDisplayName,
  })
  const keyLabel = tDesktop(loc, 'keyPrimaryLabel')
  const keyPlaceholder = hasExisting ? tDesktop(loc, 'keyPrimaryKeepPlaceholder') : 'sk-...'
  const serperLabel = tDesktop(loc, 'keySerperLabel')
  const serperPlaceholder = tDesktop(
    loc,
    hasSerper ? 'keySerperSavedPlaceholder' : 'keySerperPlaceholder',
  )
  const btnText = tDesktop(loc, hasExisting ? 'keySubmitUpdate' : 'keySubmitStart')
  const skipText = tDesktop(loc, hasExisting ? 'keySkipUpdate' : 'keySkipStart')
  const customModelsHint = tDesktop(loc, 'keyCustomModelsHint')
  const showLabel = tDesktop(loc, 'keyShow')
  const hideLabel = tDesktop(loc, 'keyHide')
  const checkingLabel = tDesktop(loc, 'keyCheckingConnection')
  const invalidFallbackLabel = tDesktop(loc, 'keyInvalidFallback')

  const html = `<!doctype html>
<html lang="${loc}">
<head>
<meta charset="utf-8" />
<title>Ivory Tower</title>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; height: 100%; background: ${PAPER_BG}; color: ${INK_FG};
    font-family: system-ui, -apple-system, sans-serif;
    display: flex; align-items: center; justify-content: center;
  }
  .card {
    width: 540px; max-width: 92vw; padding: 36px 40px; background: #EFE9DF;
    border: 1px solid #E3DCD0; border-radius: 14px;
    box-shadow: 0 12px 34px rgba(28, 25, 23, 0.07);
  }
  .brand {
    font-family: Georgia, "Liberation Serif", serif;
    letter-spacing: 0.18em; font-size: 12.5px; text-transform: uppercase;
    color: #6B645C; margin-bottom: 10px; text-align: center;
  }
  h1 {
    font-family: Georgia, "Liberation Serif", serif;
    font-size: 23px; font-weight: 600; margin: 0 0 10px; text-align: center;
  }
  p.lead { font-size: 14px; color: #57534E; margin: 0 0 20px; line-height: 1.55; text-align: center; }
  label.lbl { display: block; font-size: 12.5px; font-weight: 600; color: #44403C; margin: 0 0 6px; }
  .field-row { display: flex; gap: 8px; margin-bottom: 14px; }
  input {
    flex: 1; padding: 10px 13px; font-size: 13.5px; border-radius: 8px;
    border: 1px solid #D1C8B8; background: #FAF7F2; color: #1C1917;
    outline: none; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  input:focus { border-color: #3D6B4F; box-shadow: 0 0 0 2px rgba(61, 107, 79, 0.18); }
  button.toggle {
    padding: 0 12px; border-radius: 8px; border: 1px solid #D1C8B8;
    background: #FAF7F2; color: #57534E; cursor: pointer; font-size: 12.5px;
  }
  button.primary {
    width: 100%; padding: 12px 18px; border-radius: 8px; border: none; margin-top: 4px;
    background: #3D6B4F; color: #FAF7F2; font-size: 14.5px; font-weight: 600;
    cursor: pointer; transition: opacity 0.15s;
  }
  button.primary:disabled { opacity: 0.6; cursor: default; }
  .err {
    margin-top: 12px; padding: 10px 12px; border-radius: 8px;
    background: rgba(179, 64, 42, 0.1); border: 1px solid rgba(179, 64, 42, 0.35);
    color: #992E1B; font-size: 13px; display: none; line-height: 1.45;
  }
  .skip {
    display: block; margin-top: 16px; text-align: center; font-size: 12.5px;
    color: #78716C; text-decoration: underline; cursor: pointer; background: none; border: none; width: 100%;
  }
</style>
</head>
<body>
  <form class="card" id="f">
    <div class="brand">IVORY TOWER</div>
    <h1>${esc(heading)}</h1>
    <p class="lead">${esc(lead)}</p>
    <label class="lbl" for="k">${esc(keyLabel)}</label>
    <div class="field-row">
      <input id="k" type="password" autocomplete="off" spellcheck="false" placeholder="${esc(keyPlaceholder)}" autofocus />
      <button type="button" class="toggle" id="tog">${esc(showLabel)}</button>
    </div>
    <label class="lbl" for="sk">${esc(serperLabel)}</label>
    <div class="field-row">
      <input id="sk" type="password" autocomplete="off" spellcheck="false" placeholder="${esc(serperPlaceholder)}" />
    </div>
    <p style="font-size:12px;color:#6B645C;margin:2px 0 12px;line-height:1.45;">${esc(customModelsHint)}</p>
    <button type="submit" class="primary" id="sub">${esc(btnText)}</button>
    <div class="err" id="err"></div>
    <button type="button" class="skip" id="skp">${esc(skipText)}</button>
  </form>
  <script>
    const k = document.getElementById('k');
    const sk = document.getElementById('sk');
    const tog = document.getElementById('tog');
    const sub = document.getElementById('sub');
    const err = document.getElementById('err');
    const skp = document.getElementById('skp');
    const SHOW_LBL = ${JSON.stringify(showLabel)};
    const HIDE_LBL = ${JSON.stringify(hideLabel)};
    const CHECKING_LBL = ${JSON.stringify(checkingLabel)};
    const INVALID_LBL = ${JSON.stringify(invalidFallbackLabel)};
    tog.onclick = () => {
      const hidden = k.type === 'password';
      k.type = hidden ? 'text' : 'password';
      sk.type = hidden ? 'text' : 'password';
      tog.textContent = hidden ? HIDE_LBL : SHOW_LBL;
    };
    document.getElementById('f').onsubmit = async (e) => {
      e.preventDefault();
      err.style.display = 'none';
      sub.disabled = true;
      const prev = sub.textContent;
      sub.textContent = CHECKING_LBL;
      try {
        const res = await window.__IVORY_DESKTOP__.submitStudioKey(k.value, sk.value);
        if (!res || !res.ok) {
          err.textContent = (res && res.error) || INVALID_LBL;
          err.style.display = 'block';
          sub.disabled = false;
          sub.textContent = prev;
        }
      } catch (ex) {
        err.textContent = String(ex);
        err.style.display = 'block';
        sub.disabled = false;
        sub.textContent = prev;
      }
    };
    skp.onclick = () => { window.__IVORY_DESKTOP__.skipStudioKey(); };
  </script>
</body>
</html>`
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`
}

async function verifyKeyAgainstGateway(baseURL, apiKey, locale = 'en') {
  if (!baseURL) return { ok: true }
  const cleanUrl = `${baseURL.replace(/\/+$/, '')}/models`
  try {
    const ctrl = new AbortController()
    const t = setTimeout(() => ctrl.abort(), 8_000)
    const res = await fetch(cleanUrl, {
      headers: { authorization: `Bearer ${apiKey}` },
      signal: ctrl.signal,
    })
    clearTimeout(t)
    if (res.status === 401 || res.status === 403) {
      return {
        ok: false,
        error: tDesktop(locale, 'keyRejectedByServer', { status: res.status }),
      }
    }
    // P2-10: Block save ONLY on explicit 401/403 auth rejection; allow saving when
    // behind a school proxy, captive portal, or temporary gateway outage.
    return {
      ok: true,
      ...(res.ok ? {} : { warning: tDesktop(locale, 'keyGatewayWarning', { status: res.status }) }),
    }
  } catch (err) {
    return {
      ok: true,
      warning: tDesktop(locale, 'keyGatewayOfflineWarning', {
        reason: err instanceof Error ? err.message : String(err),
      }),
    }
  }
}

async function promptForStudioKey(win, dshHome, meta, hasExisting = false, locale = 'en') {
  onboardingGateOpen = true
  const serperEnv = meta?.serperApiKeyEnv || 'SERPER_API_KEY'
  const hasSerper = hasConfiguredKey(dshHome, serperEnv)
  await win.loadURL(buildKeyOnboardingDataUrl(meta, { hasExisting, hasSerper, locale }))
  await new Promise((resolveDone) => {
    onboardingDoneResolver = () => {
      onboardingGateOpen = false
      onboardingDoneResolver = null
      resolveDone()
    }
  })
}

function startDshHost({ dshBinPath, dshHome, coursesRoot, shimBinDir }) {
  return new Promise((resolveReady, rejectReady) => {
    const cleanEnv = { ...process.env }
    for (const k of [
      'DSH_WEB_URL',
      'DSH_SHELL',
      'DSH_SESSION_ID',
      'DSH_PROFILE',
      'DSH_PROFILE_DIR',
      'LLAMA_API_KEY',
      'LLAMA_API_KEY_FILE',
    ]) {
      delete cleanEnv[k]
    }
    const dotEnvVars = parseDotEnvFile(join(dshHome, '.env'))

    const child = spawn(process.execPath, [dshBinPath, 'web', '--port', '0', '--no-open'], {
      cwd: coursesRoot,
      env: {
        ...cleanEnv,
        ...dotEnvVars,
        ELECTRON_RUN_AS_NODE: '1',
        DSH_DESKTOP_NODE_EXECUTABLE: process.execPath,
        DSH_HOME: dshHome,
        IVORY_COURSES_ROOT: coursesRoot,
        PATH: `${shimBinDir}${delimiter}${cleanEnv.PATH ?? ''}`,
      },
      stdio: ['ignore', 'pipe', 'pipe'],
    })

    hostChild = child
    let combinedLogs = ''
    let settled = false

    const timer = setTimeout(() => {
      if (!settled) {
        settled = true
        rejectReady(new Error(`Timed out waiting for Studio host after 30s.\n\n${scrubLogSecrets(combinedLogs)}`))
      }
    }, 30_000)

    const onChunk = (buf) => {
      const text = buf.toString('utf8')
      combinedLogs = (combinedLogs + text).slice(-16_384)
      const match = combinedLogs.match(/http:\/\/127\.0\.0\.1:\d+\/\?token=[^\s\r\n]+/)
      if (match && !settled) {
        settled = true
        clearTimeout(timer)
        resolveReady(match[0])
      }
    }

    child.stdout?.on('data', onChunk)
    child.stderr?.on('data', onChunk)

    child.once('error', (err) => {
      if (!settled) {
        settled = true
        clearTimeout(timer)
        rejectReady(err)
      }
    })

    child.once('exit', (code, signal) => {
      if (hostChild === child) {
        hostChild = null
        activeHostOrigin = null
      }
      const safeLogs = scrubLogSecrets(combinedLogs)
      if (!settled) {
        settled = true
        clearTimeout(timer)
        rejectReady(
          new Error(`Studio host exited prematurely (code=${String(code)}, signal=${String(signal)}).\n\n${safeLogs}`),
        )
      } else if (!isQuitting && !onboardingGateOpen && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(
          buildStatusDataUrl(
            'Studio Host Stopped Unexpectedly',
            'Use File → Reload Studio or relaunch Ivory Tower.',
            safeLogs,
          ),
        )
      }
    })
  })
}

async function stopDshHost() {
  const child = hostChild
  hostChild = null
  if (!child || child.killed || child.exitCode !== null) return
  await new Promise((resolveStop) => {
    const killTimer = setTimeout(() => {
      try {
        child.kill('SIGKILL')
      } catch {}
      resolveStop()
    }, 3_000)
    killTimer.unref()
    child.once('exit', () => {
      clearTimeout(killTimer)
      resolveStop()
    })
    try {
      child.kill('SIGTERM')
    } catch {
      clearTimeout(killTimer)
      resolveStop()
    }
  })
}

function syncWindowTitle() {
  if (!mainWindow || mainWindow.isDestroyed()) return
  mainWindow.setTitle(activeCourseTitle ? `${activeCourseTitle} — Ivory Tower` : 'Ivory Tower')
}

function runUpdateCheck(force = false) {
  if (!force && lastUpdateResult) {
    return Promise.resolve(lastUpdateResult)
  }
  if (!force && updateCheckInFlight) {
    return updateCheckInFlight
  }
  const promise = checkForUpdates({
    currentVersion: app.getVersion(),
    platform: process.platform,
    arch: process.arch,
    isAppImage: Boolean(process.env.APPIMAGE),
  })
    .then((result) => {
      lastUpdateResult = result
      return result
    })
    .finally(() => {
      if (updateCheckInFlight === promise) {
        updateCheckInFlight = null
      }
    })
  updateCheckInFlight = promise
  return promise
}

async function showInteractiveUpdateCheckDialog(locale = 'en') {
  const result = await runUpdateCheck(true)
  if (!mainWindow || mainWindow.isDestroyed()) return

  if (result.status === 'update-available') {
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'info',
      buttons: [tDesktop(locale, 'updateOpenDownload'), tDesktop(locale, 'updateLater')],
      defaultId: 1,
      cancelId: 1,
      title: tDesktop(locale, 'updateAvailableTitle'),
      message: tDesktop(locale, 'updateAvailableMessage', {
        current: result.currentVersion,
        latest: result.latestVersion ?? '',
      }),
      detail: result.releaseNotesSummary || tDesktop(locale, 'updateAvailableDefaultDetail'),
    })
    if (response === 0) {
      const targetUrl = result.downloadUrl || result.releaseUrl
      if (targetUrl && isAllowedExternalUrl(targetUrl)) {
        try {
          await shell.openExternal(targetUrl)
        } catch {
          /* ignore external open errors */
        }
      }
    }
    return
  }

  if (result.status === 'up-to-date') {
    await dialog.showMessageBox(mainWindow, {
      type: 'info',
      buttons: [tDesktop(locale, 'okButton')],
      defaultId: 0,
      title: tDesktop(locale, 'updateCheckTitle'),
      message: tDesktop(locale, 'updateUpToDateMessage', { current: result.currentVersion }),
    })
    return
  }

  await dialog.showMessageBox(mainWindow, {
    type: 'info',
    buttons: [tDesktop(locale, 'okButton')],
    defaultId: 0,
    title: tDesktop(locale, 'updateCheckTitle'),
    message: tDesktop(locale, 'updateErrorMessage'),
    detail: tDesktop(locale, 'updateErrorDetail'),
  })
}

function installMenu({
  locale = 'en',
  coursesRoot,
  dshHome,
  currentZoom,
  applyZoom,
  onChangeKey,
  onReload,
  onCheckForUpdates,
}) {
  /** @type {import('electron').MenuItemConstructorOptions[]} */
  const fileItems = [
    {
      label: tDesktop(locale, 'menuChangeKeys'),
      accelerator: 'CmdOrCtrl+Shift+K',
      click: () => {
        void onChangeKey()
      },
    },
    { type: 'separator' },
    {
      label: tDesktop(locale, 'menuOpenCourses'),
      click: () => {
        void shell.openPath(coursesRoot)
      },
    },
    {
      label: tDesktop(locale, 'menuOpenData'),
      click: () => {
        void shell.openPath(dshHome)
      },
    },
    { type: 'separator' },
    {
      label: tDesktop(locale, 'menuReload'),
      accelerator: 'CmdOrCtrl+R',
      click: () => {
        onReload()
      },
    },
    { type: 'separator' },
    process.platform === 'darwin' ? { role: 'close' } : { role: 'quit' },
  ]

  const zoomScaleItems = ZOOM_PRESETS.map((factor) => ({
    label: tDesktop(locale, 'menuZoomPreset', {
      pct: Math.round(factor * 100),
      suffix: factor === 1.25 ? ' (HiDPI)' : '',
    }),
    type: 'radio',
    checked: Math.abs(currentZoom - factor) < 0.03,
    click: () => {
      applyZoom(factor)
    },
  }))

  /** @type {import('electron').MenuItemConstructorOptions[]} */
  const template = [
    ...(process.platform === 'darwin'
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              {
                label: tDesktop(locale, 'menuCheckUpdates'),
                click: () => {
                  void onCheckForUpdates()
                },
              },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    { label: tDesktop(locale, 'menuFile'), submenu: fileItems },
    {
      label: tDesktop(locale, 'menuEdit'),
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: tDesktop(locale, 'menuView'),
      submenu: [
        ...zoomScaleItems,
        { type: 'separator' },
        {
          label: tDesktop(locale, 'menuZoomReset'),
          accelerator: 'CmdOrCtrl+0',
          click: () => applyZoom(1.0),
        },
        {
          label: tDesktop(locale, 'menuZoomIn'),
          accelerator: 'CmdOrCtrl+=',
          click: () => applyZoom(currentZoom + 0.1),
        },
        {
          label: tDesktop(locale, 'menuZoomOut'),
          accelerator: 'CmdOrCtrl+-',
          click: () => applyZoom(currentZoom - 0.1),
        },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        ...(!app.isPackaged || process.env.IVORY_DEBUG === '1' ? [{ role: 'toggleDevTools' }] : []),
      ],
    },
    {
      label: tDesktop(locale, 'menuHelp'),
      role: 'help',
      submenu: [
        {
          label: tDesktop(locale, 'menuCheckUpdates'),
          click: () => {
            void onCheckForUpdates()
          },
        },
      ],
    },
  ]
  Menu.setApplicationMenu(Menu.buildFromTemplate(template))
}

async function runSmokeVerification(readyUrl, win) {
  const parsed = new URL(readyUrl)
  const origin = parsed.origin
  const cookies = await win.webContents.session.cookies.get({ url: origin })
  const cookieHeader = cookies.map((c) => `${c.name}=${c.value}`).join('; ')
  const endpoints = [
    '/api/ivory-shell/status',
    '/api/regisseur/health',
    '/api/fundus/health',
    '/api/plates/health',
    '/api/galley/health',
    '/api/morgue/health',
  ]
  for (const ep of endpoints) {
    const res = await fetch(`${origin}${ep}`, {
      headers: cookieHeader ? { cookie: cookieHeader } : {},
    })
    if (res.status !== 200) {
      throw new Error(`Smoke endpoint ${ep} returned HTTP ${res.status}`)
    }
    const body = await res.json()
    if (!body?.ok) {
      throw new Error(`Smoke endpoint ${ep} returned ok !== true: ${JSON.stringify(body)}`)
    }
  }
  console.log(`[ivory-desktop-smoke] ALL 6 STUDIO HTTP MODULES VERIFIED LIVE AT ${origin}`)
}

function cleanSecretInput(raw) {
  return String(raw ?? '')
    .trim()
    .replace(/^[A-Z0-9_]+=/i, '')
    .replace(/^["']|["']$/g, '')
}

/** @type {string | null} */
let activeHostReadyUrl = null

function hasSameOrigin(candidateUrl, expectedOrigin) {
  if (!candidateUrl || !expectedOrigin) return false
  try {
    return new URL(candidateUrl).origin === expectedOrigin
  } catch {
    return false
  }
}

function isAllowedInAppUrl(candidateUrl) {
  if (typeof candidateUrl !== 'string' || !candidateUrl) return false
  if (candidateUrl.startsWith('data:text/html')) return true
  return Boolean(activeHostOrigin && hasSameOrigin(candidateUrl, activeHostOrigin))
}

function isTrustedIpcSender(evt) {
  if (!mainWindow || mainWindow.isDestroyed()) return false
  return Boolean(evt && evt.senderFrame === mainWindow.webContents.mainFrame)
}

function createStudioBrowserWindow(resourcesRoot, getZoomFactor) {
  const resolvedIcon = resolveWindowIcon(resourcesRoot)
  ensureLinuxDesktopIntegration(resolvedIcon?.path ?? null)
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Ivory Tower',
    backgroundColor: PAPER_BG,
    autoHideMenuBar: true,
    show: !IS_AUTOMATED,
    ...(resolvedIcon ? { icon: resolvedIcon.image } : {}),
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  if (!IS_AUTOMATED && typeof win.maximize === 'function') {
    win.maximize()
  }

  if (process.platform !== 'darwin' && typeof win.setMenuBarVisibility === 'function') {
    win.setMenuBarVisibility(false)
  }

  if (process.platform === 'linux' && resolvedIcon && typeof win.setIcon === 'function') {
    try {
      win.setIcon(resolvedIcon.image)
    } catch {}
  }

  win.on('page-title-updated', (event) => {
    event.preventDefault()
    syncWindowTitle()
  })

  win.webContents.on('did-finish-load', () => {
    if (!win.isDestroyed()) {
      win.webContents.setZoomFactor(getZoomFactor())
      syncWindowTitle()
    }
  })

  // P2-11: Strict parsed origin checks on popups, will-navigate, and will-redirect
  // (blocks http://127.0.0.1:PORT@evil.tld and keeps preload confined to activeHostOrigin).
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (activeHostOrigin && hasSameOrigin(url, activeHostOrigin)) {
      return { action: 'allow' }
    }
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  const guardNavigation = (event, url) => {
    if (isAllowedInAppUrl(url)) return
    event.preventDefault()
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url)
    }
  }
  win.webContents.on('will-navigate', guardNavigation)
  win.webContents.on('will-redirect', guardNavigation)

  return win
}

async function bootStudioApp() {
  const resourcesRoot = resolveBundledResourcesRoot()
  const dshBinPath = join(resourcesRoot, 'dsh-cli', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
  const seedDir = join(resourcesRoot, 'studio-seed')
  const onboardingMeta = readOnboardingMeta(seedDir)
  const desktopLocale = resolveDesktopLocale(onboardingMeta?.locale, app.getLocale?.())
  const keyDialogMeta = resolveKeyDialogMeta(onboardingMeta)
  const { dshHome, coursesRoot } = resolveUserPaths()
  mkdirSync(coursesRoot, { recursive: true })
  let prefs = readDesktopPrefs(dshHome)

  // Register guarded IPC handlers once (cleanly remove all handlers so macOS Dock re-activate never throws)
  for (const ch of [
    'ivory:submit-studio-key',
    'ivory:skip-studio-key',
    'ivory:get-zoom-factor',
    'ivory:set-zoom-factor',
    'ivory:set-course-title',
    'ivory:capture-window-png',
    'ivory:get-app-version',
    'ivory:check-for-updates',
    'ivory:open-external-url',
  ]) {
    ipcMain.removeHandler(ch)
  }

  ipcMain.handle('ivory:submit-studio-key', async (evt, rawKey, rawSerperKey) => {
    if (!isTrustedIpcSender(evt) || !onboardingGateOpen || !keyDialogMeta) {
      return { ok: false, error: tDesktop(desktopLocale, 'keyDialogInactive') }
    }
    const trimmedKey = cleanSecretInput(rawKey)
    const trimmedSerper = cleanSecretInput(rawSerperKey)
    const alreadyHasPrimary = hasConfiguredKey(dshHome, keyDialogMeta.apiKeyEnv)

    if (!trimmedKey && !alreadyHasPrimary) {
      return { ok: false, error: tDesktop(desktopLocale, 'keyMissingPrimary') }
    }
    if (trimmedKey && !/^[\x21-\x7E]+$/.test(trimmedKey)) {
      return { ok: false, error: tDesktop(desktopLocale, 'keyInvalidChars') }
    }
    if (trimmedSerper && !/^[\x21-\x7E]+$/.test(trimmedSerper)) {
      return { ok: false, error: tDesktop(desktopLocale, 'keyInvalidSerper') }
    }

    if (trimmedKey) {
      const check = await verifyKeyAgainstGateway(keyDialogMeta.baseURL, trimmedKey, desktopLocale)
      if (!check.ok) {
        return check
      }
      writeDotEnvKey(dshHome, keyDialogMeta.apiKeyEnv, trimmedKey)
    }
    if (trimmedSerper) {
      const serperEnv = keyDialogMeta.serperApiKeyEnv || 'SERPER_API_KEY'
      writeDotEnvKey(dshHome, serperEnv, trimmedSerper)
    }

    onboardingDoneResolver?.()
    return { ok: true }
  })

  ipcMain.handle('ivory:skip-studio-key', async (evt) => {
    if (!isTrustedIpcSender(evt)) return { ok: false }
    if (onboardingGateOpen) {
      onboardingDoneResolver?.()
    }
    return { ok: true }
  })

  const applyZoom = (nextFactor) => {
    prefs = writeDesktopPrefs(dshHome, { zoomFactor: nextFactor })
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.setZoomFactor(prefs.zoomFactor)
    }
    refreshMenu()
    return prefs.zoomFactor
  }

  ipcMain.handle('ivory:get-zoom-factor', async (evt) => {
    if (!isTrustedIpcSender(evt)) return 1.0
    return prefs.zoomFactor
  })
  ipcMain.handle('ivory:set-zoom-factor', async (evt, factor) => {
    if (!isTrustedIpcSender(evt)) return { ok: false, zoomFactor: prefs.zoomFactor }
    return {
      ok: true,
      zoomFactor: applyZoom(factor),
    }
  })

  ipcMain.handle('ivory:set-course-title', async (evt, rawTitle) => {
    if (!isTrustedIpcSender(evt)) return { ok: false }
    activeCourseTitle = String(rawTitle ?? '')
      .replace(/[\x00-\x1F\x7F]/g, '')
      .trim()
      .slice(0, 80)
    syncWindowTitle()
    return { ok: true }
  })

  ipcMain.handle('ivory:capture-window-png', async (evt) => {
    if (!isTrustedIpcSender(evt) || !mainWindow || mainWindow.isDestroyed() || IS_AUTOMATED) {
      return { ok: false, canceled: true }
    }
    const { response } = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: [
        tDesktop(desktopLocale, 'screenshotAttach'),
        tDesktop(desktopLocale, 'screenshotSkip'),
      ],
      // P3-2: Default Enter/Space to "without screenshot" (privacy-first)
      defaultId: 1,
      cancelId: 1,
      title: tDesktop(desktopLocale, 'screenshotTitle'),
      message: tDesktop(desktopLocale, 'screenshotMessage'),
      detail: tDesktop(desktopLocale, 'screenshotDetail'),
    })
    if (response !== 0) {
      return { ok: false, canceled: true }
    }
    const image = await mainWindow.webContents.capturePage()
    const size = image.getSize()
    const pngBuf = image.toPNG()
    return {
      ok: true,
      pngBase64: pngBuf.toString('base64'),
      width: size.width,
      height: size.height,
    }
  })

  ipcMain.handle('ivory:get-app-version', async (evt) => {
    if (!isTrustedIpcSender(evt)) return ''
    return app.getVersion()
  })

  ipcMain.handle('ivory:check-for-updates', async (evt, force) => {
    if (!isTrustedIpcSender(evt)) {
      return {
        ok: false,
        status: 'error',
        currentVersion: app.getVersion(),
        error: 'UNTRUSTED_IPC_SENDER',
      }
    }
    return runUpdateCheck(Boolean(force))
  })

  ipcMain.handle('ivory:open-external-url', async (evt, rawUrl) => {
    if (!isTrustedIpcSender(evt)) {
      return { ok: false, error: 'URL_NOT_ALLOWED' }
    }
    const candidate = String(rawUrl ?? '')
    if (!isAllowedExternalUrl(candidate)) {
      return { ok: false, error: 'URL_NOT_ALLOWED' }
    }
    try {
      await shell.openExternal(candidate)
      return { ok: true }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) }
    }
  })

  if (!mainWindow || mainWindow.isDestroyed()) {
    mainWindow = createStudioBrowserWindow(resourcesRoot, () => prefs.zoomFactor)
  }

  const launchOrRestartHost = async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    await mainWindow.loadURL(
      buildStatusDataUrl(
        tDesktop(desktopLocale, 'splashOpeningTitle'),
        tDesktop(desktopLocale, 'splashOpeningDetail'),
      ),
    )
    await stopDshHost()
    const shimBinDir = ensureNodeShimBin(dshHome)
    const readyUrl = await startDshHost({ dshBinPath, dshHome, coursesRoot, shimBinDir })
    activeHostOrigin = new URL(readyUrl).origin
    activeHostReadyUrl = readyUrl
    // Clear stale 127.0.0.1 auth cookies from prior ephemeral-port launches so
    // Chromium's host-scoped cookie jar never exceeds Node's 16 KB header limit (HTTP 431).
    try {
      const staleCookies = await mainWindow.webContents.session.cookies.get({ domain: '127.0.0.1' })
      await Promise.all(
        staleCookies.map((c) => {
          const host = String(c.domain || '127.0.0.1').replace(/^\./, '')
          const cookieUrl = `http${c.secure ? 's' : ''}://${host}${c.path || '/'}`
          return mainWindow.webContents.session.cookies.remove(cookieUrl, c.name).catch(() => {})
        }),
      )
    } catch {
      // fail-open
    }
    await mainWindow.loadURL(readyUrl)
    return readyUrl
  }

  function refreshMenu() {
    installMenu({
      locale: desktopLocale,
      coursesRoot,
      dshHome,
      currentZoom: prefs.zoomFactor,
      applyZoom,
      onChangeKey: async () => {
        if (!mainWindow || mainWindow.isDestroyed()) return
        await stopDshHost()
        await promptForStudioKey(mainWindow, dshHome, keyDialogMeta, true, desktopLocale)
        await launchOrRestartHost()
      },
      onReload: () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.reload()
        }
      },
      onCheckForUpdates: () => {
        void showInteractiveUpdateCheckDialog(desktopLocale)
      },
    })
  }

  refreshMenu()

  if (!existsSync(dshBinPath) || !existsSync(seedDir)) {
    const msg = `Staged Studio runtime not found under ${resourcesRoot}.\nRun "pnpm run desktop:stage" first.`
    if (IS_SMOKE) throw new Error(msg)
    await mainWindow.loadURL(
      buildStatusDataUrl(
        tDesktop(desktopLocale, 'splashUnstagedTitle'),
        tDesktop(desktopLocale, 'splashUnstagedDetail'),
        msg,
      ),
    )
    return
  }

  // P2-9: Paint warm Paper status splash BEFORE synchronous first-launch/update profile copy
  await mainWindow.loadURL(
    buildStatusDataUrl(
      tDesktop(desktopLocale, 'splashPreparingTitle'),
      tDesktop(desktopLocale, 'splashPreparingDetail'),
    ),
  )
  await new Promise((r) => setTimeout(r, 30))

  seedOrUpdateStudioHome(dshHome, seedDir, onboardingMeta)

  // First-run key screen when baked preset exists and primary key is not yet entered
  if (!IS_AUTOMATED && onboardingMeta && !hasConfiguredKey(dshHome, onboardingMeta.apiKeyEnv)) {
    await promptForStudioKey(mainWindow, dshHome, onboardingMeta, false, desktopLocale)
  }

  const readyUrl = await launchOrRestartHost()

  if (!IS_AUTOMATED && !startupUpdateCheckScheduled) {
    startupUpdateCheckScheduled = true
    const startupUpdateTimer = setTimeout(() => {
      void runUpdateCheck(false).catch(() => {})
    }, 10_000)
    startupUpdateTimer.unref()
  }

  if (IS_SMOKE && readyUrl) {
    await runSmokeVerification(readyUrl, mainWindow)
    isQuitting = true
    await stopDshHost()
    app.exit(0)
  }
}

app.whenReady().then(async () => {
  try {
    await bootStudioApp()
  } catch (err) {
    const detail = scrubLogSecrets(err instanceof Error ? err.stack || err.message : String(err))
    console.error('[ivory-desktop] boot failed:', detail)
    if (IS_SMOKE) {
      isQuitting = true
      await stopDshHost()
      app.exit(1)
      return
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      await mainWindow.loadURL(
        buildStatusDataUrl('Studio-Start fehlgeschlagen', 'Siehe Diagnoseprotokoll unten.', detail),
      )
    }
  }
})

app.on('before-quit', (event) => {
  if (hostChild && !isQuitting) {
    event.preventDefault()
    isQuitting = true
    void stopDshHost().finally(() => {
      app.quit()
    })
  }
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' || IS_SMOKE) {
    app.quit()
  }
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0 && !isQuitting) {
    // P2-8: On macOS Dock reopen, reuse the live DSH host child if still running
    // instead of restarting it and killing an in-flight turn!
    if (hostChild && !hostChild.killed && hostChild.exitCode === null && activeHostReadyUrl) {
      try {
        const resourcesRoot = resolveBundledResourcesRoot()
        const { dshHome } = resolveUserPaths()
        const win = createStudioBrowserWindow(resourcesRoot, () => readDesktopPrefs(dshHome).zoomFactor)
        mainWindow = win
        void win.loadURL(activeHostReadyUrl).catch((err) => {
          console.error('[ivory-desktop] activate reload failed:', scrubLogSecrets(err))
        })
        return
      } catch (err) {
        console.error('[ivory-desktop] activate window recreate failed:', scrubLogSecrets(err))
      }
    }
    void bootStudioApp().catch((err) => {
      console.error('[ivory-desktop] activate boot failed:', scrubLogSecrets(err))
    })
  }
})
