import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import * as vm from 'node:vm'
import { PLATFORM_EXTERNALS } from 'dsh-build-tools'

const ROOT = path.resolve(import.meta.dirname, '..')

function createMockReact() {
  const jsx = (type, props, key) => ({ type, props: props ?? {}, key: key ?? null })
  return {
    react: {
      Fragment: Symbol.for('react.fragment'),
      useState: (init) => [typeof init === 'function' ? init() : init, () => {}],
      useEffect: () => {},
      useCallback: (fn) => fn,
      useMemo: (fn) => fn(),
      useRef: (init) => ({ current: init }),
    },
    jsxRuntime: {
      Fragment: Symbol.for('react.fragment'),
      jsx,
      jsxs: jsx,
    },
  }
}

function collectText(node) {
  if (node == null || typeof node === 'boolean') return ''
  if (typeof node === 'string' || typeof node === 'number') return String(node)
  if (Array.isArray(node)) return node.map(collectText).join(' ')
  if (typeof node === 'object' && node.props) {
    return collectText(node.props.children)
  }
  return ''
}

describe('M3 — Client ModuleLoader CJS Bundle, Slot Wiring & Selector Hooks', () => {
  it('loads cleanly in node:vm with zero .css sidecar, only PLATFORM_EXTERNALS, top-level conversation.input.dock (order: -5), and safe cwd resolution', () => {
    assert.equal(fs.existsSync(path.join(ROOT, 'lib', 'client.css')), false, 'Must not emit lib/client.css')

    const code = fs.readFileSync(path.join(ROOT, 'lib', 'client.js'), 'utf8')
    let loadedPayload = null
    const requiredSpecifiers = []

    const sandbox = {
      window: {
        __ModuleLoader__: {
          load(payload) {
            loadedPayload = payload
          },
        },
      },
      globalThis: {},
      console,
    }
    vm.runInNewContext(code, sandbox, { filename: 'lib/client.js' })

    assert.ok(loadedPayload, 'window.__ModuleLoader__.load must be called')
    assert.equal(loadedPayload.id, 'dsh-regisseur')
    assert.equal(typeof loadedPayload.factory, 'function')

    const { react, jsxRuntime } = createMockReact()
    const allowedSet = new Set(PLATFORM_EXTERNALS)

    const pluginExports = loadedPayload.factory((specifier) => {
      requiredSpecifiers.push(specifier)
      assert.ok(
        allowedSet.has(specifier),
        `Disallowed client require("${specifier}"); must stay in PLATFORM_EXTERNALS`,
      )
      if (specifier === 'react') return react
      if (specifier === 'react/jsx-runtime') return jsxRuntime
      return {}
    })

    assert.equal(pluginExports.name, 'dsh-regisseur')
    assert.deepEqual([...pluginExports.inject], ['slots'])
    assert.equal(typeof pluginExports.apply, 'function')

    const appendedStyles = []
    const effects = []
    const registeredSlots = []
    let currentLocale = 'de-DE'

    sandbox.document = {
      head: {
        appendChild(el) {
          appendedStyles.push(el)
        },
      },
      createElement(tag) {
        const attrs = {}
        return {
          tagName: tag.toUpperCase(),
          textContent: '',
          setAttribute(k, v) {
            attrs[k] = v
          },
          getAttribute(k) {
            return attrs[k]
          },
          remove() {
            const idx = appendedStyles.indexOf(this)
            if (idx >= 0) appendedStyles.splice(idx, 1)
          },
        }
      },
    }

    {
      const ctx = {
        effect(fn) {
          const teardown = fn()
          if (typeof teardown === 'function') effects.push(teardown)
        },
        get(key) {
          if (key === 'locale') return { current: currentLocale, subscribe: () => () => {} }
          return undefined
        },
        slots: {
          inject(slotKey, cb) {
            assert.equal(slotKey, 'conversation.input.dock')
            return cb()
          },
          register(options, component) {
            const entry = { options, component }
            registeredSlots.push(entry)
            return () => {
              const idx = registeredSlots.indexOf(entry)
              if (idx >= 0) registeredSlots.splice(idx, 1)
            }
          },
        },
      }

      pluginExports.apply(ctx)

      assert.equal(appendedStyles.length, 1)
      assert.equal(appendedStyles[0].getAttribute('data-dsh-regisseur'), '0.1.2')
      assert.doesNotMatch(appendedStyles[0].textContent, /position\s*:\s*fixed/i)
      assert.equal(registeredSlots.length, 1)
      assert.deepEqual({ ...registeredSlots[0].options }, {
        name: 'conversation.input.dock',
        id: 'regisseur-mode-pill',
        order: -5,
      })

      // Selector-hook resolution: NEVER default cwd to '/' when empty!
      const emptyRuntime = pluginExports.resolveSlotRuntime({
        sessionId: 'sess-empty',
        useWorkspaces: (sel) => sel({ items: [], archivedSessionIds: [], phase: 'ready' }),
        useSessions: (sel) =>
          sel({
            ids: ['sess-empty'],
            byId: {
              'sess-empty': {
                id: 'sess-empty',
                cwd: '',
                blank: false,
                running: false,
                updatedAt: 1,
              },
            },
            phase: 'ready',
          }),
        useSessionStatus: (sel) => sel(new Map()),
      })
      assert.equal(emptyRuntime.cwd, null, 'cwd must be null (never "/") when session/workspace has no path')
      assert.equal(emptyRuntime.isTurnBusy, false)

      const busyRuntime = pluginExports.resolveSlotRuntime({
        sessionId: 'sess-1',
        useWorkspaces: (sel) =>
          sel({
            items: [
              {
                workspaceId: 'ws-1',
                path: '/courses/geschichte-9b/',
                title: 'Geschichte 9b',
                sessionIds: ['sess-1'],
                updatedAt: '2026-11-28T00:00:00Z',
              },
            ],
            archivedSessionIds: [],
            phase: 'ready',
          }),
        useSessions: (sel) =>
          sel({
            ids: ['sess-1'],
            byId: {
              'sess-1': {
                id: 'sess-1',
                cwd: '',
                blank: false,
                running: false,
                updatedAt: 1,
              },
            },
            phase: 'ready',
          }),
        useSessionStatus: (sel) => sel(new Map([['sess-1', { running: true }]])),
      })
      assert.equal(busyRuntime.cwd, '/courses/geschichte-9b')
      assert.equal(busyRuntime.isTurnBusy, true)

      // Render ModePillBar in DE locale while busy -> renders Planen / Werkstatt / Lektorat with data-busy="true"
      const ModePillBar = registeredSlots[0].component
      const tree = ModePillBar({
        sessionId: 'sess-1',
        useWorkspaces: (sel) => sel({ items: [], archivedSessionIds: [], phase: 'ready' }),
        useSessions: (sel) => sel({ ids: ['sess-1'], byId: {}, phase: 'ready' }),
        useSessionStatus: (sel) => sel(new Map([['sess-1', { running: true }]])),
      })
      assert.ok(tree)
      assert.equal(tree.props['data-busy'], 'true')
      const text = collectText(tree)
      assert.match(text, /Planen/)
      assert.match(text, /Werkstatt/)
      assert.match(text, /Lektorat/)

      // Verify clickable 📝 Brief inline card when briefRev > 0 and briefOpen === true
      const statefulCells = [
        'de', // [0] locale
        'build', // [1] mode
        'auto', // [2] lockedBy
        2, // [3] briefRev
        {
          goal: 'Arbeitsblatt Weimarer Republik',
          audience: 'Klasse 9b',
          constraints: ['1 Seite A4'],
          decisions: ['Quellentext Art. 48'],
          pinnedRefs: ['pas-112233445566'],
          openQuestions: ['Mit Musterlösung?'],
        }, // [4] brief
        false, // [5] briefOpen
      ]
      let hookCursor = 0
      react.useState = (init) => {
        const idx = hookCursor++
        if (idx >= statefulCells.length) {
          statefulCells[idx] = typeof init === 'function' ? init() : init
        }
        return [
          statefulCells[idx],
          (next) => {
            statefulCells[idx] = typeof next === 'function' ? next(statefulCells[idx]) : next
          },
        ]
      }

      const findByTestId = (node, targetId) => {
        if (!node || typeof node !== 'object') return null
        if (Array.isArray(node)) {
          for (const child of node) {
            const hit = findByTestId(child, targetId)
            if (hit) return hit
          }
          return null
        }
        if (node.props?.['data-testid'] === targetId) return node
        return findByTestId(node.props?.children, targetId)
      }

      hookCursor = 0
      const closedTree = ModePillBar({
        sessionId: 'sess-brief',
        useWorkspaces: (sel) => sel({ items: [], archivedSessionIds: [], phase: 'ready' }),
        useSessions: (sel) => sel({ ids: ['sess-brief'], byId: {}, phase: 'ready' }),
        useSessionStatus: (sel) => sel(new Map()),
      })
      const toggleBtn = findByTestId(closedTree, 'regisseur-brief-toggle')
      assert.ok(toggleBtn, 'Expected clickable 📝 Brief toggle button when briefRev > 0')
      assert.equal(findByTestId(closedTree, 'regisseur-brief-card'), null)

      // Click toggle -> opens inline StudioBrief card showing all 6 structured fields
      toggleBtn.props.onClick()
      hookCursor = 0
      const openTree = ModePillBar({
        sessionId: 'sess-brief',
        useWorkspaces: (sel) => sel({ items: [], archivedSessionIds: [], phase: 'ready' }),
        useSessions: (sel) => sel({ ids: ['sess-brief'], byId: {}, phase: 'ready' }),
        useSessionStatus: (sel) => sel(new Map()),
      })
      const cardNode = findByTestId(openTree, 'regisseur-brief-card')
      assert.ok(cardNode, 'Expected inline regisseur-brief-card when briefOpen is true')
      const cardText = collectText(cardNode)
      assert.match(cardText, /Arbeitsblatt Weimarer Republik/)
      assert.match(cardText, /Klasse 9b/)
      assert.match(cardText, /1 Seite A4/)
      assert.match(cardText, /Quellentext Art\. 48/)
      assert.match(cardText, /pas-112233445566/)
      assert.match(cardText, /Mit Musterlösung\?/)

      // Clean teardown on plugin unload
      for (const dispose of effects.reverse()) dispose()
      assert.equal(registeredSlots.length, 0)
      assert.equal(appendedStyles.length, 0)
    }
  })
})
