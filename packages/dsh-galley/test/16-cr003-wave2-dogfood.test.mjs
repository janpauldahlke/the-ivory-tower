/**
 * CR-003 — Wave-2 Dogfood Polish (`dsh-galley@0.2.6`):
 *   1. Tool `output` schemas (`{ type: 'object' }`) + `compileError` on `galley_edit_block` +
 *      `GALLEY_TYPST_COMPILE_ERROR` (`severity: 'error'`) in `runPreflight` / `galleyStatus`.
 *   2. `normalizeMathForTypst`: `\eta`, `\cdot`, `\frac{a}{b}`, `P_{ein}`, `\xrightarrow{\text{Licht}}`,
 *      `\sqrt{x}`, Greek letters, native Typst math untouched — verified through real `NativeArm`.
 *   3. `source_text` with `\n\n` paragraph breaks and boolean `lineNumbers: true` compiles cleanly in `NativeArm`.
 *   4. Closed `eris`-style `galley_edit_block` schemas + `op: "patch"` rejecting empty/unknown keys +
 *      `sub.block` fallback + `batch ops[i]` prefix + missing `op` hint + `figure` alias + `bodyText`.
 *   5. `callout.title` + friendly tone aliases (`tip` -> `hint`, `merksatz` -> `info`, `danger` -> `warning`)
 *      rendered in Typst, PDF, `.docx`, and Markdown.
 *   6. `ctx.galley.stageMedia` (with zero-new-dep `WebP -> PNG` via `@resvg/resvg-js`, `insertBlock: true`,
 *      idempotent SHA-256 asset reuse), real `galley_open.assets` disk/Fundus blob read, and `'galley'` housekeeper.
 *   7. `locale: 'de'` starter titles (`'Arbeitsblatt'` / `'Musterlösung'`) on built-in `'worksheet'`.
 */
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import vm from 'node:vm'
import {
  Err,
  GalleyServiceRegistry,
  galleyEditBlock,
  galleyExport,
  galleyOpen,
  galleyReadBlock,
  galleyStatus,
  getStoreForCwd,
  normalizeMathForTypst,
  probeWebpDimensions,
  setSessionActivePacket,
  unpackDocxEntries,
  _resetGalleyWorkspaceForTests,
} from '../lib/galley-core.mjs'
import { blockToDraftBuffer, draftBufferToPatch } from '../lib/galley-pane.mjs'
import { compileSheet } from '../lib/typst-render.mjs'
import {
  NativeArm,
  VERSION,
  apply as applyGalleyHost,
  registerGalleyTools,
} from '../lib/index.js'

// Valid 1x1 lossless WebP (VP8L) fixture (30 bytes)
const TINY_WEBP_B64 = 'UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA=='
const TINY_WEBP_BUF = Buffer.from(TINY_WEBP_B64, 'base64')

let tmpRoot
let nativeArm

before(async () => {
  _resetGalleyWorkspaceForTests()
  tmpRoot = mkdtempSync(join(tmpdir(), 'galley-cr003-'))
  nativeArm = new NativeArm()
  await nativeArm.init()
})

after(() => {
  _resetGalleyWorkspaceForTests()
  rmSync(tmpRoot, { recursive: true, force: true })
})

function makeRealDeps(cwd, registry = new GalleyServiceRegistry()) {
  const { store, root, cwd: resolved } = getStoreForCwd(cwd)
  return {
    store,
    root,
    cwd: resolved,
    registry,
    deps: {
      store,
      cwd: resolved,
      registry,
      render: (sheet, packet, assetBytes) => nativeArm.render(sheet, packet, assetBytes),
    },
  }
}

test('CR-003.0: VERSION is 0.2.6 and all 6 tools expose output.schema={type:"object"} + closed eris schemas', () => {
  assert.equal(VERSION, '0.2.6')
  const registered = new Map()
  const dispose = registerGalleyTools({
    tools: {
      register(def) {
        registered.set(def.name, def)
        return () => registered.delete(def.name)
      },
    },
  })
  try {
    assert.equal(registered.size, 6)
    for (const [name, def] of registered) {
      assert.deepEqual(def.output.schema, { type: 'object' }, `${name} must use loose object output schema`)
    }
    const openDef = registered.get('galley_open')
    assert.equal(openDef.parameters.properties.blocks.description.includes('spec 01'), false)

    const editDef = registered.get('galley_edit_block')
    assert.match(editDef.description, /\(6\) Block types \(`8`\)/)
    const blockSchema = editDef.parameters.properties.block
    const patchSchema = editDef.parameters.properties.patch
    const batchItemSchema = editDef.parameters.properties.ops.items
    assert.equal(blockSchema.additionalProperties, false)
    assert.deepEqual(blockSchema.required, ['type'])
    assert.ok(blockSchema.properties.type.enum.includes('figure'))
    assert.equal(blockSchema.properties.slot.additionalProperties, false)
    assert.equal(patchSchema.additionalProperties, false)
    assert.equal(batchItemSchema.additionalProperties, false)
    assert.deepEqual(batchItemSchema.required, ['op'])
  } finally {
    dispose()
  }
})

test('CR-003.1: Broken Typst math returns ok:true with proof:null + compileError and emits GALLEY_TYPST_COMPILE_ERROR in preflight', async () => {
  const ws = join(tmpRoot, 'ws-broken-math')
  const { deps } = makeRealDeps(ws)
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Broken Math Probe',
    origin: 'agent',
  })
  assert.equal(opened.ok, true)

  // Unclosed parenthesis inside Typst math triggers real NativeArm compile failure
  const badEdit = await galleyEditBlock(deps, {
    packetId: opened.packetId,
    sheetId: 's1',
    op: 'insert',
    origin: 'agent',
    block: { type: 'prose', body: 'Broken formula: $frac(1, 2$' },
  })
  assert.equal(badEdit.ok, true)
  assert.equal(badEdit.applied, true)
  assert.equal(badEdit.proof, null)
  assert.equal(typeof badEdit.compileError, 'string')
  assert.ok(badEdit.compileError.length > 0)

  const st = await galleyStatus(deps, { packetId: opened.packetId })
  assert.equal(st.ok, true)
  assert.ok(
    st.preflight.some(
      (w) => w.code === 'GALLEY_TYPST_COMPILE_ERROR' && w.severity === 'error' && w.sheetId === 's1',
    ),
    'galley_status preflight must emit GALLEY_TYPST_COMPILE_ERROR (severity: error)',
  )
})

test('CR-003.2: normalizeMathForTypst translates LaTeX math and compiles cleanly through NativeArm', async () => {
  assert.equal(normalizeMathForTypst('\\eta'), 'eta')
  assert.equal(normalizeMathForTypst('P_{ein} \\cdot t'), 'P_("ein") dot t')
  assert.equal(normalizeMathForTypst('\\frac{P_{ab}}{P_{zu}}'), 'frac(P_("ab"), P_("zu"))')
  assert.equal(normalizeMathForTypst('\\sqrt{x^{2} + y^{2}}'), 'sqrt(x^(2) + y^(2))')
  assert.match(normalizeMathForTypst('\\xrightarrow{\\text{Licht}}'), /arrow\.r\^\(#text\("Licht"\)\)/)
  // Native Typst math remains untouched
  assert.equal(normalizeMathForTypst('eta = frac(P_("ab"), P_("zu"))'), 'eta = frac(P_("ab"), P_("zu"))')

  const ws = join(tmpRoot, 'ws-latex-math')
  const { deps } = makeRealDeps(ws)
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Physics & Photosynthesis',
    origin: 'agent',
    blocks: [
      {
        type: 'prose',
        body: 'Efficiency: $\\eta = \\frac{P_{ab}}{P_{ein}} \\cdot 100\\% \\approx \\sqrt{x_{1}^{2}} \\pm \\Delta E$.',
      },
      {
        type: 'prose',
        body: 'Photosynthesis: $6 \\text{CO}_2 + 6 \\text{H}_2\\text{O} \\xrightarrow{\\text{Licht}} \\text{C}_6\\text{H}_{12}\\text{O}_6 + 6 \\text{O}_2$.',
      },
    ],
  })
  assert.equal(opened.ok, true)
  assert.equal(opened.proofs.s1.pages, 1)
  assert.equal(opened.proofs.s1.compileError, undefined)
})

test('CR-003.3: source_text with multi-paragraph \\n\\n and boolean lineNumbers:true compiles cleanly in NativeArm', async () => {
  const ws = join(tmpRoot, 'ws-source-nn')
  const { deps, store } = makeRealDeps(ws)
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Grundgesetz Art. 1',
    origin: 'agent',
    blocks: [
      {
        type: 'source_text',
        title: 'Art. 1 GG',
        lineNumbers: true,
        body: '(1) Die Würde des Menschen ist unantastbar.\nSie zu achten und zu schützen ist Verpflichtung aller staatlichen Gewalt.\n\n(2) Das Deutsche Volk bekennt sich darum zu unverletzlichen und unveräußerlichen Menschenrechten.',
      },
      {
        type: 'source_text',
        title: 'Ohne Zeilennummern',
        body: 'Erster Absatz.\n\n\nZweiter Absatz nach Leerzeilen.',
      },
    ],
  })
  assert.equal(opened.ok, true)
  assert.equal(opened.proofs.s1.pages, 1)
  const loaded = store.load(opened.packetId)
  assert.deepEqual(loaded.sheets.s1.blocks[0].lineNumbers, { every: 5, start: 1 })
  const typ = compileSheet(loaded.sheets.s1, loaded.assets, 'de').typ
  assert.doesNotMatch(typ, /\\\s*\\/, 'must never emit consecutive \\ \\ on blank lines')
})

test('CR-003.4: Self-healing patch/batch diagnostics, figure alias, and galleyReadBlock bodyText', async () => {
  const ws = join(tmpRoot, 'ws-patch-batch')
  const { deps } = makeRealDeps(ws)
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Diagnostics',
    origin: 'agent',
    blocks: [{ type: 'prose', body: 'Initial **bold** text.' }],
  })
  const pid = opened.packetId

  // 1. galleyReadBlock includes bodyText
  const rd = await galleyReadBlock(deps, { packetId: pid, blockId: 'b1' })
  assert.equal(rd.ok, true)
  assert.equal(rd.blocks[0].bodyText, 'Initial **bold** text.')

  // 2. Empty patch & unknown patch key fail loud with GALLEY_INVALID_PARAMS (no silent rev++)
  const revBefore = opened.rev
  const emptyPatch = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'patch',
    origin: 'agent',
    blockId: 'b1',
    patch: {},
  })
  assert.equal(emptyPatch.ok, false)
  assert.equal(emptyPatch.code, Err.INVALID_PARAMS)
  assert.match(emptyPatch.message, /empty/i)

  const unknownKeyPatch = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'patch',
    origin: 'agent',
    blockId: 'b1',
    patch: { text: 'wrong key name' },
  })
  assert.equal(unknownKeyPatch.ok, false)
  assert.equal(unknownKeyPatch.code, Err.INVALID_PARAMS)
  assert.match(unknownKeyPatch.message, /Unknown patch field\(s\): text/)
  assert.equal((await galleyStatus(deps, { packetId: pid })).rev, revBefore, 'failed patches must not advance rev')

  // 3. Patch fallback from sub.block when sub.patch is omitted
  const fallbackPatch = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'patch',
    origin: 'agent',
    blockId: 'b1',
    block: { type: 'prose', body: 'Updated via block fallback.' },
  })
  assert.equal(fallbackPatch.ok, true)
  assert.equal((await galleyReadBlock(deps, { packetId: pid, blockId: 'b1' })).blocks[0].bodyText, 'Updated via block fallback.')

  // 4. Unknown block.type lists all 8 valid types; batch prefixes `batch ops[i] (op):` and catches missing `op`
  const badBatchMissingOp = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'batch',
    origin: 'agent',
    ops: [{ type: 'prose', body: 'forgot op wrapper' }],
  })
  assert.equal(badBatchMissingOp.ok, false)
  assert.match(badBatchMissingOp.message, /batch ops\[0\] missing "op"/)

  const badBatchType = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'batch',
    origin: 'agent',
    ops: [
      { op: 'insert', sheetId: 's1', block: { type: 'prose', body: 'ok step 0' } },
      { op: 'insert', sheetId: 's1', block: { type: 'note_box', body: 'invalid type at step 1' } },
    ],
  })
  assert.equal(badBatchType.ok, false)
  assert.equal(badBatchType.code, Err.BLOCK_TYPE_MISMATCH)
  assert.match(badBatchType.message, /^batch ops\[1\] \(insert\): Unknown block\.type "note_box"\. Valid types: header, heading, prose, source_text, task, table, callout, answer\./)

  // 5. `figure` input alias normalizes to `prose` using `caption` fallback
  const figIns = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'insert',
    sheetId: 's1',
    origin: 'agent',
    block: { type: 'figure', caption: 'Abb. 1: Wirkungsgrad' },
  })
  assert.equal(figIns.ok, true)
  assert.equal(figIns.block.type, 'prose')
  assert.equal((await galleyReadBlock(deps, { packetId: pid, blockId: figIns.block.id })).blocks[0].bodyText, 'Abb. 1: Wirkungsgrad')
})

test('CR-003.5: callout.title & friendly tone aliases (tip/merksatz/danger) render in Typst, PDF, .docx, and pane draft', async () => {
  const ws = join(tmpRoot, 'ws-callout')
  const { deps, store } = makeRealDeps(ws)
  const opened = await galleyOpen(deps, {
    template: 'generic',
    locale: 'de',
    title: 'Callout Test',
    origin: 'agent',
    blocks: [
      { type: 'callout', tone: 'merksatz', title: 'Merksatz Energieerhaltung', body: 'Energie geht nie verloren.' },
      { type: 'callout', tone: 'tip', title: 'Rechentipp', body: 'Einheiten zuerst umrechnen.' },
      { type: 'callout', tone: 'danger', body: 'Vorzeichen beachten!' },
    ],
  })
  assert.equal(opened.ok, true)
  assert.equal(opened.proofs.s1.pages, 1)

  const loaded = store.load(opened.packetId)
  const [c1, c2, c3] = loaded.sheets.s1.blocks
  assert.equal(c1.tone, 'info')
  assert.equal(c1.title, 'Merksatz Energieerhaltung')
  assert.equal(c2.tone, 'hint')
  assert.equal(c2.title, 'Rechentipp')
  assert.equal(c3.tone, 'warning')

  const typExp = await galleyExport(deps, { packetId: opened.packetId, format: 'typ' })
  assert.match(typExp.text, /#strong\[#text\("Merksatz Energieerhaltung"\)\]/)

  const docxExp = await galleyExport(deps, { packetId: opened.packetId, format: 'docx' })
  assert.equal(docxExp.ok, true)
  const entries = unpackDocxEntries(docxExp.bytes)
  const docXml = entries['word/document.xml'].toString('utf8')
  assert.match(docXml, /Merksatz Energieerhaltung/)
  assert.match(docXml, /Rechentipp/)

  // Pane draft round-trip preserves calloutTitle
  const draft = blockToDraftBuffer(c1)
  assert.equal(draft.calloutTitle, 'Merksatz Energieerhaltung')
  const patch = draftBufferToPatch(draft)
  assert.equal(patch.title, 'Merksatz Energieerhaltung')
})

test('CR-003.6: ctx.galley.stageMedia (WebP->PNG + insertBlock:true), real galley_open.assets, and regisseur housekeeper', async () => {
  const ws = join(tmpRoot, 'ws-stage-media')
  mkdirSync(ws, { recursive: true })
  const webpFile = join(ws, 'archive-scan.webp')
  writeFileSync(webpFile, TINY_WEBP_BUF)

  const dims = probeWebpDimensions(TINY_WEBP_BUF)
  assert.deepEqual(dims, { widthPx: 1, heightPx: 1 })

  const registry = new GalleyServiceRegistry()
  const { deps, store, root } = makeRealDeps(ws, registry)
  const cordis = registry.toCordisService()

  // 1. galley_open.assets reads real workspace WebP file and normalizes to PNG!
  const openedWithAsset = await galleyOpen(deps, {
    template: 'generic',
    title: 'Archive Sheet',
    origin: 'agent',
    assets: [{ id: 'a1', path: 'archive-scan.webp', mimeType: 'image/webp' }],
    blocks: [
      {
        type: 'prose',
        body: 'Historical scan',
        slot: { mode: 'media-below', asset: { id: 'a1', path: 'archive-scan.webp', alt: 'Scan' } },
      },
    ],
  })
  assert.equal(openedWithAsset.ok, true)
  assert.equal(openedWithAsset.proofs.s1.pages, 1)
  const storedBytes = store.readAsset(openedWithAsset.packetId, 'a1')
  assert.ok(storedBytes && storedBytes.length > 8, 'galley_open.assets must read real disk bytes, not 0 NUL bytes')
  assert.equal(storedBytes[0], 0x89) // PNG magic header!
  assert.equal(store.load(openedWithAsset.packetId).assets.a1.mimeType, 'image/png')

  // 2. ctx.galley.stageMedia converts WebP->PNG, binds session packet, and inserts block when insertBlock:true
  setSessionActivePacket(root, 'sess-media', openedWithAsset.packetId)
  const staged = cordis.stageMedia({
    cwd: ws,
    sessionId: 'sess-media',
    bytes: TINY_WEBP_BUF,
    mimeType: 'image/webp',
    title: 'Karikatur 1848',
    caption: 'Abb. 2: Karikatur 1848',
    slotMode: 'media-right',
    provenance: { sourceId: 'src-1848', citation: 'Archiv Frankfurt' },
    insertBlock: true,
  })
  assert.equal(staged.ok, true)
  assert.equal(staged.packetId, openedWithAsset.packetId)
  assert.equal(staged.mimeType, 'image/png')
  assert.equal(staged.widthPx, 1)
  assert.equal(staged.heightPx, 1)
  assert.ok(staged.insertedBlockId)
  assert.equal(staged.recommendedSlot.mode, 'media-right')
  assert.equal(staged.recommendedBlock.type, 'prose')

  // Verify both PDF and .docx compile cleanly with the staged WebP->PNG image!
  const pdfExp = await galleyExport(deps, { packetId: openedWithAsset.packetId, format: 'pdf' })
  assert.equal(pdfExp.ok, true)
  const docxExp = await galleyExport(deps, { packetId: openedWithAsset.packetId, format: 'docx' })
  assert.equal(docxExp.ok, true)

  // 3. Regisseur housekeeper attachment prunes unpinned 0-block empty packets > 1h old
  const emptyOpen = await galleyOpen(deps, { template: 'generic', title: 'Abandoned Empty' })
  assert.equal(emptyOpen.ok, true)
  let registeredHk = null
  applyGalleyHost({
    provide: () => () => {},
    tools: { register: () => () => {} },
    on: () => () => {},
    effect: () => {},
    inject(depsList, fn) {
      if (depsList.includes('regisseur')) {
        fn({
          regisseur: {
            registerHousekeeper(id, handler) {
              registeredHk = { id, handler }
              return () => {}
            },
          },
          effect: () => {},
        })
      }
    },
  })
  assert.equal(registeredHk?.id, 'galley')
  const futureMs = Date.now() + 2 * 60 * 60 * 1000
  const dry = registry.runHousekeeping(ws, { dryRun: true, nowMs: futureMs })
  assert.deepEqual(dry.removedPackets, [emptyOpen.packetId])
  assert.ok(store.load(emptyOpen.packetId), 'dryRun must not delete packet')

  const swept = registry.runHousekeeping(ws, { dryRun: false, nowMs: futureMs })
  assert.deepEqual(swept.removedPackets, [emptyOpen.packetId])
  assert.equal(store.load(emptyOpen.packetId), null, 'unpinned 0-block packet >1h old deleted')
  assert.ok(store.load(openedWithAsset.packetId), 'non-empty pinned packet preserved')
})

test('CR-003.7: Built-in worksheet localizes starter titles to Arbeitsblatt / Musterlösung when locale === "de"', async () => {
  const ws = join(tmpRoot, 'ws-de-worksheet')
  const { deps, store } = makeRealDeps(ws)
  const openedDe = await galleyOpen(deps, {
    template: 'worksheet',
    locale: 'de',
    origin: 'agent',
  })
  assert.equal(openedDe.ok, true)
  assert.equal(openedDe.title, 'Arbeitsblatt')
  const loadedDe = store.load(openedDe.packetId)
  assert.equal(loadedDe.sheets.s1.title, 'Arbeitsblatt')
  assert.equal(loadedDe.sheets.s2.title, 'Musterlösung')
  assert.equal(loadedDe.sheets.s1.blocks[0].fields.titel, 'Arbeitsblatt')
  assert.equal(loadedDe.sheets.s2.blocks[0].body[0].v, 'Musterlösung')
})

test('CR-003.8: Client bundle loads cleanly in VM and includes blank-sheet staged-assets hint + 💬 composer ref button', () => {
  const clientCode = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
  assert.match(clientCode, /Reference block in chat/)
  assert.match(clientCode, /\[data-composer-input\]/)
  assert.match(clientCode, /ready to insert/)
  let loadedDef = null
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(def) {
          loadedDef = def
        },
      },
    },
    globalThis: {},
  }
  sandbox.globalThis = sandbox.window
  vm.runInNewContext(clientCode, sandbox)
  assert.ok(loadedDef && typeof loadedDef.factory === 'function')
})

