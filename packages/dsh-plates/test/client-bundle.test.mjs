import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as vm from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const clientPath = path.join(root, 'lib', 'client.js')

/** Allowed ModuleLoader / platform require ids (no arbitrary npm). */
const PLATFORM_EXTERNALS = new Set([
  'react',
  'react/jsx-runtime',
  'react/jsx-dev-runtime',
  '@deepseek-ai/dsh-client-ui-sidebar-right',
  '@deepseek-ai/dsh-client-locale',
  '@deepseek-ai/cordis',
])

function loadClientFactory() {
  let captured = null
  const src = fs.readFileSync(clientPath, 'utf8')
  const sandbox = {
    URLSearchParams,
    window: {
      __ModuleLoader__: {
        load(entry) {
          captured = entry
        },
      },
    },
  }
  vm.runInNewContext(src, sandbox, { filename: 'lib/client.js' })
  assert.ok(captured && typeof captured.factory === 'function', 'ModuleLoader factory captured')
  const fakeRequire = (id) => {
    if (id === 'react') {
      return {
        useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
        useEffect: () => {},
        useCallback: (fn) => fn,
        useRef: (init) => ({ current: init }),
      }
    }
    if (id === 'react/jsx-runtime') {
      return {
        jsx: (type, props) => ({ type, props }),
        jsxs: (type, props) => ({ type, props }),
        Fragment: Symbol.for('react.fragment'),
      }
    }
    return {}
  }
  return captured.factory(fakeRequire)
}

describe('client bundle', () => {
  it('is ModuleLoader-wrapped CJS with no css sidecar and only platform requires', () => {
    assert.equal(fs.existsSync(clientPath), true)
    const src = fs.readFileSync(clientPath, 'utf8')
    assert.match(src, /^window\.__ModuleLoader__\.load\(\{\s*id:\s*"dsh-plates"/)
    assert.equal(fs.existsSync(path.join(root, 'lib', 'client.css')), false)

    const requires = [...src.matchAll(/require\("([^"]+)"\)/g)].map((m) => m[1])
    for (const id of requires) {
      assert.ok(
        PLATFORM_EXTERNALS.has(id) || id.startsWith('@deepseek-ai/'),
        `unexpected require("${id}")`,
      )
    }
  })

  it('registers real sidebarRightTabs definition + sidebar.right.pane.tab slot and tears down cleanly', () => {
    const clientMod = loadClientFactory()
    assert.equal(clientMod.name, 'dsh-plates')
    assert.deepEqual(Array.from(clientMod.inject), ['slots', 'sidebarRightTabs'])

    const registeredTabs = new Map()
    const registeredSlots = new Map()
    const disposers = []
    let localeCode = 'en'

    const ctx = {
      effect(fn) {
        const d = fn()
        if (typeof d === 'function') disposers.push(d)
      },
      get(key) {
        if (key === 'locale') return { current: localeCode }
        return undefined
      },
      sidebarRightTabs: {
        register(def) {
          registeredTabs.set(def.id, def)
          return () => registeredTabs.delete(def.id)
        },
      },
      slots: {
        inject(slotName, fn) {
          assert.equal(slotName, 'sidebar.right.pane.tab')
          return fn()
        },
        register(target, component) {
          registeredSlots.set(`${target.name}:${target.key}`, component)
          return () => registeredSlots.delete(`${target.name}:${target.key}`)
        },
      },
    }

    clientMod.apply(ctx)

    const tabDef = registeredTabs.get('plates')
    assert.ok(tabDef, 'plates tab definition registered')
    assert.equal(tabDef.kind, 'plates')
    assert.equal(typeof tabDef.title, 'function', 'def.title must be a function')
    assert.equal(tabDef.title(), 'Plates')
    assert.equal(tabDef.guide?.length, 1)
    assert.equal(tabDef.guide[0].order, 295)
    assert.equal(typeof tabDef.guide[0].title, 'function')
    assert.equal(typeof tabDef.guide[0].description, 'function')
    assert.equal(tabDef.guide[0].icon, clientMod.PlatesIcon)

    localeCode = 'de-DE'
    assert.equal(tabDef.title(), 'Bildtafeln')

    assert.equal(
      registeredSlots.get('sidebar.right.pane.tab:plates'),
      clientMod.PlatesPane,
      'PlatesPane mounted on sidebar.right.pane.tab slot',
    )

    for (const d of disposers) d()
    assert.equal(registeredTabs.size, 0)
    assert.equal(registeredSlots.size, 0)
  })

  it('usePlatesSlotContext invokes useSessions/useWorkspaces as selector hooks and never defaults to "/"', () => {
    const { usePlatesSlotContext } = loadClientFactory()

    // Empty / unhydrated state -> undefined cwd (never "/")
    const empty = usePlatesSlotContext({})
    assert.equal(empty.cwd, undefined)
    assert.equal(empty.sessionId, undefined)

    // Selector hooks resolve active mainView session cwd
    const resolved = usePlatesSlotContext({
      useSessions: (sel) =>
        sel({
          ids: ['s-idle', 's-active'],
          byId: {
            's-idle': { id: 's-idle', cwd: '/courses/old', retainedBy: { mainView: 0 } },
            's-active': {
              id: 's-active',
              cwd: '/home/user/IvoryTower/Courses/geschichte-9b',
              retainedBy: { mainView: 1 },
            },
          },
        }),
      useWorkspaces: (sel) =>
        sel({
          items: [{ workspaceId: 'ws-1', path: '/fallback/ws' }],
        }),
    })
    assert.equal(resolved.sessionId, 's-active')
    assert.equal(resolved.cwd, '/home/user/IvoryTower/Courses/geschichte-9b')
  })
})
