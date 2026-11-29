/**
 * Wave-7 — Agent colophon default/coercion, heading.title→body, Undo/Redo & sheet emitAction coverage.
 */
import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  coerceAgentColophonValue,
  coerceHeadingTitleToBody,
  createGalleyHttpDispatcher,
  galleyEditBlock,
  galleyOpen,
  getStoreForCwd,
  _resetGalleyWorkspaceForTests,
} from '../lib/galley-core.mjs'

let tmpRoot
before(() => {
  tmpRoot = mkdtempSync(join(tmpdir(), 'galley-w7-'))
  _resetGalleyWorkspaceForTests()
})
after(() => {
  rmSync(tmpRoot, { recursive: true, force: true })
})

function makeDeps(ws) {
  const { store, root, cwd } = getStoreForCwd(ws)
  return { deps: { store, cwd }, store, root, cwd }
}

test('Wave-7 P1-1: coerceAgentColophonValue + agent open defaults to eu-ai-draft', async () => {
  assert.equal(coerceAgentColophonValue('eu-ai-reviewed', 'agent'), 'eu-ai-draft')
  assert.equal(coerceAgentColophonValue('eu-ai-reviewed', 'human'), 'eu-ai-reviewed')
  assert.equal(coerceAgentColophonValue('eu-ai-draft', 'agent'), 'eu-ai-draft')

  const ws = join(tmpRoot, 'colophon')
  const { deps, store } = makeDeps(ws)

  const agentOpen = await galleyOpen(deps, {
    template: 'generic',
    title: 'Agent Draft',
    origin: 'agent',
  })
  assert.equal(agentOpen.ok, true)
  assert.equal(agentOpen.colophon, 'eu-ai-draft')

  const coerced = await galleyOpen(deps, {
    id: agentOpen.packetId,
    colophon: 'eu-ai-reviewed',
    origin: 'agent',
  })
  assert.equal(coerced.ok, true)
  assert.equal(store.load(agentOpen.packetId).colophon, 'eu-ai-draft')

  const human = await galleyOpen(deps, {
    template: 'generic',
    title: 'Human Signoff',
    colophon: 'eu-ai-reviewed',
    origin: 'human',
  })
  assert.equal(human.ok, true)
  assert.equal(human.colophon, 'eu-ai-reviewed')
})

test('Wave-7 #W6-11b: heading.title → body on insert & patch', async () => {
  assert.deepEqual(coerceHeadingTitleToBody({ type: 'heading', title: 'So läuft der Abend' }), {
    type: 'heading',
    body: 'So läuft der Abend',
  })
  assert.deepEqual(
    coerceHeadingTitleToBody({ type: 'heading', title: 'X', body: 'kept' }),
    { type: 'heading', title: 'X', body: 'kept' },
  )

  const ws = join(tmpRoot, 'heading')
  const { deps } = makeDeps(ws)
  const opened = await galleyOpen(deps, {
    template: 'generic',
    title: 'Heading Test',
    origin: 'agent',
  })
  assert.equal(opened.ok, true)

  const inserted = await galleyEditBlock(deps, {
    packetId: opened.packetId,
    op: 'insert',
    origin: 'agent',
    block: { type: 'heading', title: 'So läuft der Abend' },
  })
  assert.equal(inserted.ok, true)
  assert.equal(inserted.applied, true)
  assert.ok(inserted.block)
  assert.equal(inserted.block.type, 'heading')
  assert.match(String(inserted.block.preview ?? ''), /So läuft der Abend/)

  const { store } = makeDeps(ws)
  const pkt = store.load(opened.packetId)
  const heading = pkt.sheets[pkt.sheetOrder[0]].blocks.find((b) => b.type === 'heading')
  assert.ok(heading)
  const bodyText = (heading.body ?? []).map((n) => n.v ?? '').join('')
  assert.equal(bodyText, 'So läuft der Abend')

  const emptied = await galleyEditBlock(deps, {
    packetId: opened.packetId,
    op: 'patch',
    origin: 'agent',
    blockId: heading.id,
    patch: { body: '', title: 'Frisch gesetzt' },
  })
  assert.equal(emptied.ok, true)
  const after2 = store.load(opened.packetId)
  const heading3 = after2.sheets[after2.sheetOrder[0]].blocks.find((b) => b.id === heading.id)
  const body3 = (heading3.body ?? []).map((n) => n.v ?? '').join('')
  assert.equal(body3, 'Frisch gesetzt')
})

test('Wave-7 P2-5: sheet ops, undo/redo, annotate-edit/remove emit onGalleyAction', async () => {
  const ws = join(tmpRoot, 'emit')
  const emitted = []
  _resetGalleyWorkspaceForTests()
  const { store, root, cwd } = getStoreForCwd(ws)

  const dispatch = createGalleyHttpDispatcher({
    getDepsForCwd: async () => ({ deps: { store, cwd }, root, cwd }),
    onGalleyAction: (ev) => emitted.push(ev),
  })

  const server = createServer((req, res) => {
    void dispatch(req, res).then((handled) => {
      if (!handled && !res.headersSent) {
        res.writeHead(404)
        res.end()
      }
    })
  })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const base = `http://127.0.0.1:${server.address().port}`
  const post = async (body) => {
    const resp = await fetch(`${base}/api/galley/edit`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ cwd: ws, ...body }),
    })
    return { status: resp.status, json: await resp.json() }
  }

  try {
    const opened = await post({ op: 'open', template: 'generic', title: 'Emit Mappe', origin: 'human' })
    assert.equal(opened.status, 200)
    const pid = opened.json.packetId

    const renamed = await post({ op: 'packet-rename', packetId: pid, title: 'Renamed' })
    assert.equal(renamed.status, 200)
    assert.ok(emitted.some((e) => e.kind === 'packet-updated' && e.title === 'Renamed'))

    const review = await post({ op: 'packet-set-review-mode', packetId: pid, reviewMode: 'review' })
    assert.equal(review.status, 200)
    assert.ok(emitted.some((e) => e.kind === 'review-mode-updated' && e.reviewMode === 'review'))
    await post({ op: 'packet-set-review-mode', packetId: pid, reviewMode: 'auto' })

    const insert = await post({
      op: 'insert',
      packetId: pid,
      sheetId: 's1',
      block: { type: 'prose', body: 'Hello' },
      origin: 'human',
    })
    assert.equal(insert.status, 200)
    const blockId = insert.json.block?.id
    assert.ok(blockId)

    const sheetAdd = await post({ op: 'sheet-add', packetId: pid, title: 'Seite 2' })
    assert.equal(sheetAdd.status, 200)
    assert.ok(emitted.some((e) => e.kind === 'sheet-updated' && e.op === 'sheet-add'))

    const ann = await post({
      op: 'annotate-add',
      packetId: pid,
      blockId,
      body: 'note',
    })
    assert.equal(ann.status, 200)
    const annId = ann.json.created?.id
    assert.ok(annId)

    const annEdit = await post({
      op: 'annotate-edit',
      packetId: pid,
      blockId,
      annotationId: annId,
      body: 'edited note',
    })
    assert.equal(annEdit.status, 200)
    assert.ok(emitted.some((e) => e.kind === 'annotation-edited'))

    const annRm = await post({
      op: 'annotate-remove',
      packetId: pid,
      blockId,
      annotationId: annId,
    })
    assert.equal(annRm.status, 200)
    assert.ok(emitted.some((e) => e.kind === 'annotation-removed'))

    const undo = await post({ op: 'undo', packetId: pid })
    assert.equal(undo.status, 200)
    const hist = emitted.filter((e) => e.kind === 'history-stepped')
    assert.ok(hist.length >= 1)
    assert.equal(typeof hist[0].humanBlockIds, 'string')
    assert.equal(typeof hist[0].agentBlockIds, 'string')
    assert.ok(hist.some((e) => e.op === 'undo'))
  } finally {
    await new Promise((r) => server.close(r))
  }
})
