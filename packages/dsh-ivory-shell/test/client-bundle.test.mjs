import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { PLATFORM_EXTERNALS } from 'dsh-build-tools'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/**
 * Minimal pure-JS React runtime harness for deterministic VNode tree inspection in `node --test`
 * without installing `react` or `jsdom`.
 */
function createMockReactRuntime() {
  const Fragment = Symbol.for('react.fragment')

  function createVNode(type, props, key = null) {
    return { $$vnode: true, type, props: props ?? {}, key }
  }

  const runtime = {
    currentStateValues: [],
    stateCursor: 0,
    resetRender() {
      runtime.stateCursor = 0
    },
    renderTree(Component, props, resetState = true) {
      if (resetState) runtime.currentStateValues = []
      runtime.resetRender()
      return expandVNode(Component(props))
    },
  }

  function expandVNode(node) {
    if (node == null || typeof node === 'boolean' || typeof node === 'string' || typeof node === 'number') {
      return node
    }
    if (Array.isArray(node)) {
      return node.map(expandVNode)
    }
    if (node.$$vnode && typeof node.type === 'function') {
      return expandVNode(node.type(node.props))
    }
    if (node.$$vnode) {
      const children = node.props?.children
      if (children === undefined) {
        return node
      }
      const expandedChildren = Array.isArray(children)
        ? children.map(expandVNode)
        : expandVNode(children)
      return {
        ...node,
        props: {
          ...node.props,
          children: expandedChildren,
        },
      }
    }
    return node
  }

  const reactShim = {
    Fragment,
    useState(initial) {
      const idx = runtime.stateCursor++
      if (!(idx in runtime.currentStateValues)) {
        runtime.currentStateValues[idx] = typeof initial === 'function' ? initial() : initial
      }
      const setter = (next) => {
        runtime.currentStateValues[idx] =
          typeof next === 'function' ? next(runtime.currentStateValues[idx]) : next
      }
      return [runtime.currentStateValues[idx], setter]
    },
    useEffect() {
      // No-op during synchronous VNode snapshot render
    },
    useCallback(fn) {
      return fn
    },
    useMemo(factory) {
      return factory()
    },
    useRef(initial) {
      return { current: initial }
    },
  }

  const jsxRuntimeShim = {
    Fragment,
    jsx: createVNode,
    jsxs: createVNode,
  }

  return { reactShim, jsxRuntimeShim, renderTree: runtime.renderTree }
}

function collectNodes(node, predicate, acc = []) {
  if (!node || typeof node !== 'object') return acc
  if (Array.isArray(node)) {
    for (const child of node) collectNodes(child, predicate, acc)
    return acc
  }
  if (predicate(node)) {
    acc.push(node)
  }
  if (node.props?.children !== undefined) {
    collectNodes(node.props.children, predicate, acc)
  }
  return acc
}

function loadClientBundleInSandbox(reactRuntime) {
  const clientJsPath = path.join(ROOT, 'lib', 'client.js')
  const code = fs.readFileSync(clientJsPath, 'utf8')

  const requiredModules = []
  let loadedRegistration = null
  const appendedStyles = []

  const mockDocument = {
    head: {
      appendChild(el) {
        appendedStyles.push(el)
      },
    },
    createElement(tag) {
      const attrs = new Map()
      const el = {
        tagName: tag.toUpperCase(),
        textContent: '',
        removed: false,
        setAttribute(k, v) {
          attrs.set(k, v)
        },
        getAttribute(k) {
          return attrs.get(k) ?? null
        },
        remove() {
          el.removed = true
        },
      }
      return el
    },
  }

  const sandboxWindow = {
    __ModuleLoader__: {
      load(reg) {
        loadedRegistration = reg
      },
    },
    setInterval: () => 1,
    clearInterval: () => {},
  }

  const context = vm.createContext({
    window: sandboxWindow,
    document: mockDocument,
    navigator: { language: 'en-US' },
    URLSearchParams,
    console,
  })
  context.globalThis = context

  vm.runInContext(code, context, { filename: 'lib/client.js' })
  assert.ok(loadedRegistration, 'window.__ModuleLoader__.load must be called at bundle top level')

  const allowedSet = new Set(PLATFORM_EXTERNALS)
  const customRequire = (modId) => {
    requiredModules.push(modId)
    assert.ok(
      allowedSet.has(modId),
      `Forbidden client require("${modId}") outside PLATFORM_EXTERNALS`,
    )
    if (modId === 'react') return reactRuntime.reactShim
    if (modId === 'react/jsx-runtime') return reactRuntime.jsxRuntimeShim
    return {}
  }

  const exportsObj = loadedRegistration.factory(customRequire)
  return { code, loadedRegistration, exportsObj, requiredModules, appendedStyles }
}

describe('M3 — Client bundle integrity, 7 UI slots, Turn-Busy Lock & Composer preservation', () => {
  it('wraps lib/client.js in window.__ModuleLoader__.load, emits zero .css sidecars, and requires only PLATFORM_EXTERNALS', () => {
    const libFiles = fs.readdirSync(path.join(ROOT, 'lib'))
    const cssFiles = libFiles.filter((f) => f.endsWith('.css'))
    assert.deepEqual(cssFiles, [], 'must emit zero sidecar .css files in lib/')

    const reactRuntime = createMockReactRuntime()
    const { code, loadedRegistration, exportsObj, requiredModules } =
      loadClientBundleInSandbox(reactRuntime)

    assert.ok(
      code.startsWith('window.__ModuleLoader__.load({ id: "dsh-ivory-shell", factory: (require) => {'),
    )
    const codeWithoutSourceMap = code.replace(/\/\/# sourceMappingURL=.*$/m, '').trimEnd()
    assert.ok(codeWithoutSourceMap.endsWith('return module.exports; } });'))
    assert.equal(loadedRegistration.id, 'dsh-ivory-shell')
    assert.equal(exportsObj.name, 'dsh-ivory-shell')
    assert.deepEqual([...exportsObj.inject], ['slots', 'theme', 'locale'])
    assert.ok(requiredModules.length > 0)
  })

  it('registers theme tokens, embedded style, EN/DE locales, compact chat seed, and all 7 priority -10 slots', () => {
    const reactRuntime = createMockReactRuntime()
    const { exportsObj, appendedStyles } = loadClientBundleInSandbox(reactRuntime)

    const registeredSlots = new Map()
    const disposers = []
    let themeCall = null
    let localeCall = null
    const chatSettings = {}

    const ctx = {
      effect(fn) {
        const teardown = fn()
        if (typeof teardown === 'function') disposers.push(teardown)
      },
      theme: {
        overrideTokens(owner, tokens) {
          themeCall = { owner, tokens }
          return () => {
            themeCall = null
          }
        },
      },
      locale: {
        current: 'de',
        register(ns, bundles) {
          localeCall = { ns, bundles }
          return () => {
            localeCall = null
          }
        },
      },
      configForms: {
        get(id) {
          if (id !== 'ui-chat') return undefined
          return {
            getSnapshot: () => ({ value: chatSettings }),
            subscribe: () => () => {},
            set(k, v) {
              chatSettings[k] = v
            },
          }
        },
      },
      slots: {
        register(options, component) {
          registeredSlots.set(options.name, { options, component })
          return () => {
            registeredSlots.delete(options.name)
          }
        },
      },
    }

    exportsObj.apply(ctx)

    // 1. Theme tokens
    assert.equal(themeCall?.owner, 'dsh-ivory-shell')
    assert.equal(themeCall?.tokens['--dsw-alias-bg-base'].light, '#EFE9DF')

    // 2. Embedded <style data-dsh-ivory-shell="0.1.2">
    assert.equal(appendedStyles.length, 1)
    assert.equal(appendedStyles[0].getAttribute('data-dsh-ivory-shell'), '0.2.2')
    assert.match(appendedStyles[0].textContent, /--ivory-paper:\s*#FAF7F2/)

    // 3. Locale registration (en + de + zh fallback)
    assert.equal(localeCall?.ns, 'ivoryShell')
    assert.ok(localeCall?.bundles.en)
    assert.ok(localeCall?.bundles.de)
    assert.ok(localeCall?.bundles.zh)

    // 4. Compact chat seed applied once when unset
    assert.equal(chatSettings.transcriptView, 'compact')
    assert.equal(chatSettings.performanceUsage, 'compact')

    // 5. All 8 slots registered at priority/order -10
    const expectedSlots = [
      ['sidebar.brand.mark', 'priority', -10],
      ['sidebar.brand.name', 'priority', -10],
      ['sidebar.workspaces', 'priority', -10],
      ['sidebar.footer.action', 'order', -10],
      ['conversation.hero.brand.mark', 'priority', -10],
      ['conversation.hero.frame', 'order', -10],
      ['conversation.input.dock', 'order', -10],
      ['shell.bottom', 'priority', -10],
    ]
    assert.equal(registeredSlots.size, 8)
    for (const [slotName, rankKey, expectedVal] of expectedSlots) {
      const entry = registeredSlots.get(slotName)
      assert.ok(entry, `Missing slot registration: ${slotName}`)
      assert.equal(entry.options[rankKey], expectedVal, `${slotName} ${rankKey} must be -10`)
    }

    // 6. Verify Read-Anywhere / Single-Flight Turn Lock in `StudioShelf` & `StagedBanner`
    const StudioShelf = registeredSlots.get('sidebar.workspaces').component
    const StagedBanner = registeredSlots.get('conversation.input.dock').component
    const mockWorkspacesSnap = {
      items: [
        {
          workspaceId: 'ws-1',
          path: '/courses/history-9b',
          title: 'History 9b',
          sessionIds: ['sess-1', 'sess-2'],
          updatedAt: '2026-11-27T11:00:00.000Z',
        },
      ],
      archivedSessionIds: [],
      phase: 'ready',
    }
    const makeSessionsSnap = (running, activeId = 'sess-1') => ({
      ids: ['sess-1', 'sess-2'],
      byId: {
        'sess-1': {
          id: 'sess-1',
          cwd: '/courses/history-9b',
          title: 'Drafting Unit 1',
          blank: false,
          running,
          updatedAt: 2000,
          retainedBy: { mainView: activeId === 'sess-1' ? 1 : 0 },
        },
        'sess-2': {
          id: 'sess-2',
          cwd: '/courses/history-9b',
          title: 'Older Seminar Notes',
          blank: false,
          running: false,
          updatedAt: 1000,
          retainedBy: { mainView: activeId === 'sess-2' ? 1 : 0 },
        },
      },
      phase: 'ready',
    })

    const idleTree = reactRuntime.renderTree(StudioShelf, {
      wide: true,
      useWorkspaces: (sel) => sel(mockWorkspacesSnap),
      useSessions: (sel) => sel(makeSessionsSnap(false, 'sess-1')),
      useSessionStatus: (sel) => sel(new Map([['sess-1', { running: false }]])),
    })
    assert.equal(idleTree.props['data-turn-busy'], 'false')
    assert.equal(idleTree.props['data-any-busy'], 'false')
    assert.equal(
      collectNodes(idleTree, (n) => n.props?.['data-testid'] === 'ivory-turn-busy-pill').length,
      0,
    )
    const idleConvBtn = collectNodes(
      idleTree,
      (n) => n.props?.['data-testid'] === 'ivory-conv-sess-1',
    )[0]
    assert.equal(Boolean(idleConvBtn.props.disabled), false)

    // Viewing running sess-1: [+ New] is locked, while browsing conversations & courses stays enabled
    const busyTree = reactRuntime.renderTree(StudioShelf, {
      wide: true,
      useWorkspaces: (sel) => sel(mockWorkspacesSnap),
      useSessions: (sel) => sel(makeSessionsSnap(true, 'sess-1')),
      useSessionStatus: (sel) => sel(new Map([['sess-1', { running: true }]])),
    })
    assert.equal(busyTree.props['data-turn-busy'], 'true')
    assert.equal(busyTree.props['data-any-busy'], 'true')
    const busyPill = collectNodes(
      busyTree,
      (n) => n.props?.['data-testid'] === 'ivory-turn-busy-pill',
    )[0]
    assert.ok(busyPill, 'Expected German Turn-Busy pill when isTurnBusy is true')

    const busySelect = collectNodes(busyTree, (n) => n.type === 'select')[0]
    const busyNewCourseOption = collectNodes(
      busyTree,
      (n) => n.type === 'option' && n.props?.value === '__new__',
    )[0]
    const busyNewBtn = collectNodes(
      busyTree,
      (n) => n.props?.['data-testid'] === 'ivory-new-session-btn',
    )[0]
    const busyOlderConvBtn = collectNodes(
      busyTree,
      (n) => n.props?.['data-testid'] === 'ivory-conv-sess-2',
    )[0]
    const runningConvDot = collectNodes(
      busyTree,
      (n) => n.props?.['data-testid'] === 'ivory-conv-running-sess-1',
    )[0]
    assert.equal(Boolean(busySelect.props.disabled), false, 'Course reading switch stays enabled')
    assert.equal(busyNewCourseOption.props.disabled, true, '+ New course option is locked')
    assert.equal(busyNewBtn.props.disabled, true, '[+ New] session button is locked')
    assert.equal(Boolean(busyOlderConvBtn.props.disabled), false, 'Older conversations stay clickable to read')
    assert.ok(runningConvDot, 'Running conversation displays live ◐ indicator')

    // Active running session does NOT mount read-only dock lock (native Stop stays untouched)
    const activeDockTree = reactRuntime.renderTree(StagedBanner, {
      sessionId: 'sess-1',
      useWorkspaces: (sel) => sel(mockWorkspacesSnap),
      useSessions: (sel) => sel(makeSessionsSnap(true, 'sess-1')),
      useSessionStatus: (sel) => sel(new Map([['sess-1', { running: true }]])),
    })
    assert.equal(activeDockTree, null)

    // Viewing older idle sess-2 while sess-1 streams: mounts read-only lock banner + Jump button
    const backgroundShelfTree = reactRuntime.renderTree(StudioShelf, {
      wide: true,
      useWorkspaces: (sel) => sel(mockWorkspacesSnap),
      useSessions: (sel) => sel(makeSessionsSnap(true, 'sess-2')),
      useSessionStatus: (sel) => sel(new Map([['sess-1', { running: true }]])),
    })
    const bgJumpPill = collectNodes(
      backgroundShelfTree,
      (n) => n.props?.['data-testid'] === 'ivory-turn-busy-pill',
    )[0]
    assert.equal(bgJumpPill.type, 'button', 'Background busy pill becomes clickable jump button')

    const idleWhileBgBusyDock = reactRuntime.renderTree(StagedBanner, {
      sessionId: 'sess-2',
      useWorkspaces: (sel) => sel(mockWorkspacesSnap),
      useSessions: (sel) => sel(makeSessionsSnap(true, 'sess-2')),
      useSessionStatus: (sel) => sel(new Map([['sess-1', { running: true }]])),
    })
    const readOnlyBanner = collectNodes(
      idleWhileBgBusyDock,
      (n) => n.props?.['data-ivory-readonly-lock'] === 'true',
    )[0]
    assert.ok(readOnlyBanner, 'Idle conversation mounts read-only composer lock while sess-1 runs')

    // 7. Verify Composer DOM slot preservation in `conversation.hero.frame` across hero: true <-> false
    const StartDeskFrame = registeredSlots.get('conversation.hero.frame').component
    const composerSentinel = { $$vnode: true, type: 'textarea', props: { id: 'composer' }, key: null }

    const heroTrueTree = reactRuntime.renderTree(StartDeskFrame, {
      hero: true,
      children: composerSentinel,
      useWorkspaces: (sel) => sel(mockWorkspacesSnap),
      useSessions: (sel) => sel(makeSessionsSnap(false)),
      useSessionStatus: (sel) => sel(new Map()),
    })
    const heroFalseTree = reactRuntime.renderTree(StartDeskFrame, {
      hero: false,
      children: composerSentinel,
      useWorkspaces: (sel) => sel(mockWorkspacesSnap),
      useSessions: (sel) => sel(makeSessionsSnap(false)),
      useSessionStatus: (sel) => sel(new Map()),
    })

    assert.equal(heroTrueTree.type, 'div')
    assert.equal(heroFalseTree.type, 'div')
    assert.equal(heroTrueTree.props['data-ivory-hero'], 'true')
    assert.equal(heroFalseTree.props['data-ivory-hero'], 'false')
    assert.equal(Array.isArray(heroTrueTree.props.children), true)
    assert.equal(Array.isArray(heroFalseTree.props.children), true)
    assert.equal(heroTrueTree.props.children.length, 2)
    assert.equal(heroFalseTree.props.children.length, 2)
    assert.notEqual(heroTrueTree.props.children[0], null)
    assert.equal(heroFalseTree.props.children[0], null)
    // Exact same child slot index [1] holds composerSentinel in both modes!
    assert.equal(heroTrueTree.props.children[1], composerSentinel)
    assert.equal(heroFalseTree.props.children[1], composerSentinel)

    // 8. Clean disposal removes style and unregisters all 7 slots
    while (disposers.length > 0) {
      disposers.pop()()
    }
    assert.equal(appendedStyles[0].removed, true)
    assert.equal(registeredSlots.size, 0)
  })

  it('ships valid Plugin Manager metadata (package.json, icon.svg, locale/en.json, locale/de.json)', () => {
    const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))
    assert.equal(pkg.version, '0.2.2')
    assert.equal(pkg.exports['./locale/*.json'], './locale/*.json')
    assert.equal(pkg.exports['./icon'], './icon.svg')
    assert.ok(pkg.files.includes('locale/*.json'))
    assert.ok(pkg.files.includes('icon.svg'))
    assert.equal(pkg.dsh.client.inject.length, 7)

    const iconStat = fs.statSync(path.join(ROOT, 'icon.svg'))
    assert.ok(iconStat.size > 50 && iconStat.size <= 8192)

    const enMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'locale', 'en.json'), 'utf8'))
    const deMeta = JSON.parse(fs.readFileSync(path.join(ROOT, 'locale', 'de.json'), 'utf8'))
    assert.equal(enMeta.meta.title, 'Ivory Tower studio shell')
    assert.ok(deMeta.meta.title.includes('Ivory Tower'))
  })
})
