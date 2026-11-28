import { describe, it, afterEach } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import http from 'node:http'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { PLATFORM_EXTERNALS } from 'dsh-build-tools'
import { CourseStore, createIvoryRouteHandlers } from '../lib/index.js'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const tempDirs = []
const activeServers = []

function makeTempDir() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ivory-cr001-'))
  tempDirs.push(dir)
  return dir
}

afterEach(async () => {
  while (activeServers.length > 0) {
    const srv = activeServers.pop()
    await new Promise((r) => srv.close(() => r()))
  }
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()
    if (d && fs.existsSync(d)) fs.rmSync(d, { recursive: true, force: true })
  }
})

function loadClientExports(reactShim, jsxRuntimeShim, extraGlobals = {}) {
  const code = fs.readFileSync(path.join(ROOT, 'lib', 'client.js'), 'utf8')
  let reg = null
  const context = vm.createContext({
    window: {
      __ModuleLoader__: { load: (r) => { reg = r } },
      setInterval: () => 1,
      clearInterval: () => {},
    },
    document: {
      head: { appendChild() {} },
      createElement: () => ({ setAttribute() {}, remove() {}, textContent: '' }),
    },
    navigator: { language: 'de-DE' },
    URLSearchParams,
    console,
    ...extraGlobals,
  })
  context.globalThis = context
  vm.runInContext(code, context, { filename: 'lib/client.js' })
  const allowed = new Set(PLATFORM_EXTERNALS)
  return reg.factory((modId) => {
    assert.ok(allowed.has(modId))
    if (modId === 'react') return reactShim
    if (modId === 'react/jsx-runtime') return jsxRuntimeShim
    return {}
  })
}

function collectNodes(node, pred, acc = []) {
  if (!node || typeof node !== 'object') return acc
  if (Array.isArray(node)) {
    for (const c of node) collectNodes(c, pred, acc)
    return acc
  }
  if (pred(node)) acc.push(node)
  if (node.props?.children !== undefined) collectNodes(node.props.children, pred, acc)
  return acc
}

describe('CR-001 Wave-2 dogfood polish (dsh-ivory-shell@0.1.1)', () => {
  it('disables coder/cloud-SERP relics and anchors .dsh/ + user-prompt-language rules in cordis.patch.yml', () => {
    const patchYml = fs.readFileSync(path.join(ROOT, 'cordis.patch.yml'), 'utf8')
    for (const id of [
      'ui-plugin-manager',
      'ui-settings-web-search',
      'ui-settings-subagent',
      'ui-settings-agent-loop',
      'web-search-deepseek',
      'web-deepseek-api',
      'web-fetch-http',
      'web',
    ]) {
      assert.match(
        patchYml,
        new RegExp(`- id:\\s*${id}\\s*\\n\\s*disabled:\\s*true`),
        `Expected ${id} disabled in cordis.patch.yml`,
      )
    }
    assert.match(patchYml, /Never\s+write or edit files inside \.dsh\/ directly/)
    assert.match(patchYml, /user's prompt language/)
  })

  it('confines POST /api/ivory-shell/reveal strictly to cwd (preferring galley-exports) and invokes injected opener', async () => {
    const rootDir = makeTempDir()
    const outsideDir = makeTempDir()
    const courseStore = new CourseStore(rootDir)
    const { course } = courseStore.ensureCourse({ title: 'Physik EF' })

    const openedPaths = []
    const handlers = createIvoryRouteHandlers({
      brandTitle: 'IVORY TOWER',
      courseStore,
      getGalley: () => undefined,
      getWorkspaceRegistry: () => undefined,
      getShelfItems: () => [],
      getStarterCards: () => [],
      ensureCourseAndSync: async (input) => courseStore.ensureCourse(input),
      openDirFn: (targetDir) => {
        openedPaths.push(targetDir)
      },
    })

    const srv = http.createServer(async (req, res) => {
      const handled = await handlers.dispatchByUrl(req, res)
      if (!handled) res.writeHead(404).end()
    })
    await new Promise((r) => srv.listen(0, '127.0.0.1', () => r()))
    activeServers.push(srv)
    const baseUrl = `http://127.0.0.1:${srv.address().port}`

    // 1. Default reveal opens `<course>/galley-exports` when present
    const okExports = await fetch(`${baseUrl}/api/ivory-shell/reveal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: course.path }),
    })
    assert.equal(okExports.status, 200)
    const okExportsJson = await okExports.json()
    assert.equal(okExportsJson.ok, true)
    assert.equal(okExportsJson.openedPath, fs.realpathSync(path.join(course.path, 'galley-exports')))
    assert.equal(openedPaths.length, 1)

    // 2. Explicit empty subpath opens `<course>` root
    const okRoot = await fetch(`${baseUrl}/api/ivory-shell/reveal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: course.path, subpath: '' }),
    })
    assert.equal(okRoot.status, 200)
    assert.equal((await okRoot.json()).openedPath, fs.realpathSync(course.path))

    // 3. `..` path traversal rejected with 400 (0 opener calls!)
    const badTraversal = await fetch(`${baseUrl}/api/ivory-shell/reveal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: course.path, subpath: '../outside' }),
    })
    assert.equal(badTraversal.status, 400)
    assert.equal(openedPaths.length, 2)

    // 4. Symlink escape inside course directory rejected with 400
    const symlinkEscape = path.join(course.path, 'plates-exports')
    fs.symlinkSync(outsideDir, symlinkEscape, 'dir')
    const badSymlink = await fetch(`${baseUrl}/api/ivory-shell/reveal`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: course.path, subpath: 'plates-exports' }),
    })
    assert.equal(badSymlink.status, 400)
    assert.equal(openedPaths.length, 2)
  })

  it('keeps Document, Companion, and Conversation rows enabled during isTurnBusy and calls layout.selectPanel(null)', async () => {
    const Fragment = Symbol.for('react.fragment')
    const vnode = (type, props, key = null) => ({ $$vnode: true, type, props: props ?? {}, key })
    const stateVals = []
    let cursor = 0
    const reactShim = {
      Fragment,
      useState(init) {
        const i = cursor++
        if (!(i in stateVals)) stateVals[i] = typeof init === 'function' ? init() : init
        return [stateVals[i], (n) => { stateVals[i] = typeof n === 'function' ? n(stateVals[i]) : n }]
      },
      useEffect() {},
      useCallback: (f) => f,
      useMemo: (f) => f(),
      useRef: (v) => ({ current: v }),
    }
    const client = loadClientExports(reactShim, { Fragment, jsx: vnode, jsxs: vnode })

    const selectPanelCalls = []
    const openedRightTabs = []
    const openedSessions = []
    const fetchCalls = []

    const deskSnap = {
      ok: true,
      cwd: '/courses/geschichte-9b',
      course: {
        slug: 'geschichte-9b',
        title: 'Geschichte 9b',
        path: '/courses/geschichte-9b',
        createdAt: '2026-11-28T00:00:00Z',
        updatedAt: '2026-11-28T00:00:00Z',
      },
      activePacketId: 'pkt-1',
      documents: [
        {
          id: 'pkt-1',
          title: 'Weimarer Republik AB',
          rev: 3,
          updatedAt: '2026-11-28T00:00:00Z',
          statusDot: 'clean',
          stagedCount: 0,
          staleCount: 0,
          targetPages: 1,
          reviewMode: 'auto',
        },
      ],
      starterCards: [],
      shelfItems: [
        {
          id: 'fundus-sources',
          section: 'sources',
          label: { en: 'Sources & Media', de: 'Quellen & Medien' },
          badge: 8,
          rightTabKind: 'fundus',
        },
      ],
      galleyMounted: true,
    }

    const deskStore = client.createIvoryDeskStore(async (url, init) => {
      fetchCalls.push({ url: String(url), init })
      if (String(url).startsWith('/api/ivory-shell/desk')) {
        return { ok: true, json: async () => deskSnap }
      }
      if (String(url) === '/api/ivory-shell/reveal') {
        return { ok: true, json: async () => ({ ok: true, openedPath: '/courses/geschichte-9b/galley-exports' }) }
      }
      return { ok: true, json: async () => ({ ok: true, courses: [] }) }
    })
    await deskStore.refreshDesk('/courses/geschichte-9b', 'sess-busy')

    const ctx = {
      locale: { current: 'de' },
      layout: {
        selectPanel(panelId) {
          selectPanelCalls.push(panelId)
        },
      },
      sidebarRight: {
        openTab(kind) {
          openedRightTabs.push(kind)
        },
      },
      uiWorkspace: {
        async openSession(sid) {
          openedSessions.push(sid)
        },
      },
    }

    const StudioShelf = client.createStudioShelf(ctx, deskStore)
    cursor = 0
    const tree = StudioShelf({
      wide: true,
      useWorkspaces: (sel) =>
        sel({
          items: [
            {
              workspaceId: 'ws-1',
              path: '/courses/geschichte-9b',
              title: 'Geschichte 9b',
              sessionIds: ['sess-busy'],
              updatedAt: '2026-11-28T00:00:00Z',
            },
          ],
          archivedSessionIds: [],
          phase: 'ready',
        }),
      useSessions: (sel) =>
        sel({
          ids: ['sess-busy'],
          byId: {
            'sess-busy': {
              id: 'sess-busy',
              cwd: '/courses/geschichte-9b',
              title: 'Weimarer Republik',
              blank: false,
              running: true,
              updatedAt: 100,
              retainedBy: { mainView: 1 },
            },
          },
          phase: 'ready',
        }),
      useSessionStatus: (sel) => sel(new Map([['sess-busy', { running: true }]])),
    })

    const docBtn = collectNodes(tree, (n) => n.props?.['data-testid'] === 'ivory-doc-pkt-1')[0]
    const compBtn = collectNodes(tree, (n) => n.props?.['data-testid'] === 'ivory-companion-fundus-sources')[0]
    const convBtn = collectNodes(tree, (n) => n.props?.['data-testid'] === 'ivory-conv-sess-busy')[0]
    const revealBtn = collectNodes(tree, (n) => n.props?.['data-testid'] === 'ivory-reveal-folder-btn')[0]

    assert.ok(docBtn && !docBtn.props.disabled, 'Document row must stay enabled during isTurnBusy')
    assert.ok(compBtn && !compBtn.props.disabled, 'Companion row must stay enabled during isTurnBusy')
    assert.ok(convBtn && !convBtn.props.disabled, 'Conversation row must stay enabled during isTurnBusy')
    assert.ok(revealBtn, 'Expected 📂 reveal folder button in Documents header')

    docBtn.props.onClick()
    compBtn.props.onClick()
    convBtn.props.onClick()
    revealBtn.props.onClick()
    await new Promise((r) => setTimeout(r, 10))

    assert.deepEqual(selectPanelCalls, [null, null, null], 'All 3 clicks must restore main conversation panel')
    assert.deepEqual(openedRightTabs, ['galley', 'fundus'])
    assert.deepEqual(openedSessions, ['sess-busy'])
    assert.ok(fetchCalls.some((c) => c.url === '/api/ivory-shell/reveal'))
  })

  it('renders StatusBar liveActivity stage pill, persists 👁️ Follow, and pauses auto-follow on manual rightbar click', () => {
    const Fragment = Symbol.for('react.fragment')
    const vnode = (type, props, key = null) => ({ $$vnode: true, type, props: props ?? {}, key })
    const storageMap = new Map()
    const fakeStorage = {
      getItem: (k) => (storageMap.has(k) ? storageMap.get(k) : null),
      setItem: (k, v) => storageMap.set(k, String(v)),
    }

    const stateCells = [
      'de', // [0] locale in useIvoryLocale
      undefined, // [1] storeSnap in useIvoryStoreSnapshot
      {
        organ: 'plates',
        tool: 'plates_exercise',
        label: 'Venn Monarchie',
        stepCount: 5,
      }, // [2] liveActivity in IvoryStatusBar
      true, // [3] autoFollow in IvoryStatusBar
    ]
    let cursor = 0
    const reactShim = {
      Fragment,
      useState(init) {
        const i = cursor++
        if (stateCells[i] === undefined) {
          stateCells[i] = typeof init === 'function' ? init() : init
        }
        return [
          stateCells[i],
          (next) => {
            stateCells[i] = typeof next === 'function' ? next(stateCells[i]) : next
          },
        ]
      },
      useEffect() {},
      useCallback: (f) => f,
      useMemo: (f) => f(),
      useRef: (v) => ({ current: v }),
    }

    const client = loadClientExports(reactShim, { Fragment, jsx: vnode, jsxs: vnode }, {
      localStorage: fakeStorage,
    })

    // 1. Default auto-follow preference + persistence
    assert.equal(client.readAutoFollowPref(fakeStorage), true)
    client.writeAutoFollowPref(false, fakeStorage)
    assert.equal(client.readAutoFollowPref(fakeStorage), false)
    client.writeAutoFollowPref(true, fakeStorage)

    // 2. Stage pill formatting for all 4 organs (exact 'web-missions' tab kind!)
    assert.match(
      client.formatLiveStagePill({ organ: 'web-missions', tool: 'mission_start', label: 'Search', stepCount: 3 }, 'en'),
      /🔍 Web Mission · #3/,
    )
    assert.match(
      client.formatLiveStagePill({ organ: 'fundus', tool: 'fundus_search', label: 'Archive', stepCount: 4 }, 'en'),
      /🏛️ Fundus · #4/,
    )
    assert.match(
      client.formatLiveStagePill({ organ: 'plates', tool: 'plates_exercise', label: 'Venn', stepCount: 5 }, 'en'),
      /📐 Plates · "Venn"/,
    )
    assert.match(
      client.formatLiveStagePill({ organ: 'galley', tool: 'galley_edit_block', label: 's1', stepCount: 8 }, 'en'),
      /📄 Galley · #8/,
    )

    // 3. Auto-follow state machine + polite pause rule
    assert.equal(
      client.shouldTriggerAutoFollow({
        autoFollow: true,
        isTurnBusy: true,
        sessionId: 's1',
        pausedSessionId: null,
        prevOrgan: 'fundus',
        nextOrgan: 'plates',
      }),
      true,
    )
    assert.equal(
      client.shouldTriggerAutoFollow({
        autoFollow: true,
        isTurnBusy: true,
        sessionId: 's1',
        pausedSessionId: 's1', // manually paused during turn s1!
        prevOrgan: 'fundus',
        nextOrgan: 'galley',
      }),
      false,
      'Manual rightbar tab click pauses Auto-Follow for the rest of the turn',
    )
    assert.equal(
      client.shouldTriggerAutoFollow({
        autoFollow: true,
        isTurnBusy: true,
        sessionId: 's2', // next turn/session automatically resumes!
        pausedSessionId: 's1',
        prevOrgan: null,
        nextOrgan: 'web-missions',
      }),
      true,
    )
    assert.equal(
      client.isManualRightbarTabTarget({
        closest: (sel) => (sel.includes('[role="tab"]') ? {} : null),
      }),
      true,
    )

    // 4. Render StatusBar while busy with liveActivity -> renders clickable stage pill + Follow toggle
    const openedTabs = []
    const ctx = {
      locale: { current: 'de' },
      sidebarRight: { openTab: (k) => openedTabs.push(k) },
    }
    const deskStore = client.createIvoryDeskStore()
    const StatusBar = client.createStatusBar(ctx, deskStore)
    cursor = 0
    const barTree = StatusBar({
      sessionId: 's1',
      useWorkspaces: (sel) => sel({ items: [], archivedSessionIds: [], phase: 'ready' }),
      useSessions: (sel) =>
        sel({
          ids: ['s1'],
          byId: { s1: { id: 's1', cwd: '/courses/g', blank: false, running: true, updatedAt: 1 } },
          phase: 'ready',
        }),
      useSessionStatus: (sel) => sel(new Map([['s1', { running: true }]])),
    })

    const stagePill = collectNodes(barTree, (n) => n.props?.['data-testid'] === 'ivory-live-stage-pill')[0]
    const followBtn = collectNodes(barTree, (n) => n.props?.['data-testid'] === 'ivory-auto-follow-btn')[0]
    assert.ok(stagePill, 'Expected live stage pill when isTurnBusy and liveActivity present')
    assert.equal(stagePill.props['data-organ'], 'plates')
    assert.ok(followBtn && followBtn.props['data-active'] === 'true')

    stagePill.props.onClick()
    assert.deepEqual(openedTabs, ['plates'])
  })
})
