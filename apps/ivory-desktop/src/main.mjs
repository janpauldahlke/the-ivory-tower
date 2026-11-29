// The Ivory Tower — Zero-Fork Electron Desktop Shell (`apps/ivory-desktop`).
//
// Spawns `@deepseek-ai/dsh` (`web --port 0 --no-open`) as a managed child process
// using Electron's own Node 24 runtime (`ELECTRON_RUN_AS_NODE=1`), seeds a
// zero-symlink 9-organ Studio profile (incl. baked-in Pauline / Studio AI preset)
// into OS userData, offers a 1-field Studio Key welcome card when unkeyed, and
// mounts the Studio inside a Paper-themed (`#FAF7F2`) BrowserWindow.
import { app, BrowserWindow, ipcMain, Menu, shell } from 'electron'
import { spawn } from 'node:child_process'
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { delimiter, dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const APP_ROOT = resolve(__dirname, '..')
const IS_SMOKE = process.env.IVORY_DESKTOP_SMOKE === '1'

const PAPER_BG = '#FAF7F2'
const INK_FG = '#1C1917'

/** @type {BrowserWindow | null} */
let mainWindow = null
/** @type {import('node:child_process').ChildProcess | null} */
let hostChild = null
/** @type {string | null} */
let activeHostOrigin = null
let isQuitting = false
let onboardingGateOpen = false
/** @type {(() => void) | null} */
let onboardingDoneResolver = null

if (!IS_SMOKE) {
  const gotLock = app.requestSingleInstanceLock()
  if (!gotLock) {
    app.quit()
  } else {
    app.on('second-instance', () => {
      if (mainWindow) {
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

function resolveUserPaths() {
  const dshHome = process.env.DSH_IVORY_HOME || join(app.getPath('userData'), 'dsh-home')
  const legacyCourses = join(homedir(), 'IvoryTower', 'Courses')
  const coursesRoot =
    process.env.IVORY_COURSES_ROOT ||
    (existsSync(legacyCourses) ? legacyCourses : join(app.getPath('documents'), 'IvoryTower', 'Courses'))
  return { dshHome, coursesRoot }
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

function writeDotEnvKey(dshHome, keyName, keyValue) {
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
  writeFileSync(envPath, `${nextLines.join('\n')}\n`, 'utf8')
  if (process.platform !== 'win32') {
    try {
      chmodSync(envPath, 0o600)
    } catch {}
  }
}

function hasConfiguredKey(dshHome, apiKeyEnv) {
  if (!apiKeyEnv) return true
  if (process.env[apiKeyEnv]?.trim()) return true
  const dotEnv = parseDotEnvFile(join(dshHome, '.env'))
  if (dotEnv[apiKeyEnv]?.trim()) return true
  const credPath = join(dshHome, '.credentials.yaml')
  if (existsSync(credPath)) {
    const raw = readFileSync(credPath, 'utf8')
    if (raw.includes(`${apiKeyEnv}:`)) return true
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
  const needsPresetUpgrade =
    onboardingMeta?.providerId &&
    existsSync(userHomePatch) &&
    !readFileSync(userHomePatch, 'utf8').includes(`${onboardingMeta.providerId}:`)

  if (existsSync(seedHomePatch) && (!existsSync(userHomePatch) || needsPresetUpgrade)) {
    cpSync(seedHomePatch, userHomePatch)
  }

  if (!existsSync(webPkgJson) || seedStamp !== userStamp || needsPresetUpgrade) {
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
    const seedWebPatch = join(seedDir, 'profiles', 'web', 'cordis.patch.yml')
    const userWebPatch = join(dshHome, 'profiles', 'web', 'cordis.patch.yml')
    if (existsSync(seedWebPatch) && (!existsSync(userWebPatch) || needsPresetUpgrade)) {
      cpSync(seedWebPatch, userWebPatch)
    }
    writeFileSync(userStampFile, `${seedStamp}\n`, 'utf8')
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

function buildKeyOnboardingDataUrl(meta, hasExisting = false) {
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const isDe = (meta?.locale || 'de').startsWith('de')
  const heading = hasExisting
    ? isDe
      ? 'Studio-Schlüssel aktualisieren'
      : 'Update Studio API Key'
    : isDe
      ? 'Willkommen im Ivory Tower'
      : 'Welcome to Ivory Tower'
  const lead = isDe
    ? `Dein Profil „${meta.displayName}“ (${meta.assistantDisplayName} + schnelle Kontext-Kompaktierung) ist fertig eingerichtet. Füge einmalig deinen persönlichen Schlüssel ein:`
    : `Your profile "${meta.displayName}" (${meta.assistantDisplayName} + fast context compaction) is pre-configured. Paste your personal key once to begin:`
  const btnText = isDe ? 'Studio starten' : 'Start Studio'
  const skipText = hasExisting
    ? isDe
      ? 'Abbrechen — zurück zum Studio'
      : 'Cancel — return to Studio'
    : isDe
      ? 'Überspringen (später in den Einstellungen eintragen)'
      : 'Skip (configure later in Settings)'

  const html = `<!doctype html>
<html lang="${isDe ? 'de' : 'en'}">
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
    width: 520px; max-width: 92vw; padding: 38px 42px; background: #EFE9DF;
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
    font-size: 23px; font-weight: 600; margin: 0 0 12px; text-align: center;
  }
  p.lead { font-size: 14px; color: #57534E; margin: 0 0 22px; line-height: 1.55; text-align: center; }
  .field-row { display: flex; gap: 8px; margin-bottom: 12px; }
  input {
    flex: 1; padding: 11px 14px; font-size: 14px; border-radius: 8px;
    border: 1px solid #D1C8B8; background: #FAF7F2; color: #1C1917;
    outline: none; font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  input:focus { border-color: #3D6B4F; box-shadow: 0 0 0 2px rgba(61, 107, 79, 0.18); }
  button.toggle {
    padding: 0 12px; border-radius: 8px; border: 1px solid #D1C8B8;
    background: #FAF7F2; color: #57534E; cursor: pointer; font-size: 13px;
  }
  button.primary {
    width: 100%; padding: 12px 18px; border-radius: 8px; border: none;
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
    <div class="field-row">
      <input id="k" type="password" autocomplete="off" spellcheck="false" placeholder="sk-..." autofocus />
      <button type="button" class="toggle" id="tog">Show</button>
    </div>
    <button type="submit" class="primary" id="sub">${esc(btnText)}</button>
    <div class="err" id="err"></div>
    <button type="button" class="skip" id="skp">${esc(skipText)}</button>
  </form>
  <script>
    const k = document.getElementById('k');
    const tog = document.getElementById('tog');
    const sub = document.getElementById('sub');
    const err = document.getElementById('err');
    const skp = document.getElementById('skp');
    tog.onclick = () => {
      const hidden = k.type === 'password';
      k.type = hidden ? 'text' : 'password';
      tog.textContent = hidden ? 'Hide' : 'Show';
    };
    document.getElementById('f').onsubmit = async (e) => {
      e.preventDefault();
      err.style.display = 'none';
      sub.disabled = true;
      const prev = sub.textContent;
      sub.textContent = 'Prüfe Verbindung…';
      try {
        const res = await window.__IVORY_DESKTOP__.submitStudioKey(k.value);
        if (!res || !res.ok) {
          err.textContent = (res && res.error) || 'Ungültiger Schlüssel.';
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

async function verifyKeyAgainstGateway(baseURL, apiKey) {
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
        error: `Der Schlüssel wurde vom Server abgelehnt (HTTP ${res.status}). Bitte kurz prüfen.`,
      }
    }
    if (!res.ok) {
      return {
        ok: false,
        error: `Gateway antwortete mit HTTP ${res.status} (${cleanUrl}).`,
      }
    }
    return { ok: true }
  } catch (err) {
    return {
      ok: false,
      error: `Gateway nicht erreichbar (${cleanUrl}): ${err instanceof Error ? err.message : String(err)}`,
    }
  }
}

async function promptForStudioKey(win, dshHome, meta, hasExisting = false) {
  onboardingGateOpen = true
  await win.loadURL(buildKeyOnboardingDataUrl(meta, hasExisting))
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
        rejectReady(new Error(`Timed out waiting for Studio host after 30s.\n\n${combinedLogs}`))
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
      if (hostChild === child) hostChild = null
      if (!settled) {
        settled = true
        clearTimeout(timer)
        rejectReady(
          new Error(`Studio host exited prematurely (code=${String(code)}, signal=${String(signal)}).\n\n${combinedLogs}`),
        )
      } else if (!isQuitting && !onboardingGateOpen && mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.loadURL(
          buildStatusDataUrl(
            'Studio Host Stopped Unexpectedly',
            'Use File → Reload Studio or relaunch Ivory Tower.',
            combinedLogs,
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

function installMenu({ coursesRoot, dshHome, onboardingMeta, onChangeKey, onReload }) {
  /** @type {import('electron').MenuItemConstructorOptions[]} */
  const fileItems = [
    ...(onboardingMeta
      ? [
          {
            label: 'Studio-Schlüssel ändern… (API Key)',
            accelerator: 'CmdOrCtrl+Shift+K',
            click: () => {
              void onChangeKey()
            },
          },
          { type: 'separator' },
        ]
      : []),
    {
      label: 'Kurs-Ordner öffnen (Courses)',
      click: () => {
        void shell.openPath(coursesRoot)
      },
    },
    {
      label: 'Studio-Datenordner öffnen',
      click: () => {
        void shell.openPath(dshHome)
      },
    },
    { type: 'separator' },
    {
      label: 'Studio neu laden',
      accelerator: 'CmdOrCtrl+R',
      click: () => {
        onReload()
      },
    },
    { type: 'separator' },
    process.platform === 'darwin' ? { role: 'close' } : { role: 'quit' },
  ]

  /** @type {import('electron').MenuItemConstructorOptions[]} */
  const template = [
    ...(process.platform === 'darwin'
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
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
    { label: 'File', submenu: fileItems },
    {
      label: 'Edit',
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
      label: 'View',
      submenu: [
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
        { role: 'toggleDevTools' },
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
  console.log(`[ivory-desktop-smoke] ALL 5 STUDIO ORGANS VERIFIED LIVE AT ${origin}`)
}

async function bootStudioApp() {
  const resourcesRoot = resolveBundledResourcesRoot()
  const dshBinPath = join(resourcesRoot, 'dsh-cli', 'node_modules', '@deepseek-ai', 'dsh', 'lib', 'bin.js')
  const seedDir = join(resourcesRoot, 'studio-seed')
  const onboardingMeta = readOnboardingMeta(seedDir)
  const { dshHome, coursesRoot } = resolveUserPaths()
  mkdirSync(coursesRoot, { recursive: true })

  // Register guarded onboarding IPC handlers once
  ipcMain.removeHandler('ivory:submit-studio-key')
  ipcMain.removeHandler('ivory:skip-studio-key')

  ipcMain.handle('ivory:submit-studio-key', async (_evt, rawKey) => {
    if (!onboardingGateOpen || !onboardingMeta) {
      return { ok: false, error: 'Kein Schlüsseldialog aktiv.' }
    }
    const trimmed = String(rawKey ?? '')
      .trim()
      .replace(/^[A-Z0-9_]+=/i, '')
      .replace(/^["']|["']$/g, '')
    if (!trimmed || !/^[\x21-\x7E]+$/.test(trimmed)) {
      return { ok: false, error: 'Bitte gib einen gültigen API-Schlüssel ohne Leerzeichen ein.' }
    }
    const check = await verifyKeyAgainstGateway(onboardingMeta.baseURL, trimmed)
    if (!check.ok) {
      return check
    }
    writeDotEnvKey(dshHome, onboardingMeta.apiKeyEnv, trimmed)
    onboardingDoneResolver?.()
    return { ok: true }
  })

  ipcMain.handle('ivory:skip-studio-key', async () => {
    if (onboardingGateOpen) {
      onboardingDoneResolver?.()
    }
    return { ok: true }
  })

  const iconCandidate = join(APP_ROOT, 'build', 'icon.png')
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 640,
    title: 'Ivory Tower',
    backgroundColor: PAPER_BG,
    show: !IS_SMOKE,
    ...(existsSync(iconCandidate) ? { icon: iconCandidate } : {}),
    webPreferences: {
      preload: join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (activeHostOrigin && url.startsWith(activeHostOrigin)) {
      return { action: 'allow' }
    }
    if (url.startsWith('https://') || url.startsWith('http://')) {
      void shell.openExternal(url)
    }
    return { action: 'deny' }
  })

  const launchOrRestartHost = async () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    await mainWindow.loadURL(
      buildStatusDataUrl('Studio wird geöffnet…', 'Lokale Setzerei & Quellenarchiv werden gestartet.'),
    )
    await stopDshHost()
    const shimBinDir = ensureNodeShimBin(dshHome)
    const readyUrl = await startDshHost({ dshBinPath, dshHome, coursesRoot, shimBinDir })
    activeHostOrigin = new URL(readyUrl).origin
    await mainWindow.loadURL(readyUrl)
    return readyUrl
  }

  installMenu({
    coursesRoot,
    dshHome,
    onboardingMeta,
    onChangeKey: async () => {
      if (!mainWindow || mainWindow.isDestroyed() || !onboardingMeta) return
      await stopDshHost()
      await promptForStudioKey(mainWindow, dshHome, onboardingMeta, true)
      await launchOrRestartHost()
    },
    onReload: () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.reload()
      }
    },
  })

  if (!existsSync(dshBinPath) || !existsSync(seedDir)) {
    const msg = `Staged Studio runtime not found under ${resourcesRoot}.\nRun "pnpm run desktop:stage" first.`
    if (IS_SMOKE) throw new Error(msg)
    await mainWindow.loadURL(buildStatusDataUrl('Runtime Not Staged', 'Run desktop:stage before launching.', msg))
    return
  }

  seedOrUpdateStudioHome(dshHome, seedDir, onboardingMeta)

  // First-run 1-paste key screen when baked preset exists and key is not yet entered
  if (!IS_SMOKE && onboardingMeta && !hasConfiguredKey(dshHome, onboardingMeta.apiKeyEnv)) {
    await promptForStudioKey(mainWindow, dshHome, onboardingMeta, false)
  }

  const readyUrl = await launchOrRestartHost()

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
    const detail = err instanceof Error ? err.stack || err.message : String(err)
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
    void bootStudioApp()
  }
})
