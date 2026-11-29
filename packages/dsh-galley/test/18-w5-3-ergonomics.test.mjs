/**
 * Wave-5 slice W5-3 — HiDPI zoom, dependsOn task coverage, adapted provenance,
 * annotation edit/remove, and print typography polish (#E12b, #E2, #E5, #E3a, #E4).
 */
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  GalleyServiceRegistry,
  GalleyStore,
  galleyAnnotate,
  galleyExport,
  galleyOpen,
  formatProvenanceCitation,
  isVerbatimProvenance,
  unpackDocxEntries,
  validateProvenance,
  _resetGalleyWorkspaceForTests,
} from '../lib/galley-core.mjs'
import { blockTypst, compileSheet } from '../lib/typst-render.mjs'
import {
  PAPER_ZOOM_PRESETS,
  paperPageWidthStyle,
  paperZoomFromWheelDelta,
  paperZoomLabel,
  stepPaperZoom,
} from '../lib/galley-pane.mjs'

function fakeRender(sheet, packet) {
  return {
    sheetId: sheet.id,
    pdf: Buffer.from('%PDF-1.4 fake'),
    svgPages: [Buffer.from('<svg/>')],
    svg: '<svg viewBox="0 0 595 842"/>',
    pages: 1,
    perPage: [{ wPt: 595.28, hPt: 841.89 }],
    lastPageLineCount: 2,
    overflowLinesOnLastPage: 0,
    blockToPage: Object.fromEntries(sheet.blocks.map((b) => [b.id, 0])),
    diagnostics: [],
    compiledAtRev: packet.rev,
  }
}

const B = (id, type, extra = {}) => ({
  id,
  type,
  hash: '',
  dependsOn: [],
  slot: { mode: 'full' },
  origin: 'agent',
  updatedAt: '',
  ...extra,
})
const T = (v) => ({ t: 'text', v })

let workspaceDir
let store
let deps

before(() => {
  _resetGalleyWorkspaceForTests()
  workspaceDir = mkdtempSync(join(tmpdir(), 'galley-w5-3-'))
  store = new GalleyStore(join(workspaceDir, '.dsh', 'galley'))
  deps = { store, cwd: workspaceDir, render: fakeRender }
})

after(() => {
  _resetGalleyWorkspaceForTests()
  rmSync(workspaceDir, { recursive: true, force: true })
})

// ── #E12b HiDPI Paper Zoom ──────────────────────────────────────────────────

test('#E12b: paper zoom presets, step, wheel, Fit label, and page width style', () => {
  assert.deepEqual([...PAPER_ZOOM_PRESETS], [75, 100, 125, 150, 175, 200])
  assert.equal(stepPaperZoom('fit', 1), 100)
  assert.equal(stepPaperZoom('fit', -1), 75)
  assert.equal(stepPaperZoom(100, 1), 125)
  assert.equal(stepPaperZoom(200, 1), 200)
  assert.equal(stepPaperZoom(75, -1), 75)
  assert.equal(paperZoomFromWheelDelta(100, -120), 125)
  assert.equal(paperZoomFromWheelDelta(100, 120), 75)
  assert.equal(paperZoomLabel('fit', 'Fit'), 'Fit')
  assert.equal(paperZoomLabel(150), '150%')
  assert.deepEqual(paperPageWidthStyle('fit', 560), { width: '100%', maxWidth: '560px' })
  assert.deepEqual(paperPageWidthStyle(150, 560), { width: '840px', maxWidth: 'none' })

  const clientCode = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
  assert.match(clientCode, /galley-paper-zoom/)
  assert.match(clientCode, /ctrlKey|\.ctrlKey/)
  assert.match(clientCode, /metaKey|\.metaKey/)
  assert.doesNotMatch(clientCode, /require\(["']node:/)
  assert.doesNotMatch(clientCode, /from ["']node:/)
})

// ── #E2 dependsOn task coverage ─────────────────────────────────────────────

test('#E2: GALLEY_UNANSWERED_TASK cleared when table/prose/callout dependsOn covers the task', () => {
  const registry = new GalleyServiceRegistry()
  const cordis = registry.toCordisService()

  const packet = {
    id: 'p-e2',
    rev: 1,
    title: 'E2',
    locale: 'de',
    sheetOrder: ['s1', 's2'],
    sheets: {
      s1: {
        id: 's1',
        title: 'Aufgaben',
        geometry: { paper: 'a4', margin: { top: 2, right: 2, bottom: 2, left: 2 } },
        blocks: [
          B('b1', 'task', { body: [T('Nenne die Ursachen.')] }),
          B('b2', 'task', { body: [T('Erkläre den Verlauf.')] }),
        ],
      },
      s2: {
        id: 's2',
        title: 'Lösungen',
        geometry: { paper: 'a4', margin: { top: 2, right: 2, bottom: 2, left: 2 } },
        blocks: [
          // Solution table covers b1 — no dummy `(wie oben)` answer needed.
          B('b3', 'table', {
            headers: [[T('Nr')], [T('Lösung')]],
            rows: [[[T('1')], [T('Ursachen A/B')]]],
            dependsOn: [{ id: 'b1', sinceHash: 'x', at: '' }],
          }),
          B('b4', 'prose', {
            body: [T('Siehe Tabelle oben.')],
            dependsOn: [{ id: 'b2', sinceHash: 'y', at: '' }],
          }),
        ],
      },
    },
    assets: {},
    reviewMode: 'auto',
    createdAt: '',
    updatedAt: '',
  }

  const warnings = cordis.runPreflight(packet, {}, workspaceDir)
  assert.equal(
    warnings.some((w) => w.code === 'GALLEY_UNANSWERED_TASK'),
    false,
    'table + prose dependsOn must cover both tasks',
  )

  // Drop prose coverage → b2 unanswered
  packet.sheets.s2.blocks = [packet.sheets.s2.blocks[0]]
  const partial = cordis.runPreflight(packet, {}, workspaceDir)
  assert.ok(partial.some((w) => w.code === 'GALLEY_UNANSWERED_TASK' && w.blockId === 'b2'))
  assert.equal(partial.some((w) => w.code === 'GALLEY_UNANSWERED_TASK' && w.blockId === 'b1'), false)
})

// ── #E5 adapted provenance ──────────────────────────────────────────────────

test('#E5: provenance.mode adapted bypasses verbatim flag and formats Adapted from / Vereinfacht nach', () => {
  const adapted = validateProvenance({
    sourceId: 'fundus:p1',
    citation: 'Archiv Frankfurt',
    locator: 'Bl. 3',
    mode: 'adapted',
  })
  assert.equal(adapted.error, null)
  assert.equal(adapted.provenance.mode, 'adapted')
  assert.equal(isVerbatimProvenance(adapted.provenance), false)
  assert.equal(
    formatProvenanceCitation(adapted.provenance, 'en'),
    'Adapted from: Archiv Frankfurt, Bl. 3',
  )
  assert.equal(
    formatProvenanceCitation(adapted.provenance, 'de'),
    'Vereinfacht nach: Archiv Frankfurt, Bl. 3',
  )

  const verbatim = validateProvenance({ sourceId: 's1', citation: 'Q', mode: 'verbatim' })
  assert.equal(isVerbatimProvenance(verbatim.provenance), true)
  assert.equal(formatProvenanceCitation(verbatim.provenance, 'en'), '— Q')

  const typ = blockTypst(
    B('b1', 'source_text', {
      body: [T('Paraphrased summary.')],
      provenance: adapted.provenance,
    }),
    0,
    undefined,
    undefined,
    'de',
  )
  assert.match(typ, /Vereinfacht nach: Archiv Frankfurt, Bl\. 3/)
  assert.doesNotMatch(typ, /— Archiv/)
})

// ── #E3a annotation edit / remove ───────────────────────────────────────────

test('#E3a: galley_annotate edit updates body in-place; remove deletes cleanly', async () => {
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Annotate E3a',
    blocks: [{ type: 'prose', body: 'seed' }],
  })
  assert.equal(opened.ok, true)

  const add = await galleyAnnotate(deps, {
    packetId: opened.packetId,
    blockId: 'b1',
    action: 'add',
    author: 'agent',
    body: 'Sorry, wrong note',
  })
  assert.equal(add.ok, true)
  const annId = add.created.id
  const createdAtRev = add.created.createdAtRev

  const edited = await galleyAnnotate(deps, {
    packetId: opened.packetId,
    blockId: 'b1',
    action: 'edit',
    author: 'agent',
    annotationId: annId,
    body: 'Corrected margin note',
  })
  assert.equal(edited.ok, true)
  assert.equal(edited.annotations.length, 1)
  assert.equal(edited.annotations[0].id, annId)
  assert.equal(edited.annotations[0].createdAtRev, createdAtRev)
  assert.equal(edited.annotations[0].blockId, 'b1')
  assert.match(
    edited.annotations[0].body.map((n) => (n.t === 'text' ? n.v : '')).join(''),
    /Corrected margin note/,
  )
  assert.equal(edited.created, null, 'edit must not create a duplicate annotation')

  const removed = await galleyAnnotate(deps, {
    packetId: opened.packetId,
    blockId: 'b1',
    action: 'remove',
    annotationId: annId,
  })
  assert.equal(removed.ok, true)
  assert.equal(removed.annotations.length, 0)
})

// ── #E4 print typography ────────────────────────────────────────────────────

test('#E4: single callout title, Aufgabe N: colon, and handwriting row padding', () => {
  // Callout with explicit title suppresses tone eyebrow
  const titled = blockTypst(
    B('b1', 'callout', { tone: 'hint', title: 'Tipp', body: [T('Einheiten zuerst.')] }),
    0,
    undefined,
    undefined,
    'de',
  )
  assert.match(titled, /#strong\[#text\("Tipp"\)\]/)
  assert.doesNotMatch(titled, /#text\(size: 8pt, weight: "bold".*"Tipp"\)/)

  const untitled = blockTypst(
    B('b2', 'callout', { tone: 'hint', body: [T('Nur Ton.')] }),
    0,
    undefined,
    undefined,
    'de',
  )
  assert.match(untitled, /#text\(size: 8pt, weight: "bold".*"Tipp"\)/)

  // Task prefix with clean colon
  const task = blockTypst(B('b3', 'task', { body: [T('Nenne die Ursachen.')] }), 0, undefined, 1, 'de')
  assert.match(task, /#text\(weight: "bold", "Aufgabe 1:"\)/)

  const taskColonBody = blockTypst(
    B('b4', 'task', { body: [T(': schon mit Doppelpunkt')] }),
    0,
    undefined,
    2,
    'de',
  )
  assert.match(taskColonBody, /#text\(weight: "bold", "Aufgabe 2"\)/)
  assert.doesNotMatch(taskColonBody, /"Aufgabe 2:"/)

  // Handwriting rows: empty fill-in cells get taller inset
  const sheet = {
    id: 's1',
    title: 'HW',
    geometry: { paper: 'a4', margin: { top: 2, right: 2, bottom: 2, left: 2 } },
    blocks: [
      B('b5', 'table', {
        headers: [[T('Begriff')], [T('Notiz')]],
        rows: [
          [[T('Industrialisierung')], [{ t: 'text', v: '' }]],
          [[T('Absolutismus')], [T('fertig')]],
        ],
      }),
    ],
  }
  const cs = compileSheet(sheet, {}, 'de')
  assert.match(cs.typ, /table\.cell\(inset: \(x: 6pt, y: 9\.5pt\)\)/)
})

test('#E4 docx: handwriting trHeight ~480 twips + Task N: bold prefix', async () => {
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'E4 docx',
    locale: 'de',
    blocks: [
      { type: 'task', body: 'Nenne die Ursachen.' },
      {
        type: 'table',
        headers: ['Begriff', 'Notiz'],
        rows: [['Industrialisierung', ''], ['Absolutismus', 'fertig']],
      },
      { type: 'callout', tone: 'hint', title: 'Tipp', body: 'Nur einmal.' },
    ],
  })
  assert.equal(opened.ok, true)
  const docx = await galleyExport(deps, { packetId: opened.packetId, format: 'docx' })
  assert.equal(docx.ok, true)
  const entries = unpackDocxEntries(docx.bytes)
  const docXml = entries['word/document.xml'].toString('utf8')
  assert.match(docXml, /Aufgabe 1:/)
  assert.match(docXml, /w:trHeight w:val="480"/)
  assert.match(docXml, /Tipp/)
  // Tone eyebrow suppressed when title present — body still renders
  assert.match(docXml, /Nur einmal/)
})
