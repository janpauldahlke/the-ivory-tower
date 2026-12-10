import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { PLATFORM_EXTERNALS } from 'dsh-build-tools'
import { VERSION } from '../lib/core.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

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

function collectText(node, acc = []) {
  if (node === null || node === undefined || typeof node === 'boolean') return acc
  if (typeof node === 'string' || typeof node === 'number') {
    acc.push(String(node))
    return acc
  }
  if (Array.isArray(node)) {
    for (const c of node) collectText(c, acc)
    return acc
  }
  if (typeof node === 'object' && node.props?.children !== undefined) {
    collectText(node.props.children, acc)
  }
  return acc
}

function loadClient(reactShim, jsxRuntimeShim, navLang = 'de-DE') {
  const code = fs.readFileSync(path.join(ROOT, 'lib', 'client.js'), 'utf8')
  let reg = null
  const requiredModules = []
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
    navigator: { language: navLang },
    URLSearchParams,
    console,
  })
  context.globalThis = context
  vm.runInContext(code, context, { filename: 'lib/client.js' })
  const allowed = new Set(PLATFORM_EXTERNALS)
  const mod = reg.factory((modId) => {
    requiredModules.push(modId)
    assert.ok(allowed.has(modId), `Disallowed external require: ${modId}`)
    if (modId === 'react') return reactShim
    if (modId === 'react/jsx-runtime') return jsxRuntimeShim
    return {}
  })
  return { code, mod, requiredModules }
}

describe('CR-002 Wave-3 dogfood polish (dsh-ivory-shell@0.1.2)', () => {
  it('1. disables coder ui-trajectory in cordis.patch.yml while keeping ui-settings-general & ui-settings-models enabled', () => {
    assert.equal(VERSION, '0.2.2')
    const patchYml = fs.readFileSync(path.join(ROOT, 'cordis.patch.yml'), 'utf8')
    assert.match(patchYml, /- id:\s*ui-trajectory\s*\n\s*disabled:\s*true/)
    assert.doesNotMatch(patchYml, /- id:\s*ui-settings\s*\n\s*disabled:\s*true/)
    assert.doesNotMatch(patchYml, /- id:\s*ui-settings-general\s*\n\s*disabled:\s*true/)
    assert.doesNotMatch(patchYml, /- id:\s*ui-settings-models\s*\n\s*disabled:\s*true/)
  })

  it('2. consolidates Course + Document Proof on left and Follow + unified Stage/Turn pill on far bottom-right (zero duplicate "Working…")', async () => {
    const Fragment = Symbol.for('react.fragment')
    const vnode = (type, props, key = null) => ({ $$vnode: true, type, props: props ?? {}, key })
    let stateCells = []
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

    const { mod: client } = loadClient(reactShim, { Fragment, jsx: vnode, jsxs: vnode }, 'de-DE')

    // Reactive locale fallback when ctx.locale has no explicit override yet
    assert.equal(client.readCurrentLocale({}), 'de')
    assert.equal(client.readCurrentLocale({ locale: { current: '' } }), 'de')
    assert.equal(client.readCurrentLocale({ locale: { current: 'en' } }), 'en')

    const deskSnap = {
      ok: true,
      cwd: '/courses/geo-oberstufe',
      course: {
        slug: 'geo-oberstufe',
        title: 'Geographie Q2',
        path: '/courses/geo-oberstufe',
        createdAt: '2026-11-28T00:00:00Z',
        updatedAt: '2026-11-28T00:00:00Z',
      },
      activePacketId: 'p-a7tkx7kx',
      documents: [
        {
          id: 'p-a7tkx7kx',
          title: 'Kipppunkte im Klimasystem',
          rev: 12,
          updatedAt: '2026-11-28T00:00:00Z',
          statusDot: 'clean',
          stagedCount: 0,
          staleCount: 0,
          targetPages: 3,
          reviewMode: 'auto',
        },
      ],
      starterCards: [],
      shelfItems: [],
      galleyMounted: true,
    }

    const deskStore = client.createIvoryDeskStore(async () => ({
      ok: true,
      json: async () => deskSnap,
    }))
    await deskStore.refreshDesk('/courses/geo-oberstufe', 's-geo')

    const ctx = {
      locale: { current: 'en' },
      sidebarRight: { openTab() {} },
    }
    const StatusBar = client.createStatusBar(ctx, deskStore)

    // Case A: Busy turn WITH liveActivity -> left has Course + Doc summary; right has Follow + live stage pill (NO duplicate Working…!)
    stateCells = [
      'en',
      deskStore.getSnapshot(),
      { organ: 'plates', tool: 'plates_chart', label: 'Meereis', stepCount: 4 },
      true,
    ]
    cursor = 0
    const busyWithOrgan = StatusBar({
      sessionId: 's-geo',
      useWorkspaces: (sel) => sel({ items: [], archivedSessionIds: [], phase: 'ready' }),
      useSessions: (sel) =>
        sel({
          ids: ['s-geo'],
          byId: { 's-geo': { id: 's-geo', cwd: '/courses/geo-oberstufe', blank: false, running: true, updatedAt: 1 } },
          phase: 'ready',
        }),
      useSessionStatus: (sel) => sel(new Map([['s-geo', { running: true }]])),
    })

    const leftBusy = collectNodes(busyWithOrgan, (n) => n.props?.['data-testid'] === 'ivory-status-left')[0]
    const rightBusy = collectNodes(busyWithOrgan, (n) => n.props?.['data-testid'] === 'ivory-status-right')[0]
    assert.ok(leftBusy && rightBusy)

    const leftDocSummary = collectNodes(leftBusy, (n) => n.props?.['data-testid'] === 'ivory-status-doc-summary')[0]
    assert.ok(leftDocSummary, 'Document proof summary belongs on the left anchor')
    assert.match(collectText(leftBusy).join(' '), /Geographie Q2/)

    const rightFollow = collectNodes(rightBusy, (n) => n.props?.['data-testid'] === 'ivory-auto-follow-btn')[0]
    const rightStagePill = collectNodes(rightBusy, (n) => n.props?.['data-testid'] === 'ivory-live-stage-pill')[0]
    const rightTurnStatus = collectNodes(busyWithOrgan, (n) => n.props?.['data-testid'] === 'ivory-turn-status')
    assert.ok(rightFollow, 'Follow button sits in bottom-right cluster')
    assert.ok(rightStagePill, 'Live stage pill sits in bottom-right cluster')
    assert.equal(rightTurnStatus.length, 0, 'Must NOT render duplicate ivory-turn-status alongside ivory-live-stage-pill')
    assert.doesNotMatch(collectText(busyWithOrgan).join(' '), /Working/)

    // Case B: Idle turn (`!liveActivity`) -> right renders clean `● Ready` (`ivory-turn-status`)
    stateCells = ['en', deskStore.getSnapshot(), null, true]
    cursor = 0
    const idleTree = StatusBar({
      sessionId: 's-geo',
      useWorkspaces: (sel) => sel({ items: [], archivedSessionIds: [], phase: 'ready' }),
      useSessions: (sel) =>
        sel({
          ids: ['s-geo'],
          byId: { 's-geo': { id: 's-geo', cwd: '/courses/geo-oberstufe', blank: false, running: false, updatedAt: 1 } },
          phase: 'ready',
        }),
      useSessionStatus: (sel) => sel(new Map()),
    })
    const idleTurnStatus = collectNodes(idleTree, (n) => n.props?.['data-testid'] === 'ivory-turn-status')[0]
    assert.ok(idleTurnStatus, 'Idle state renders ivory-turn-status on far bottom-right')
    assert.match(collectText(idleTurnStatus).join(' '), /Ready/)
  })

  it('3. enforces zero position:fixed, zero .css sidecar, and only PLATFORM_EXTERNALS in lib/client.js', () => {
    const libFiles = fs.readdirSync(path.join(ROOT, 'lib'))
    assert.deepEqual(
      libFiles.filter((f) => f.endsWith('.css')),
      [],
      'Zero .css sidecar files allowed in lib/',
    )
    const clientCode = fs.readFileSync(path.join(ROOT, 'lib', 'client.js'), 'utf8')
    assert.doesNotMatch(clientCode, /position:\s*['"]?fixed/i, 'Zero position: fixed allowed in client bundle')
  })
})
