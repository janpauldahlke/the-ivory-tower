import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  DEFAULT_STUDIO_LEAVES,
  BOTANICAL_LEAF_PATH,
  BOTANICAL_VEIN_PATH,
  MINI_SPRIG_LEAF_PATH,
  MINI_SPRIG_VEIN_PATH,
  EN_MESSAGES,
  DE_MESSAGES,
  buildBotanicalTreeLayout,
  buildLeafSnapshot,
  buildMiniSprigLayout,
  computeLeafBranchLayout,
  deriveLeafStatus,
  mergeStudioLeaves,
  parseObserverError,
  resolveLeafLabel,
  summarizeLeaves,
  translate,
} from '../lib/core.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

describe('Track B.5 — Studio Leaves declarative topology & view-model', () => {
  it('defines the 3 Core Spine + 5 Optional Leaves topology with declarative controls and tabKinds', () => {
    assert.equal(DEFAULT_STUDIO_LEAVES.length, 8)

    const spine = DEFAULT_STUDIO_LEAVES.filter((d) => d.group === 'spine')
    const leaves = DEFAULT_STUDIO_LEAVES.filter((d) => d.group === 'leaf')
    assert.deepEqual(
      spine.map((d) => d.id),
      ['dsh-ivory-shell', 'dsh-regisseur', 'dsh-galley'],
    )
    assert.deepEqual(
      leaves.map((d) => d.id),
      ['dsh-fundus', 'dsh-plates', 'dsh-morgue', 'dsh-echo', 'dsh-cache-pilot'],
    )

    const byId = new Map(DEFAULT_STUDIO_LEAVES.map((d) => [d.id, d]))
    assert.equal(byId.get('dsh-ivory-shell')?.healthEndpoint, '/api/ivory-shell/status')
    assert.equal(byId.get('dsh-regisseur')?.healthEndpoint, '/api/regisseur/health')
    assert.equal(byId.get('dsh-galley')?.healthEndpoint, '/api/galley/health')
    assert.equal(byId.get('dsh-galley')?.tabKind, 'galley')
    assert.equal(byId.get('dsh-fundus')?.tabKind, 'fundus')
    assert.equal(byId.get('dsh-plates')?.tabKind, 'plates')
    const morgueCtrl = byId.get('dsh-morgue')?.control
    assert.ok(morgueCtrl)
    assert.equal(morgueCtrl.kind, 'select')
    assert.equal(morgueCtrl.endpoint, '/api/morgue/mode')
    assert.equal(morgueCtrl.field, 'enabled')
    assert.equal(morgueCtrl.valueKey, 'enabled')
    assert.deepEqual(
      morgueCtrl.options.map((o) => o.value),
      [false, true],
    )

    const echoCtrl = byId.get('dsh-echo')?.control
    assert.ok(echoCtrl)
    assert.equal(echoCtrl.kind, 'select')
    assert.equal(echoCtrl.endpoint, '/api/echo/mode')
    assert.equal(echoCtrl.field, 'mode')
    assert.equal(echoCtrl.valueKey, 'mode')
    assert.deepEqual(
      echoCtrl.options.map((o) => o.value),
      ['off', 'course-only', 'full'],
    )

    const cacheCtrl = byId.get('dsh-cache-pilot')?.control
    assert.ok(cacheCtrl)
    assert.equal(cacheCtrl.kind, 'select')
    assert.equal(cacheCtrl.endpoint, '/api/cache-pilot/settings')
    assert.equal(cacheCtrl.field, 'uiMode')
    assert.equal(cacheCtrl.valueKey, 'uiMode')
    assert.deepEqual(
      cacheCtrl.options.map((o) => o.value),
      ['off', 'headless', 'pill', 'full'],
    )
  })

  it('derives healthy, degraded, fault, paused, and silent statuses deterministically', () => {
    const echoDesc = DEFAULT_STUDIO_LEAVES.find((d) => d.id === 'dsh-echo')
    const cacheDesc = DEFAULT_STUDIO_LEAVES.find((d) => d.id === 'dsh-cache-pilot')
    const galleyDesc = DEFAULT_STUDIO_LEAVES.find((d) => d.id === 'dsh-galley')

    // healthy (leaves with visible UI)
    assert.equal(deriveLeafStatus({ ok: true, observerErrors: 0 }, galleyDesc), 'healthy')
    assert.equal(deriveLeafStatus({ ok: true }, galleyDesc), 'healthy')
    assert.equal(
      deriveLeafStatus({ ok: true, uiMode: 'pill', observerErrors: 0 }, cacheDesc),
      'healthy',
    )
    // echo runs in background (ghost leaf) when active
    assert.equal(deriveLeafStatus({ ok: true, mode: 'full', observerErrors: 0 }, echoDesc), 'silent')

    // degraded
    assert.equal(
      deriveLeafStatus(
        {
          ok: true,
          observerErrors: 2,
          lastObserverError: { site: 'tools/result', message: 'disk full' },
        },
        galleyDesc,
      ),
      'degraded',
    )
    // degraded takes precedence over paused/silent so observer errors are never hidden
    assert.equal(
      deriveLeafStatus({ ok: true, mode: 'off', observerErrors: 1 }, echoDesc),
      'degraded',
    )
    assert.equal(
      deriveLeafStatus({ ok: true, uiMode: 'headless', observerErrors: 1 }, cacheDesc),
      'degraded',
    )

    // fault
    assert.equal(deriveLeafStatus({ ok: false }, galleyDesc), 'fault')
    assert.equal(deriveLeafStatus(null, galleyDesc), 'fault')
    assert.equal(deriveLeafStatus(undefined, galleyDesc), 'fault')
    assert.equal(deriveLeafStatus('error', galleyDesc), 'fault')

    // paused (echo mode === 'off' or generic toggle enabled === false)
    assert.equal(deriveLeafStatus({ ok: true, mode: 'off', observerErrors: 0 }, echoDesc), 'paused')
    assert.equal(
      deriveLeafStatus(
        { ok: true, enabled: false, observerErrors: 0 },
        {
          id: 'dsh-future',
          group: 'leaf',
          labelKey: 'Future',
          healthEndpoint: '/api/future/health',
          control: {
            kind: 'toggle',
            endpoint: '/api/future/toggle',
            field: 'enabled',
            valueKey: 'enabled',
            options: [
              { value: false, labelKey: 'leafControlOff' },
              { value: true, labelKey: 'leafControlFull' },
            ],
          },
        },
      ),
      'paused',
    )

    // silent (cache-pilot uiMode === 'headless' or backgroundOnly ghost leaf like Morgue when enabled)
    const morgueDesc = DEFAULT_STUDIO_LEAVES.find((d) => d.id === 'dsh-morgue')
    assert.equal(
      deriveLeafStatus({ ok: true, uiMode: 'headless', observerErrors: 0 }, cacheDesc),
      'silent',
    )
    assert.equal(
      deriveLeafStatus({ ok: true, uiMode: 'off', enabled: false, observerErrors: 0 }, cacheDesc),
      'paused',
    )
    assert.equal(
      deriveLeafStatus({ ok: true, enabled: true, observerErrors: 0 }, morgueDesc),
      'silent',
    )
    assert.equal(
      deriveLeafStatus({ ok: true, enabled: false, observerErrors: 0 }, morgueDesc),
      'paused',
    )
  })

  it('builds complete snapshots with version, observerErrors, lastObserverError, and fault errors', () => {
    const echoDesc = DEFAULT_STUDIO_LEAVES.find((d) => d.id === 'dsh-echo')
    const morgueDesc = DEFAULT_STUDIO_LEAVES.find((d) => d.id === 'dsh-morgue')

    const degradedSnap = buildLeafSnapshot(morgueDesc, {
      ok: true,
      httpStatus: 200,
      payload: {
        ok: true,
        version: '0.1.0',
        observerErrors: 3,
        lastObserverError: {
          site: 'tools/execute',
          message: 'SQLITE_BUSY',
          at: '2026-12-12T02:00:00.000Z',
        },
      },
    })
    assert.equal(degradedSnap.status, 'degraded')
    assert.equal(degradedSnap.version, '0.1.0')
    assert.equal(degradedSnap.observerErrors, 3)
    assert.deepEqual(degradedSnap.lastObserverError, {
      site: 'tools/execute',
      message: 'SQLITE_BUSY',
      at: '2026-12-12T02:00:00.000Z',
    })
    assert.equal(degradedSnap.errorMessage, null)

    const pausedSnap = buildLeafSnapshot(echoDesc, {
      ok: true,
      httpStatus: 200,
      payload: { ok: true, version: '0.1.0', mode: 'off', observerErrors: 0 },
    })
    assert.equal(pausedSnap.status, 'paused')
    assert.equal(pausedSnap.controlValue, 'off')

    const faultSnap = buildLeafSnapshot(echoDesc, {
      ok: false,
      httpStatus: 503,
      payload: null,
      errorMessage: 'HTTP 503',
    })
    assert.equal(faultSnap.status, 'fault')
    assert.equal(faultSnap.ok, false)
    assert.equal(faultSnap.errorMessage, 'HTTP 503')

    assert.deepEqual(parseObserverError('raw error'), { site: '', message: 'raw error' })
    assert.equal(parseObserverError({}), null)

    const summary = summarizeLeaves([degradedSnap, pausedSnap, faultSnap])
    assert.equal(summary.total, 3)
    assert.equal(summary.degraded, 1)
    assert.equal(summary.paused, 1)
    assert.equal(summary.fault, 1)
    assert.equal(summary.overall, 'fault')
  })

  it('computes deterministic SVG branch layout for default and extended descriptors', () => {
    const layout = computeLeafBranchLayout(DEFAULT_STUDIO_LEAVES)
    assert.equal(layout.width, 480)
    assert.ok(layout.height >= 240)
    assert.equal(layout.spineNodes.length, 3)
    assert.equal(layout.leafNodes.length, 5)
    for (const node of layout.leafNodes) {
      assert.match(node.connectorPath ?? '', /^M \d+ \d+ C /)
    }

    // Adding an extra future leaf grows height cleanly without collisions
    const extended = computeLeafBranchLayout([
      ...DEFAULT_STUDIO_LEAVES,
      {
        id: 'dsh-extra',
        group: 'leaf',
        labelKey: 'Extra',
        healthEndpoint: '/api/extra/health',
      },
    ])
    assert.equal(extended.leafNodes.length, 6)
    assert.ok(extended.height > layout.height)
  })

  it('builds deterministic 130x390 (exact 3H:1W) minimal stylistic Ivory Tower & dynamic twigs for N=4, N=8, and N=12', () => {
    const tree8 = buildBotanicalTreeLayout(DEFAULT_STUDIO_LEAVES)
    const tree8Again = buildBotanicalTreeLayout(DEFAULT_STUDIO_LEAVES)
    assert.deepEqual(tree8, tree8Again, 'botanical geometry must be 100% deterministic')

    assert.equal(tree8.width, 130)
    assert.equal(tree8.height, 390)
    assert.equal(tree8.height / tree8.width, 3, 'exact 3H:1W slender minimal tower proportions')
    assert.equal(tree8.towerCenterX, 65)
    assert.equal(tree8.towerBaseY, 360)
    assert.match(tree8.trunkPath, /^M 58 360 C /)
    assert.match(tree8.rootTrunkPath, /^M 58 360 C /)
    assert.match(tree8.upperTrunkPath, /^M /)
    assert.equal(tree8.rootPaths.length, 2)
    assert.equal(tree8.ambientLeaves.length, 2)

    assert.equal(tree8.spineNodes.length, 3)
    assert.equal(tree8.leafNodes.length, 5)

    // Spine rings ascend up the slender Ivory Tower shaft
    assert.ok(tree8.spineNodes[0].cy > tree8.spineNodes[1].cy)
    assert.ok(tree8.spineNodes[1].cy > tree8.spineNodes[2].cy)

    // Optional leaves alternate left/right with 1 slender twig + 2 calm watercolor leaflets each
    assert.deepEqual(
      tree8.leafNodes.map((n) => n.side),
      ['left', 'right', 'left', 'right', 'left'],
    )
    for (const leaf of tree8.leafNodes) {
      assert.match(leaf.twigPath, /^M [\d.]+ [\d.]+ Q /)
      assert.equal(leaf.subTwigPaths.length, 1)
      assert.equal(leaf.leaflets.length, 2)
      assert.equal(leaf.leafPath, BOTANICAL_LEAF_PATH)
      assert.equal(leaf.veinPath, BOTANICAL_VEIN_PATH)
      assert.ok(leaf.labelX >= 4 && leaf.labelX <= tree8.width - 4)
      assert.ok(leaf.cy >= 24 && leaf.cy <= tree8.height - 24)
    }

    // Dynamic removal: N = 4 (3 spine + 1 leaf) works cleanly without NaN or clipping
    const tree4 = buildBotanicalTreeLayout(DEFAULT_STUDIO_LEAVES.slice(0, 4))
    assert.equal(tree4.leafNodes.length, 1)
    assert.equal(tree4.leafNodes[0].leaflets.length, 2)

    // Dynamic addition: N = 12 (3 spine + 9 optional leaves) grows smoothly upward
    const extraDescriptors = [
      ...DEFAULT_STUDIO_LEAVES,
      { id: 'dsh-leaf-6', group: 'leaf', labelKey: 'Leaf 6', healthEndpoint: '/api/l6/health' },
      { id: 'dsh-leaf-7', group: 'leaf', labelKey: 'Leaf 7', healthEndpoint: '/api/l7/health' },
      { id: 'dsh-leaf-8', group: 'leaf', labelKey: 'Leaf 8', healthEndpoint: '/api/l8/health' },
      { id: 'dsh-leaf-9', group: 'leaf', labelKey: 'Leaf 9', healthEndpoint: '/api/l9/health' },
    ]
    const tree12 = buildBotanicalTreeLayout(extraDescriptors)
    assert.equal(tree12.width, 130)
    assert.ok(tree12.height > tree8.height, 'crown height should grow for N=12')
    assert.equal(tree12.spineNodes.length, 3)
    assert.equal(tree12.leafNodes.length, 9)
    for (let i = 1; i < tree12.leafNodes.length; i += 1) {
      assert.ok(
        tree12.leafNodes[i].originY < tree12.leafNodes[i - 1].originY,
        'each higher leaf sprouts further up the spiraling vine',
      )
    }
  })

  it('builds deterministic miniature horizontal botanical sprig geometry for sidebar footer', () => {
    const sprig = buildMiniSprigLayout(DEFAULT_STUDIO_LEAVES)
    assert.equal(sprig.width, 120)
    assert.equal(sprig.height, 26)
    assert.match(sprig.stemPath, /^M 6 15 C /)
    assert.equal(sprig.leaves.length, 8)
    for (let i = 0; i < sprig.leaves.length; i += 1) {
      const leaf = sprig.leaves[i]
      assert.equal(leaf.leafPath, MINI_SPRIG_LEAF_PATH)
      assert.equal(leaf.veinPath, MINI_SPRIG_VEIN_PATH)
      assert.equal(leaf.angleDeg < 0, i % 2 === 0, 'mini leaves alternate above/below stem')
      assert.ok(leaf.cx > 6 && leaf.cx < 114)
    }
  })

  it('guarantees EN/DE i18n parity for every descriptor labelKey and control option', () => {
    for (const desc of DEFAULT_STUDIO_LEAVES) {
      assert.ok(desc.labelKey in EN_MESSAGES, `Missing EN key: ${desc.labelKey}`)
      assert.ok(desc.labelKey in DE_MESSAGES, `Missing DE key: ${desc.labelKey}`)
      assert.ok(translate('en', desc.labelKey).length > 0)
      assert.ok(translate('de', desc.labelKey).length > 0)
      if (desc.control) {
        for (const opt of desc.control.options) {
          assert.ok(opt.labelKey in EN_MESSAGES, `Missing EN control key: ${opt.labelKey}`)
          assert.ok(opt.labelKey in DE_MESSAGES, `Missing DE control key: ${opt.labelKey}`)
        }
      }
    }
    assert.equal(translate('en', 'leavesButtonLabel'), 'Leaves')
    assert.equal(translate('de', 'leavesButtonLabel'), 'Module')
  })

  it('surfaces payload.summary generically with declarative summaryFields fallback and null default', () => {
    const baseDesc = {
      id: 'dsh-sample',
      group: 'leaf',
      labelKey: 'Sample',
      healthEndpoint: '/api/sample/health',
      summaryFields: ['stats.sources', 'entries', 'activeSessions'],
    }

    // 1. Direct payload.summary takes precedence
    const direct = buildLeafSnapshot(baseDesc, {
      ok: true,
      httpStatus: 200,
      payload: {
        ok: true,
        summary: '  12 sources indexed · 0 stale  ',
        entries: 99,
      },
    })
    assert.equal(direct.summary, '12 sources indexed · 0 stale')

    // 2. Fallback formats declarative summaryFields when payload.summary is absent/blank
    const fallback = buildLeafSnapshot(baseDesc, {
      ok: true,
      httpStatus: 200,
      payload: {
        ok: true,
        summary: '   ',
        stats: { sources: 4 },
        entries: 18,
      },
    })
    assert.equal(fallback.summary, 'sources: 4 · entries: 18')

    // 3. Returns null when neither summary nor matching summaryFields are present
    const empty = buildLeafSnapshot(DEFAULT_STUDIO_LEAVES[0], {
      ok: true,
      httpStatus: 200,
      payload: { ok: true, version: '0.2.2' },
    })
    assert.equal(empty.summary, null)
  })

  it('keeps StudioLeavesModal.tsx 100% data-driven with zero per-module special cases', () => {
    const src = fs.readFileSync(
      path.join(ROOT, 'src', 'client', 'StudioLeavesModal.tsx'),
      'utf8',
    )
    assert.doesNotMatch(src, /dsh-echo/)
    assert.doesNotMatch(src, /dsh-cache-pilot/)
    assert.doesNotMatch(src, /\/api\/echo\//)
    assert.doesNotMatch(src, /\/api\/cache-pilot\//)
  })

  it('merges dynamic leaves with DEFAULT_STUDIO_LEAVES (deduped by id, dynamic overrides built-in in-place)', () => {
    assert.equal(mergeStudioLeaves().length, DEFAULT_STUDIO_LEAVES.length)

    const customLeaf = {
      id: 'dsh-almanac',
      group: 'leaf',
      label: { en: 'Almanac', de: 'Almanach' },
      healthEndpoint: '/api/almanac/health',
      tabKind: 'almanac',
      control: null,
    }
    const echoOverride = {
      id: 'dsh-echo',
      group: 'leaf',
      label: { en: 'Echo (Custom)', de: 'Echo (Angepasst)' },
      healthEndpoint: '/api/echo/v2/health',
      tabKind: null,
      control: null,
    }

    const merged = mergeStudioLeaves([echoOverride, customLeaf])
    assert.equal(merged.length, DEFAULT_STUDIO_LEAVES.length + 1)
    // Dynamic override keeps the built-in slot index
    const builtinEchoIdx = DEFAULT_STUDIO_LEAVES.findIndex((d) => d.id === 'dsh-echo')
    assert.equal(merged[builtinEchoIdx].id, 'dsh-echo')
    assert.equal(merged[builtinEchoIdx].healthEndpoint, '/api/echo/v2/health')
    assert.deepEqual(merged[builtinEchoIdx].label, { en: 'Echo (Custom)', de: 'Echo (Angepasst)' })
    // New dynamic leaf appends at the end
    assert.equal(merged[merged.length - 1].id, 'dsh-almanac')
  })

  it('resolves leaf labels in order: label[locale] -> label.en -> translated labelKey -> id', () => {
    const lookup = (locale) => (key) =>
      Object.prototype.hasOwnProperty.call(EN_MESSAGES, key) ? translate(locale, key) : undefined

    // 1. Localized label[locale] wins over labelKey
    const bilingual = {
      id: 'dsh-custom',
      label: { en: 'Custom Organ', de: 'Eigenes Modul' },
      labelKey: 'leafEcho',
    }
    assert.equal(resolveLeafLabel('de', bilingual, lookup('de')), 'Eigenes Modul')
    assert.equal(resolveLeafLabel('en', bilingual, lookup('en')), 'Custom Organ')

    // 2. Falls back to label.en when de is omitted
    const englishOnly = {
      id: 'dsh-en-only',
      label: { en: 'English Label' },
    }
    assert.equal(resolveLeafLabel('de', englishOnly, lookup('de')), 'English Label')

    // 3. Built-in labelKey translates via i18n dictionary
    const builtin = { id: 'dsh-galley', labelKey: 'leafGalley' }
    assert.equal(resolveLeafLabel('en', builtin, lookup('en')), translate('en', 'leafGalley'))
    assert.equal(resolveLeafLabel('de', builtin, lookup('de')), translate('de', 'leafGalley'))

    // 4. Falls back to explicit fallback or id when neither label nor labelKey is present
    assert.equal(resolveLeafLabel('en', { id: 'dsh-bare' }, lookup('en')), 'dsh-bare')
    assert.equal(resolveLeafLabel('en', {}, lookup('en'), 'true'), 'true')
  })

  it('rejects non-local / non-/api/ healthEndpoint and control.endpoint in mergeStudioLeaves', () => {
    const merged = mergeStudioLeaves([
      {
        id: 'evil-https',
        group: 'leaf',
        healthEndpoint: 'https://evil.example/health',
      },
      {
        id: 'evil-proto-rel',
        group: 'leaf',
        healthEndpoint: '//evil.example/api/health',
      },
      {
        id: 'evil-control',
        group: 'leaf',
        healthEndpoint: '/api/good/health',
        control: {
          kind: 'toggle',
          endpoint: 'https://evil.example/ctrl',
          field: 'enabled',
          valueKey: 'enabled',
          options: [],
        },
      },
      {
        id: 'good-leaf',
        group: 'leaf',
        healthEndpoint: '/api/good/health',
      },
    ])
    const ids = merged.map((d) => d.id)
    assert.equal(ids.includes('evil-https'), false)
    assert.equal(ids.includes('evil-proto-rel'), false)
    assert.equal(ids.includes('evil-control'), false)
    assert.equal(ids.includes('good-leaf'), true)
  })
})
