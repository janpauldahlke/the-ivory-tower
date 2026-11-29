// The Ivory Tower — Zero-Fork Electron Desktop Shell (`apps/ivory-desktop`).
//
// Spawns `@deepseek-ai/dsh` (`web --port 0 --no-open`) as a managed child process
// using Electron's own Node 24 runtime (`ELECTRON_RUN_AS_NODE=1`), seeds a
// zero-symlink 9-organ Studio profile into OS userData on first launch, and mounts
// the Studio inside a Paper-themed (`#FAF7F2`) BrowserWindow.
import { app, BrowserWindow, Menu, shell } from 'electron'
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

function seedOrUpdateStudioHome(dshHome, seedDir) {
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

  // Seed default home-level cordis.patch.yml once without overwriting user edits
  const seedHomePatch = join(seedDir, 'cordis.patch.yml')
  const userHomePatch = join(dshHome, 'cordis.patch.yml')
  if (existsSync(seedHomePatch) && !existsSync(userHomePatch)) {
    cpSync(seedHomePatch, userHomePatch)
  }

  if (!existsSync(webPkgJson) || seedStamp !== userStamp) {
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
    // Seed profile-level cordis.patch.yml ONLY if user does not already have one
    const seedWebPatch = join(seedDir, 'profiles', 'web', 'cordis.patch.yml')
    const userWebPatch = join(dshHome, 'profiles', 'web', 'cordis.patch.yml')
    if (existsSync(seedWebPatch) && !existsSync(userWebPatch)) {
      cpSync(seedWebPatch, userWebPatch)
    }
    writeFileSync(userStampFile, `${seedStamp}\n`, 'utf8')
  }
}

function buildStatusDataUrl(title, subtitle, detail = '') {
  const esc = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  const html = `<!doctype html>
<html lang="en">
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
    border: 1px solid #E3DCD0; border-radius: 10px; text-align: center;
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

    const child = spawn(process.execPath, [dshBinPath, 'web', '--port', '0', '--no-open'], {
      cwd: coursesRoot,
      env: {
        ...cleanEnv,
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
      } else if (!isQuitting && mainWindow && !mainWindow.isDestroyed()) {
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

function installMenu(coursesRoot, dshHome, reloadFn) {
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
    {
      label: 'File',
      submenu: [
        {
          label: 'Open Courses Folder',
          click: () => {
            void shell.openPath(coursesRoot)
          },
        },
        {
          label: 'Open Studio Data Folder',
          click: () => {
            void shell.openPath(dshHome)
          },
        },
        { type: 'separator' },
        {
          label: 'Reload Studio',
          accelerator: 'CmdOrCtrl+R',
          click: () => {
            reloadFn()
          },
        },
        { type: 'separator' },
        process.platform === 'darwin' ? { role: 'close' } : { role: 'quit' },
      ],
    },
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
  const { dshHome, coursesRoot } = resolveUserPaths()
  mkdirSync(coursesRoot, { recursive: true })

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

  installMenu(coursesRoot, dshHome, () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.reload()
    }
  })

  await mainWindow.loadURL(
    buildStatusDataUrl('Opening Your Studio Desk…', 'Starting local Typst workbench & archive services.'),
  )

  if (!existsSync(dshBinPath) || !existsSync(seedDir)) {
    const msg = `Staged Studio runtime not found under ${resourcesRoot}.\nRun "pnpm --filter ivory-desktop run stage:runtime" first.`
    if (IS_SMOKE) throw new Error(msg)
    await mainWindow.loadURL(buildStatusDataUrl('Runtime Not Staged', 'Run stage:runtime before launching.', msg))
    return
  }

  seedOrUpdateStudioHome(dshHome, seedDir)
  const shimBinDir = ensureNodeShimBin(dshHome)

  const readyUrl = await startDshHost({ dshBinPath, dshHome, coursesRoot, shimBinDir })
  activeHostOrigin = new URL(readyUrl).origin
  await mainWindow.loadURL(readyUrl)

  if (IS_SMOKE) {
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
        buildStatusDataUrl('Failed to Start Studio', 'See diagnostic log below.', detail),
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
