import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  createGalleyHttpDispatcher,
  galleyEditBlock,
  getStoreForCwd,
  _resetGalleyWorkspaceForTests,
} from '../lib/galley-core.mjs'

describe('dsh-galley — human UI compliance seam (onGalleyAction -> dsh-morgue)', () => {
  it('emits structured human compliance events for open, edit, proposal decide, annotation & export', async () => {
    const tmp = mkdtempSync(join(tmpdir(), 'galley-morgue-seam-'))
    const emitted = []
    _resetGalleyWorkspaceForTests()

    const dispatch = createGalleyHttpDispatcher({
      getDepsForCwd: async (cwdParam) => {
        const { store, root, cwd } = getStoreForCwd(cwdParam || tmp)
        return { deps: { store, cwd }, root, cwd }
      },
      onGalleyAction: (ev) => {
        emitted.push(ev)
      },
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
    const baseUrl = `http://127.0.0.1:${server.address().port}`

    const postJson = async (path, body) => {
      const resp = await fetch(`${baseUrl}${path}`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      })
      return { status: resp.status, json: await resp.json() }
    }

    try {
      // 1. Human opens a new packet via UI
      const openRes = await postJson('/api/galley/edit', {
        cwd: tmp,
        sessionId: 's-ui',
        op: 'open',
        template: 'generic',
        title: 'Lektorat-Probe',
      })
      assert.equal(openRes.status, 200)
      const pid = openRes.json.packetId

      // 2. Human inserts a block via UI
      const insRes = await postJson('/api/galley/edit', {
        cwd: tmp,
        sessionId: 's-ui',
        packetId: pid,
        op: 'insert',
        block: { type: 'prose', body: 'Menschlicher Absatz.' },
      })
      assert.equal(insRes.status, 200)
      const blockId = insRes.json.block.id

      // 3. Agent stages 2 proposals on human block
      const { store } = getStoreForCwd(tmp)
      const prop1 = await galleyEditBlock(
        { store, cwd: tmp },
        { packetId: pid, op: 'patch', origin: 'agent', blockId, patch: { body: 'KI-Vorschlag 1' } },
      )
      const prop2 = await galleyEditBlock(
        { store, cwd: tmp },
        { packetId: pid, op: 'patch', origin: 'agent', blockId, patch: { body: 'KI-Vorschlag 2' } },
      )
      assert.ok(prop1.ok && prop1.proposal)
      assert.ok(prop2.ok && prop2.proposal)

      // 4. Human rejects prop1 and accepts prop2 via `/api/galley/proposal/:id/decide`
      const rejRes = await postJson(`/api/galley/proposal/${prop1.proposal.id}/decide`, {
        cwd: tmp,
        sessionId: 's-ui',
        packetId: pid,
        action: 'reject',
      })
      assert.equal(rejRes.status, 200)

      const accRes = await postJson(`/api/galley/proposal/${prop2.proposal.id}/decide`, {
        cwd: tmp,
        sessionId: 's-ui',
        packetId: pid,
        action: 'accept',
      })
      assert.equal(accRes.status, 200)

      // 5. Human adds & resolves margin annotation + updates colophon + exports Markdown
      const annAdd = await postJson('/api/galley/edit', {
        cwd: tmp,
        sessionId: 's-ui',
        packetId: pid,
        op: 'annotate-add',
        blockId,
        body: 'Quelle geprüft.',
      })
      assert.equal(annAdd.status, 200)

      const annApprove = await postJson('/api/galley/edit', {
        cwd: tmp,
        sessionId: 's-ui',
        packetId: pid,
        op: 'annotate-resolve',
        blockId,
        annotationId: annAdd.json.created.id,
      })
      assert.equal(annApprove.status, 200)

      const colRes = await postJson('/api/galley/edit', {
        cwd: tmp,
        sessionId: 's-ui',
        packetId: pid,
        op: 'packet-set-colophon',
        colophon: 'eu-ai-reviewed',
      })
      assert.equal(colRes.status, 200)

      const expRes = await postJson('/api/galley/export', {
        cwd: tmp,
        sessionId: 's-ui',
        packetId: pid,
        format: 'md',
      })
      assert.equal(expRes.status, 200)

      assert.deepStrictEqual(
        emitted.map((e) => e.kind),
        [
          'packet-opened',
          'block-committed',
          'proposal-rejected',
          'proposal-accepted',
          'annotation-added',
          'annotation-approved',
          'colophon-updated',
          'document-exported',
        ],
      )
    } finally {
      await new Promise((r) => server.close(r))
      rmSync(tmp, { recursive: true, force: true })
    }
  })
})
