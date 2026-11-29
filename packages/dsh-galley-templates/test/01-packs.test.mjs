/**
 * dsh-galley-templates — M1 integration gate.
 *
 * Real `node --test` against the REAL `dsh-galley` artifacts (no mocks of the
 * host core):
 *
 *   - `GalleyServiceRegistry` + `galleyOpen` + `galleyExport` + `inlineText`
 *     from `dsh-galley/lib/galley-core.mjs`,
 *   - `NativeArm` (the N-API typst compiler, NOT fakeRender) from
 *     `dsh-galley/lib/index.js`,
 *   - `apply` from OUR built `lib/index.js`.
 *
 * Gates:
 *   §1  apply() mounts all six pack templates onto a fresh registry (plus the
 *       three dsh-galley builtins); the single ctx.effect disposer unmounts.
 *   §2  `arbeitsblatt` opens with 2 sheets, zero NativeArm diagnostics,
 *       proofs.s1.pages === 1, the answer block dependsOn b2, and the .typ
 *       export carries German print labels (`lang: "de"`, `Aufgabe 1`).
 *   §3  `verlaufsplan` + `literature-matrix` render landscape A4 (wPt > 800);
 *       verlaufsplan carries the exact 6 headers with the 6th (Notizen)
 *       column empty and no student name line in the header.
 *   §4  `peer-review-response` table: 3 columns, R1.1/R1.2/R2.1 in column 1.
 *   §5  PDF export: valid `%PDF-` magic bytes for ALL six templates.
 *   §6/§7  config.packs selection (`teaching-de` / `academic`) and invalid
 *       config never throws (all six + builtins mounted).
 *
 * Run after `node build.mjs`. Skips the render-dependent gates only when the
 * native typst binding is unavailable on this platform.
 */
import { test, before } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { apply } from '../lib/index.js'
import { NativeArm } from '../../dsh-galley/lib/index.js'
import {
  GalleyServiceRegistry,
  GalleyStore,
  galleyExport,
  galleyOpen,
  inlineText,
} from '../../dsh-galley/lib/galley-core.mjs'

const PACK_IDS = [
  'arbeitsblatt',
  'verlaufsplan',
  'quellensammlung',
  'seminar-handout',
  'peer-review-response',
  'literature-matrix',
]
const BUILTIN_IDS = ['worksheet', 'rfc', 'generic']

let arm
let nativeAvailable = true

before(async () => {
  try {
    arm = new NativeArm()
    await arm.init()
  } catch {
    nativeAvailable = false
    arm = null
  }
})

/**
 * A fresh, isolated world: temp store root + a brand-new
 * GalleyServiceRegistry + the spec mock ctx
 * (`provide` records services, `effect` records disposers, `galley` is the
 * registry under test) with `apply` already mounted.
 */
function mountWorld(config) {
  const root = mkdtempSync(join(tmpdir(), 'galley-tpl-'))
  const store = new GalleyStore(root)
  const registry = new GalleyServiceRegistry()
  const services = new Map()
  const effects = []
  const ctx = {
    galley: registry,
    provide: (n, v) => {
      services.set(n, v)
      return () => services.delete(n)
    },
    // Real Cordis semantics: `effect(setup)` runs `setup()` immediately on mount
    // and retains its return value as the teardown disposer!
    effect: (setup, label) => {
      const dispose = setup()
      effects.push({ dispose, label })
    },
  }
  apply(ctx, config)
  const deps = {
    store,
    registry,
    render: (sheet, packet, assetBytes) => arm.render(sheet, packet, assetBytes),
    now: () => 'now',
  }
  return { root, store, registry, ctx, effects, deps }
}

const cleanup = (w) => rmSync(w.root, { recursive: true, force: true })

function tableBlock(w, pid, sid = 's1') {
  const sheet = w.store.load(pid).sheets[sid]
  return sheet.blocks.find((b) => b.type === 'table')
}

const cellText = (cell) => inlineText(cell)

test('§1: apply() mounts all six pack templates onto a fresh GalleyServiceRegistry', () => {
  const w = mountWorld()
  try {
    const ids = w.registry.listTemplates().map((t) => t.id)
    for (const id of [...PACK_IDS, ...BUILTIN_IDS]) {
      assert.ok(ids.includes(id), `template '${id}' missing from listTemplates()`)
    }
    // Exactly 9 unique ids: 3 dsh-galley builtins + 6 pack templates.
    assert.equal(new Set(ids).size, 9, JSON.stringify(ids))
    // Pack blueprints register as plugin-source (dsh-galley default).
    for (const id of PACK_IDS) {
      assert.equal(w.registry.getTemplate(id).source, 'plugin', `${id} must be plugin-source`)
    }
    // One effect disposer, labeled; templates remain mounted after setup() ran,
    // and calling the returned disposer unmounts the six pack templates.
    assert.equal(w.effects.length, 1)
    assert.equal(w.effects[0].label, 'galley-templates: packs')
    assert.equal(typeof w.effects[0].dispose, 'function')
    w.effects[0].dispose()
    const after = w.registry.listTemplates().map((t) => t.id)
    assert.deepEqual(after.sort(), [...BUILTIN_IDS].sort(), 'effect disposer must unmount exactly the pack templates')
  } finally {
    cleanup(w)
  }
})

test(
  '§2: arbeitsblatt opens with 2 sheets, zero diagnostics, 1 page, German print labels',
  { skip: !nativeAvailable && 'native arm unavailable' },
  async () => {
    const w = mountWorld()
    try {
      const open = await galleyOpen(w.deps, { template: 'arbeitsblatt' })
      assert.equal(open.ok, true, JSON.stringify(open))
      assert.equal(open.sheetOrder.length, 2, 'arbeitsblatt must seed 2 sheets (Arbeitsblatt + Erwartungshorizont)')
      const proof = open.proofs.s1
      assert.ok(proof, 's1 must carry a real proof receipt')
      assert.equal(proof.pages, 1, 's1 (targetPages: 1) must render exactly one page')
      assert.equal(open.blocks.s1.length, 2)
      assert.equal(open.blocks.s2.length, 2)

      const pid = open.packetId
      const packet = w.store.load(pid)
      // Zero NativeArm diagnostics (a returned SheetRender also proves hasError() was false).
      for (const sid of open.sheetOrder) {
        const sr = await arm.render(packet.sheets[sid], packet)
        assert.equal(sr.diagnostics.length, 0, JSON.stringify(sr.diagnostics))
        assert.ok(sr.pdf.length > 0, `${sid} rendered no pdf bytes`)
      }
      // The Erwartungshorizont answer links back to the task (dependsOn b2).
      const answer = packet.sheets.s2.blocks.find((b) => b.type === 'answer')
      assert.ok(answer, 's2 must carry the answer block')
      assert.deepEqual(answer.dependsOn.map((d) => d.id), ['b2'])

      // German print labels in the .typ export: lang: "de" + Aufgabe 1.
      const typ = await galleyExport(w.deps, { packetId: pid, format: 'typ', sheetId: 's1' })
      assert.equal(typ.ok, true, JSON.stringify(typ))
      assert.ok(typ.text.includes('lang: "de"'), `typ preamble must set lang: "de": ${typ.text.slice(0, 160)}`)
      assert.ok(typ.text.includes('Aufgabe 1'), 'German task prefix "Aufgabe 1" expected in .typ export')
    } finally {
      cleanup(w)
    }
  },
)

test(
  '§3: verlaufsplan + literature-matrix are landscape A4 (wPt > 800) with exact table data',
  { skip: !nativeAvailable && 'native arm unavailable' },
  async () => {
    const w = mountWorld()
    try {
      const vp = await galleyOpen(w.deps, { template: 'verlaufsplan' })
      assert.equal(vp.ok, true, JSON.stringify(vp))
      assert.ok(
        vp.proofs.s1.perPage[0].wPt > 800,
        `verlaufsplan must be landscape A4 (wPt=${vp.proofs.s1.perPage[0].wPt})`,
      )
      const t = tableBlock(w, vp.packetId)
      assert.ok(t, 'verlaufsplan must contain the phase table')
      assert.deepEqual(t.headers.map(cellText), [
        'Zeit',
        'Phase',
        'Ablauf (Lehrer / Schüler)',
        'Material',
        'Ziel',
        'Notizen',
      ])
      assert.equal(t.rows.length, 4)
      for (const row of t.rows) {
        assert.equal(row.length, 6)
        assert.equal(cellText(row[5]), '', 'Notizen (6th) column must stay empty for handwritten notes')
      }
      assert.deepEqual(t.rows.map((r) => cellText(r[0])), ['0–5 min', '5–25 min', '25–40 min', '40–45 min'])
      // Teacher-only sheet: the header must NOT carry the student name line.
      const header = w.store.load(vp.packetId).sheets.s1.blocks.find((b) => b.type === 'header')
      assert.ok(header, 'verlaufsplan must contain the header block')
      assert.equal(header.fields.name, undefined, 'verlaufsplan header must omit the student name line')

      const lm = await galleyOpen(w.deps, { template: 'literature-matrix' })
      assert.equal(lm.ok, true, JSON.stringify(lm))
      assert.ok(
        lm.proofs.s1.perPage[0].wPt > 800,
        `literature-matrix must be landscape A4 (wPt=${lm.proofs.s1.perPage[0].wPt})`,
      )
      const t2 = tableBlock(w, lm.packetId)
      assert.ok(t2, 'literature-matrix must contain the synthesis table')
      assert.deepEqual(t2.headers.map(cellText), [
        'Study / Year',
        'Research Question',
        'Methodology / Sample',
        'Key Findings',
        'Limitations / Notes',
      ])
    } finally {
      cleanup(w)
    }
  },
)

test(
  '§4: peer-review-response table has 3 columns with R1.1/R1.2/R2.1 in the first column',
  { skip: !nativeAvailable && 'native arm unavailable' },
  async () => {
    const w = mountWorld()
    try {
      const open = await galleyOpen(w.deps, { template: 'peer-review-response' })
      assert.equal(open.ok, true, JSON.stringify(open))
      const t = tableBlock(w, open.packetId)
      assert.ok(t, 'peer-review-response must contain the comment table')
      assert.deepEqual(t.headers.map(cellText), ['Comment', 'Reviewer Point', 'Author Response & Changes'])
      assert.equal(t.rows.length, 3)
      for (const row of t.rows) assert.equal(row.length, 3)
      assert.deepEqual(t.rows.map((r) => cellText(r[0])), ['R1.1', 'R1.2', 'R2.1'])
    } finally {
      cleanup(w)
    }
  },
)

test(
  '§5: PDF export: valid %PDF- magic bytes for all six templates',
  { skip: !nativeAvailable && 'native arm unavailable' },
  async () => {
    const w = mountWorld()
    try {
      for (const id of PACK_IDS) {
        const open = await galleyOpen(w.deps, { template: id })
        assert.equal(open.ok, true, JSON.stringify(open))
        const exp = await galleyExport(w.deps, { packetId: open.packetId, format: 'pdf' })
        assert.equal(exp.ok, true, `${id}: ${JSON.stringify(exp)}`)
        assert.ok(exp.bytes && exp.bytes.length > 0, `${id}: pdf export produced no bytes`)
        assert.equal(
          Buffer.from(exp.bytes.slice(0, 5)).toString('latin1'),
          '%PDF-',
          `${id}: invalid PDF magic bytes`,
        )
        if (id === 'quellensammlung' || id === 'seminar-handout') {
          const typExp = await galleyExport(w.deps, { packetId: open.packetId, format: 'typ' })
          assert.equal(typExp.ok, true)
          assert.match(typExp.text, /#strong\[/, `${id}: mini-markup **bold** in callout starter block must compile to #strong`)
          assert.equal(typExp.text.includes('**'), false, `${id}: raw ** must not leak into .typ`)
        }
      }
    } finally {
      cleanup(w)
    }
  },
)

test('§6: config.packs=["teaching-de"] mounts exactly the 3 German templates (+ builtins)', () => {
  const w = mountWorld({ packs: ['teaching-de'] })
  try {
    const ids = w.registry.listTemplates().map((t) => t.id)
    assert.deepEqual(
      [...ids].sort(),
      ['arbeitsblatt', 'quellensammlung', 'verlaufsplan', 'worksheet', 'rfc', 'generic'].sort(),
      JSON.stringify(ids),
    )
  } finally {
    cleanup(w)
  }
})

test('§7: config.packs=["academic"] mounts exactly the 3 English templates (+ builtins)', () => {
  const w = mountWorld({ packs: ['academic'] })
  try {
    const ids = w.registry.listTemplates().map((t) => t.id)
    assert.deepEqual(
      [...ids].sort(),
      ['seminar-handout', 'peer-review-response', 'literature-matrix', 'worksheet', 'rfc', 'generic'].sort(),
      JSON.stringify(ids),
    )
  } finally {
    cleanup(w)
  }
})

test('§8: invalid config (packs: "nonsense") never throws; all six + builtins mounted', () => {
  const root = mkdtempSync(join(tmpdir(), 'galley-tpl-'))
  const store = new GalleyStore(root)
  const registry = new GalleyServiceRegistry()
  const effects = []
  const ctx = {
    galley: registry,
    provide: () => () => {},
    effect: (setup, label) => {
      const dispose = setup()
      effects.push({ dispose, label })
    },
  }
  try {
    assert.doesNotThrow(() => apply(ctx, { packs: 'nonsense' }))
    const ids = registry.listTemplates().map((t) => t.id)
    for (const id of [...PACK_IDS, ...BUILTIN_IDS]) {
      assert.ok(ids.includes(id), `template '${id}' missing after invalid config`)
    }
    assert.equal(new Set(ids).size, 9)
  } finally {
    rmSync(root, { recursive: true, force: true })
    void store
  }
})
