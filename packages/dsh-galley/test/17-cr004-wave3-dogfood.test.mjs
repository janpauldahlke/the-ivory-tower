/**
 * CR-004 — Wave-3 Dogfood Fixes (`dsh-galley@0.2.7`):
 *   1. Two-Shape GBNF Law: open `BLOCK_SCHEMA` & `PATCH_SCHEMA` (`additionalProperties: true`) with
 *      closed root `parameters` (`additionalProperties: false`), strict runtime field validation,
 *      `patch: { slot: null }` reset to `{ mode: 'full' }`, and stringified `ops` JSON fallback on `batch`.
 *   2. Human ownership on `stageMedia({ insertBlock: true, actor: 'human' })` setting `origin: 'human'`
 *      (enforcing Proposal Gate on subsequent agent `remove`/`patch`) + `(human)` tag in `formatGalleyDelta`.
 *   3. `pageBreakBefore: true` emitting `#pagebreak(weak: true)` in Typst (real `NativeArm` 2-page proof &
 *      Page-2 `blockToPage` attribution!) and `<w:br w:type="page"/>` in `.docx`, plus pane draft round-trip.
 *   4. `op: 'packet-update'` mutating `colophon`/`title`/`locale` + `"True"`/`"False"` string coercion +
 *      EU AI Act colophon presets (`eu-ai-reviewed`, `eu-ai-draft`) in EN & DE + `galley_open({ id, colophon })`.
 *   5. `\stackrel`, `\overset`, `\underset`, `\longrightarrow`, `\longleftarrow`, `\rightleftharpoons`
 *      in `normalizeMathForTypst` + side-slot image height guard (`#block(breakable: false)[#layout(...)]`)
 *      verified through real `NativeArm`.
 *   6. Sheet `title` + `orientation` in `galley_open`/`galley_status` receipts, clean `galley_open`
 *      rollback message without discarded `packetId`, `registerAssetResolver` auto-staging `plt-*`,
 *      and high-salience Orange (`#d97706`) vs Green (`#16a34a`, `✓ Approved` + `Reopen` via `annotate-unresolve`)
 *      margin annotations + top-of-sheet review pill in client bundle.
 */
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  Err,
  GalleyServiceRegistry,
  createGalleyHttpDispatcher,
  galleyAnnotate,
  galleyEditBlock,
  galleyExport,
  galleyOpen,
  galleyReadBlock,
  galleyStatus,
  getStoreForCwd,
  normalizeColophonInput,
  normalizeMathForTypst,
  resolveColophonText,
  setSessionActivePacket,
  unpackDocxEntries,
  _resetGalleyWorkspaceForTests,
} from '../lib/galley-core.mjs'
import { blockToDraftBuffer, draftBufferToPatch } from '../lib/galley-pane.mjs'
import { compileSheet } from '../lib/typst-render.mjs'
import {
  MAX_INJECT_CHARS,
  NativeArm,
  VERSION,
  estimateTokens,
  formatGalleyDelta,
  registerGalleyTools,
} from '../lib/index.js'

// Valid 1x1 lossless WebP (VP8L) fixture (30 bytes)
const TINY_WEBP_BUF = Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64')

let tmpRoot
let nativeArm

before(async () => {
  _resetGalleyWorkspaceForTests()
  tmpRoot = mkdtempSync(join(tmpdir(), 'galley-cr004-'))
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

test('CR-004.1: Open-bag BLOCK_SCHEMA & PATCH_SCHEMA, strict runtime validation, slot:null reset, and stringified batch ops', async () => {
  assert.equal(VERSION, '0.2.11')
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
    const editDef = registered.get('galley_edit_block')
    assert.equal(editDef.parameters.additionalProperties, false)
    assert.equal(editDef.parameters.properties.block.additionalProperties, true)
    assert.equal(editDef.parameters.properties.patch.additionalProperties, true)
    assert.ok(editDef.parameters.properties.op.enum.includes('packet-update'))
    assert.match(editDef.description, /pageBreakBefore/)
    assert.match(editDef.description, /merksatz→info/)
  } finally {
    dispose()
  }

  const ws = join(tmpRoot, 'ws-gbnf-slot-batch')
  const registry = new GalleyServiceRegistry()
  const { deps, store, root } = makeRealDeps(ws, registry)
  const cordis = registry.toCordisService()

  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'GBNF Freedom',
    origin: 'agent',
  })
  assert.equal(opened.ok, true)
  const pid = opened.packetId
  setSessionActivePacket(root, 'sess-gbnf', pid)

  // Stage an asset so we can attach and then clear `slot: null`
  const staged = cordis.stageMedia({
    cwd: ws,
    sessionId: 'sess-gbnf',
    bytes: TINY_WEBP_BUF,
    mimeType: 'image/webp',
    title: 'Diagram',
    insertBlock: false,
  })

  // 1. Insert callout with arbitrary key order (`title` and `tone` BEFORE `body`) + media-right slot
  const ins = await galleyEditBlock(deps, {
    packetId: pid,
    sheetId: 's1',
    op: 'insert',
    origin: 'agent',
    block: {
      title: 'Merksatz vor Body',
      tone: 'merksatz',
      slot: staged.recommendedSlot,
      body: 'Kein GBNF Property-Order-Lock mehr!',
      type: 'callout',
    },
  })
  assert.equal(ins.ok, true)
  assert.equal(store.load(pid).sheets.s1.blocks[0].slot.mode, 'media-below')

  // 2. Bogus insert key (`text` instead of `body`) still fails deterministically with GALLEY_INVALID_PARAMS
  const badInsert = await galleyEditBlock(deps, {
    packetId: pid,
    sheetId: 's1',
    op: 'insert',
    origin: 'agent',
    block: { type: 'prose', text: 'wrong key' },
  })
  assert.equal(badInsert.ok, false)
  assert.equal(badInsert.code, Err.INVALID_PARAMS)
  assert.match(badInsert.message, /Unknown block field\(s\): text/)

  // 3. `patch: { slot: null }` resets `block.slot` cleanly to `{ mode: 'full' }`
  const clearedSlot = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'patch',
    origin: 'agent',
    blockId: ins.block.id,
    patch: { slot: null },
  })
  assert.equal(clearedSlot.ok, true)
  assert.deepEqual(store.load(pid).sheets.s1.blocks[0].slot, { mode: 'full' })

  // 4. `op: 'batch'` accepts JSON-stringified `ops` array (`Finding #13`)
  const batchStr = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'batch',
    origin: 'agent',
    ops: JSON.stringify([
      { op: 'insert', sheetId: 's1', block: { type: 'task', body: 'Erste Batch-Aufgabe' } },
      { op: 'insert', sheetId: 's1', block: { type: 'prose', body: 'Zweiter Batch-Absatz' } },
    ]),
  })
  assert.equal(batchStr.ok, true)
  assert.equal(batchStr.appliedCount, 2)
  assert.equal(store.load(pid).sheets.s1.blocks.length, 3)
})

test('CR-004.2: stageMedia({ insertBlock: true, actor: "human" }) sets origin="human", protects via Proposal Gate, and tags (human) in delta', async () => {
  const ws = join(tmpRoot, 'ws-human-stage')
  const registry = new GalleyServiceRegistry()
  const { deps, store, root } = makeRealDeps(ws, registry)
  const cordis = registry.toCordisService()

  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Biologie 8b',
    locale: 'de',
    origin: 'agent',
  })
  const pid = opened.packetId
  setSessionActivePacket(root, 'sess-bio', pid)

  const staged = cordis.stageMedia({
    cwd: ws,
    sessionId: 'sess-bio',
    bytes: TINY_WEBP_BUF,
    mimeType: 'image/webp',
    title: 'Wortkasten: Fachbegriffe der Zelle',
    caption: 'Wortkasten: Fachbegriffe der Zelle',
    slotMode: 'media-below',
    insertBlock: true,
    actor: 'human',
  })
  assert.equal(staged.ok, true)
  assert.ok(staged.insertedBlockId)

  const loaded = store.load(pid)
  const humanBlk = loaded.sheets.s1.blocks.find((b) => b.id === staged.insertedBlockId)
  assert.equal(humanBlk.origin, 'human', 'UI-staged block must receive origin: "human"')
  assert.equal(store.listJournal(pid).at(-1).actor, 'human')

  // Delta formatting tags `(human)` AND includes language-continuation tag within token/char budget
  const deltaText = formatGalleyDelta({
    packet: loaded,
    prevRev: 0,
  })
  assert.match(deltaText, /\(auto state delta — continue in user's prompt language\)/)
  assert.match(deltaText, new RegExp(`${staged.insertedBlockId} prose\\(human\\)`))
  assert.ok(deltaText.length <= MAX_INJECT_CHARS)
  assert.ok(estimateTokens(deltaText) < 220)

  // Agent `remove` on that human-inserted block MUST stage a proposal instead of deleting it!
  const removeAttempt = await galleyEditBlock(deps, {
    packetId: pid,
    op: 'remove',
    origin: 'agent',
    blockId: staged.insertedBlockId,
  })
  assert.equal(removeAttempt.ok, true)
  assert.equal(removeAttempt.applied, false, 'Agent remove on human-staged block must propose, not delete')
  assert.equal(removeAttempt.proposal.op, 'remove')
  assert.equal(store.load(pid).sheets.s1.blocks.length, 1, 'Human-inserted block remains intact on sheet')
})

test('CR-004.3: pageBreakBefore: true emits #pagebreak(weak: true) in Typst (real 2-page compile + Page-2 blockToPage) and <w:br w:type="page"/> in .docx', async () => {
  const ws = join(tmpRoot, 'ws-pagebreak')
  const { deps, store } = makeRealDeps(ws)

  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'US Constitutional Seminar',
    origin: 'agent',
    blocks: [
      { type: 'header', fields: { title: 'Seminar Handout' } },
      { type: 'prose', body: 'Section A on Page 1.' },
      { type: 'heading', level: 2, body: 'Section B on Page 2', pageBreakBefore: true },
      { type: 'task', body: 'Analyze Section B.' },
    ],
  })
  assert.equal(opened.ok, true)
  assert.equal(opened.proofs.s1.pages, 2, 'pageBreakBefore: true on b3 must produce 2 pages')

  const loaded = store.load(opened.packetId)
  assert.equal(loaded.sheets.s1.blocks[2].pageBreakBefore, true)

  // Verify real NativeArm blockToPage attributes b3 and b4 to page index 1 (Page 2), not Page 1!
  const sr = await nativeArm.render(loaded.sheets.s1, loaded, {})
  assert.equal(sr.blockToPage.b1, 0)
  assert.equal(sr.blockToPage.b2, 0)
  assert.equal(sr.blockToPage.b3, 1, 'anchor for pageBreakBefore block must sit on the new page')
  assert.equal(sr.blockToPage.b4, 1)

  const typExp = await galleyExport(deps, { packetId: opened.packetId, format: 'typ' })
  assert.match(typExp.text, /#pagebreak\(weak: true\)/)

  const docxExp = await galleyExport(deps, { packetId: opened.packetId, format: 'docx' })
  assert.equal(docxExp.ok, true)
  const docXml = unpackDocxEntries(docxExp.bytes)['word/document.xml'].toString('utf8')
  assert.match(docXml, /<w:br w:type="page"\/>/)

  // Pane draft round-trip + patch clearing (`pageBreakBefore: null`)
  const draft = blockToDraftBuffer(loaded.sheets.s1.blocks[2])
  assert.equal(draft.pageBreakBefore, true)
  assert.equal(draftBufferToPatch(draft).pageBreakBefore, true)

  const cleared = await galleyEditBlock(deps, {
    packetId: opened.packetId,
    op: 'patch',
    origin: 'agent',
    blockId: 'b3',
    patch: { pageBreakBefore: null },
  })
  assert.equal(cleared.ok, true)
  assert.equal(cleared.proof.pages, 1, 'clearing pageBreakBefore collapses back to 1 page')
})

test('CR-004.4: op: "packet-update", "True"/"False" colophon coercion, EU AI Act presets (EN & DE), and galley_open({ id, colophon })', async () => {
  assert.deepEqual(normalizeColophonInput('True'), { ok: true, value: true })
  assert.deepEqual(normalizeColophonInput('FALSE'), { ok: true, value: false })
  assert.deepEqual(normalizeColophonInput('reviewed'), { ok: true, value: 'eu-ai-reviewed' })
  assert.deepEqual(normalizeColophonInput('draft'), { ok: true, value: 'eu-ai-draft' })

  assert.equal(resolveColophonText('True', 'en'), 'Typeset with dsh-galley')
  assert.equal(resolveColophonText('False', 'en'), null)
  assert.equal(resolveColophonText('eu-ai-reviewed', 'en'), 'AI-assisted & expert-reviewed')
  assert.equal(resolveColophonText('eu-ai-reviewed', 'de'), 'KI-gestützt erstellt & fachlich geprüft')
  assert.equal(resolveColophonText('eu-ai-draft', 'en'), 'AI-assisted draft — pending educator review')
  assert.equal(resolveColophonText('eu-ai-draft', 'de'), 'KI-Entwurf – fachliche Prüfung ausstehend')

  const ws = join(tmpRoot, 'ws-packet-update')
  const { deps, store } = makeRealDeps(ws)

  // 1. Agent-initiated galley_open defaults colophon to 'eu-ai-draft', and coerces "True" -> boolean true
  const defaultAgentOpen = await galleyOpen(deps, {
    template: 'generic',
    locale: 'de',
    title: 'Kipppunkte Q2',
    origin: 'agent',
  })
  assert.equal(defaultAgentOpen.ok, true)
  assert.equal(defaultAgentOpen.colophon, 'eu-ai-draft')
  const deTyp = await galleyExport(deps, { packetId: defaultAgentOpen.packetId, format: 'typ' })
  assert.match(deTyp.text, /KI-Entwurf – fachliche Prüfung ausstehend/)

  // 1b. Human origin may set eu-ai-reviewed; agent-requested reviewed is coerced to draft
  const humanReviewed = await galleyOpen(deps, {
    template: 'generic',
    title: 'Human Reviewed',
    colophon: 'eu-ai-reviewed',
    origin: 'human',
  })
  assert.equal(humanReviewed.ok, true)
  assert.equal(humanReviewed.colophon, 'eu-ai-reviewed')
  const agentTriedReviewed = await galleyEditBlock(deps, {
    packetId: defaultAgentOpen.packetId,
    op: 'packet-update',
    origin: 'agent',
    colophon: 'eu-ai-reviewed',
  })
  assert.equal(agentTriedReviewed.ok, true)
  assert.equal(agentTriedReviewed.colophon, 'eu-ai-draft')

  const strBoolOpen = await galleyOpen(deps, {
    template: 'generic',
    title: 'String Bool',
    colophon: 'True',
    origin: 'agent',
  })
  assert.equal(strBoolOpen.ok, true)
  assert.equal(strBoolOpen.colophon, true, '"True" must coerce to boolean true, never literal "True"')
  const boolTyp = await galleyExport(deps, { packetId: strBoolOpen.packetId, format: 'typ' })
  assert.doesNotMatch(boolTyp.text, /"True"/)
  assert.match(boolTyp.text, /Typeset with dsh-galley/)

  // 2. Explicit `colophon: false` disables default EU AI footer on agent open
  const explicitOff = await galleyOpen(deps, {
    template: 'generic',
    title: 'Explicit Off',
    colophon: false,
    origin: 'agent',
  })
  assert.equal(explicitOff.colophon, undefined)

  // 3. `op: 'packet-update'` mutates colophon, title, and locale on an existing packet
  const upd = await galleyEditBlock(deps, {
    packetId: explicitOff.packetId,
    op: 'packet-update',
    origin: 'agent',
    title: 'Updated Seminar Title',
    locale: 'en',
    colophon: 'draft',
  })
  assert.equal(upd.ok, true)
  assert.equal(upd.colophon, 'eu-ai-draft')
  assert.equal(upd.title, 'Updated Seminar Title')
  const draftDocx = await galleyExport(deps, { packetId: explicitOff.packetId, format: 'docx' })
  const footerXml = unpackDocxEntries(draftDocx.bytes)['word/footer1.xml'].toString('utf8')
  assert.match(footerXml, /AI-assisted draft — pending educator review/)

  // 4. `galley_open({ id, colophon })` switches and updates colophon in one call
  const switched = await galleyOpen(deps, {
    id: explicitOff.packetId,
    colophon: 'False',
    origin: 'agent',
  })
  assert.equal(switched.ok, true)
  assert.equal(store.load(explicitOff.packetId).colophon, undefined)
})

test('CR-004.5: \\stackrel, \\overset, \\underset, \\longrightarrow, \\rightleftharpoons & side-slot image clamp compile cleanly in NativeArm', async () => {
  assert.equal(
    normalizeMathForTypst('2 \\text{H}_2\\text{O}_2 \\stackrel{\\text{Katalysator}}{\\longrightarrow} 2 \\text{H}_2\\text{O} + \\text{O}_2'),
    '2 "H"_2 "O"_2 limits(arrow.r.long)^("Katalysator") 2 "H"_2 "O" + "O"_2',
  )
  assert.equal(normalizeMathForTypst('A \\overset{\\Delta}{\\rightleftharpoons} B'), 'A limits(harpoons.rtlb)^(Delta) B')
  assert.equal(normalizeMathForTypst('\\underset{n \\to \\infty}{\\lim} a_n'), 'limits(lim)_(n -> infinity) a_n')
  assert.equal(normalizeMathForTypst('X \\longleftarrow Y'), 'X arrow.l.long Y')

  // Tall SVG (width 200, height 1200) in `media-right` slot clamps height to 9.5cm cleanly
  const tallSvg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="1200"><rect width="200" height="1200" fill="#cbd5e1"/></svg>',
    'utf8',
  )
  const ws = join(tmpRoot, 'ws-math-slot')
  const registry = new GalleyServiceRegistry()
  const { deps, root } = makeRealDeps(ws, registry)
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Chemie & Tall Slot',
    origin: 'agent',
  })
  setSessionActivePacket(root, 'sess-chem', opened.packetId)
  const staged = registry.stageMedia({
    cwd: ws,
    sessionId: 'sess-chem',
    bytes: tallSvg,
    mimeType: 'image/svg+xml',
    title: 'Tall Column Apparatus',
    slotMode: 'media-right',
  })

  const ins = await galleyEditBlock(deps, {
    packetId: opened.packetId,
    sheetId: 's1',
    op: 'insert',
    origin: 'agent',
    block: {
      type: 'prose',
      body: 'Equilibrium: $\\text{N}_2 + 3\\text{H}_2 \\stackrel{\\text{Fe}}{\\rightleftharpoons} 2\\text{NH}_3$, $\\overset{!}{=}$, $\\underset{T}{\\longrightarrow}$.',
      slot: staged.recommendedSlot,
    },
  })
  assert.equal(ins.ok, true)
  assert.equal(ins.compileError, undefined)
  assert.equal(ins.proof.pages, 1, 'tall side-slot image must clamp cleanly on 1 page without bleeding')
  const typ = compileSheet(deps.store.load(opened.packetId).sheets.s1, deps.store.load(opened.packetId).assets, 'de').typ
  assert.match(typ, /height: 9\.5cm, fit: "contain"/)
})

test('CR-004.6: Sheet title/orientation receipts, clean rollback without leaked packetId, registerAssetResolver, and Orange/Green annotations + Reopen', async () => {
  const ws = join(tmpRoot, 'ws-receipts-resolver-ui')
  const registry = new GalleyServiceRegistry()
  const { deps, store } = makeRealDeps(ws, registry)
  const cordis = registry.toCordisService()

  // 1. Sheet `title` and `orientation` appear in `galley_open` and `galley_status` receipts (`proofs` + `sheets`)
  const deOpen = await galleyOpen(deps, {
    template: 'worksheet',
    locale: 'de',
    orientation: 'landscape',
    origin: 'agent',
  })
  assert.equal(deOpen.ok, true)
  assert.equal(deOpen.proofs.s1.title, 'Arbeitsblatt')
  assert.equal(deOpen.proofs.s1.orientation, 'landscape')
  assert.equal(deOpen.proofs.s2.title, 'Musterlösung')
  assert.equal(deOpen.proofs.s2.orientation, 'portrait')
  assert.equal(deOpen.sheets.s1.title, 'Arbeitsblatt')
  assert.equal(deOpen.sheets.s2.title, 'Musterlösung')

  const st = await galleyStatus(deps, { packetId: deOpen.packetId })
  assert.equal(st.proofs.s1.title, 'Arbeitsblatt')
  assert.equal(st.proofs.s2.title, 'Musterlösung')

  // 2. Rollback on unstaged placeholder asset in `galley_open` NEVER leaks discarded `p-...` packetId
  const badOpen = await galleyOpen(deps, {
    template: 'generic',
    title: 'Bad Initial Media',
    origin: 'agent',
    blocks: [
      {
        type: 'prose',
        body: 'Placeholder ref',
        slot: { mode: 'media-below', asset: { id: 'tmp-media', path: 'tmp.png', alt: 'tmp' } },
      },
    ],
  })
  assert.equal(badOpen.ok, false)
  assert.equal(badOpen.code, Err.ASSET_NOT_FOUND)
  assert.doesNotMatch(badOpen.message, /\bp-[a-z2-7]{8}\b/, 'rollback error must NEVER leak discarded packetId')
  assert.match(badOpen.message, /Open packet first via galley_open/)

  // 3. `registerAssetResolver('plt-', ...)` auto-stages unmounted `plt-*` IDs on `galley_edit_block` AND `galley_open`!
  const plateSvg = Buffer.from(
    '<svg xmlns="http://www.w3.org/2000/svg" width="680" height="240"><rect width="680" height="240" fill="#f8fafc"/></svg>',
    'utf8',
  )
  const disposeResolver = cordis.registerAssetResolver('plt-', (refId, ctx) => {
    if (refId !== 'plt-4cae6aca') return null
    return cordis.stageMedia({
      cwd: ctx.cwd,
      packetId: ctx.packetId,
      sessionId: ctx.sessionId,
      bytes: plateSvg,
      mimeType: 'image/svg+xml',
      title: 'Dreißigjähriger Krieg Zeitleiste',
      insertBlock: false,
    })
  })
  try {
    const batchAutoStage = await galleyEditBlock(deps, {
      packetId: deOpen.packetId,
      op: 'batch',
      origin: 'agent',
      ops: [
        {
          op: 'insert',
          sheetId: 's1',
          block: {
            type: 'prose',
            body: 'Zeitleiste 1618–1648',
            slot: { mode: 'media-below', asset: { id: 'plt-4cae6aca', path: 'plt-4cae6aca.svg', alt: 'Timeline' } },
          },
        },
      ],
    })
    assert.equal(batchAutoStage.ok, true)
    const inserted = (await galleyReadBlock(deps, { packetId: deOpen.packetId, blockId: batchAutoStage.block.id })).blocks[0].block
    assert.equal(inserted.slot.asset.id, 'a1', 'slot.asset.id rewritten to staged assetId a1')
    assert.ok(store.readAsset(deOpen.packetId, 'a1'))
  } finally {
    disposeResolver()
  }

  // 4. HTTP `annotate-resolve` -> `annotate-unresolve` round-trip + client bundle Orange/Green/Top-Pill markers
  const dispatch = createGalleyHttpDispatcher({
    registry,
    getDepsForCwd: async (c) => makeRealDeps(c ?? ws, registry),
  })
  const srv = createServer(async (req, res) => {
    if (!(await dispatch(req, res))) {
      res.writeHead(404)
      res.end()
    }
  })
  await new Promise((r) => srv.listen(0, '127.0.0.1', r))
  const baseUrl = `http://127.0.0.1:${srv.address().port}`
  try {
    const addedAnn = await galleyAnnotate(deps, {
      packetId: deOpen.packetId,
      blockId: 'b2',
      action: 'add',
      author: 'agent',
      body: 'AFB-II Operator präzisieren.',
    })
    assert.equal(addedAnn.ok, true)
    const annId = addedAnn.created.id

    const resApprove = await fetch(`${baseUrl}/api/galley/edit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: ws, packetId: deOpen.packetId, op: 'annotate-resolve', blockId: 'b2', annotationId: annId }),
    })
    assert.equal(resApprove.status, 200)
    assert.equal(store.listAnnotations(deOpen.packetId, 'b2')[0].resolved, true)

    const resReopen = await fetch(`${baseUrl}/api/galley/edit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: ws, packetId: deOpen.packetId, op: 'annotate-unresolve', blockId: 'b2', annotationId: annId }),
    })
    assert.equal(resReopen.status, 200)
    assert.equal(store.listAnnotations(deOpen.packetId, 'b2')[0].resolved, false)
  } finally {
    await new Promise((r) => srv.close(r))
  }

  const clientCode = readFileSync(new URL('../lib/client.js', import.meta.url), 'utf8')
  assert.match(clientCode, /galley-open-annotations-pill/)
  assert.match(clientCode, /galley-annotation-open-/)
  assert.match(clientCode, /galley-annotation-resolved-/)
  assert.match(clientCode, /(?:✓|\\u2713) Approved/)
  assert.match(clientCode, /Reopen/)
  assert.match(clientCode, /annotate-unresolve/)
  assert.match(clientCode, /galley-footer-preset-select/)
  assert.match(clientCode, /Start new page before this block/)
})
