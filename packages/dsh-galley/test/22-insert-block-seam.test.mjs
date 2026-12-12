/**
 * dsh-galley — Slice D.2: `ctx.galley.insertBlock` seam gate.
 *
 * Verifies:
 *  1. Returns structured `{ ok: false, code: 'NO_ACTIVE_PACKET' }` when no packet is open.
 *  2. Resolves target packet (explicit packetId -> session-sticky -> store active packet).
 *  3. Appends a `source_text` block with verbatim `provenance`, `origin: 'human'`, bumps `rev`,
 *     and emits the `onGalleyAction` (`ivory:galley-action`) audit hook.
 *  4. Rejects invalid block types / invalid provenance cleanly with `INVALID_BLOCK`.
 */
import { describe, it, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  GalleyServiceRegistry,
  galleyOpen,
  getStoreForCwd,
  _resetGalleyWorkspaceForTests,
} from '../lib/galley-core.mjs'

let wsRoot

before(() => {
  _resetGalleyWorkspaceForTests()
  wsRoot = mkdtempSync(join(tmpdir(), 'galley-insert-block-'))
})

after(() => {
  _resetGalleyWorkspaceForTests()
  rmSync(wsRoot, { recursive: true, force: true })
})

describe('ctx.galley.insertBlock seam (Slice D.2)', () => {
  it('returns structured NO_ACTIVE_PACKET when no document is open', () => {
    const cwd = join(wsRoot, 'empty-ws')
    const registry = new GalleyServiceRegistry()
    const svc = registry.toCordisService()

    const res = svc.insertBlock({
      cwd,
      sessionId: 'sess-empty',
      actor: 'human',
      block: {
        type: 'source_text',
        title: 'Exhibit A',
        body: 'Verbatim quote text.',
        provenance: {
          sourceId: 'pas-0123456789ab',
          quoteSha256: 'a'.repeat(64),
          citation: 'Smith v. Jones (2024)',
          locator: 'p. 12',
        },
      },
    })

    assert.equal(res.ok, false)
    assert.equal(res.code, 'NO_ACTIVE_PACKET')
  })

  it('appends a human source_text block with verbatim provenance, bumps rev, and emits audit hook', async () => {
    const cwd = join(wsRoot, 'active-ws')
    const { store } = getStoreForCwd(cwd)
    const registry = new GalleyServiceRegistry()
    const auditEvents = []
    const svc = registry.toCordisService({
      onGalleyAction: (ev) => auditEvents.push(ev),
    })

    const opened = await galleyOpen(
      {
        store,
        cwd,
        registry,
        render: async () => ({ ok: true, pages: 1, svgs: ['<svg/>'], overflowLinesOnLastPage: 0 }),
      },
      {
        title: 'Research Brief',
        template: 'generic',
      },
    )
    assert.equal(opened.ok, true)
    const pid = opened.packetId
    const initialRev = store.load(pid).rev

    // Bind session-sticky packet
    svc.setSessionPacketId(cwd, 'sess-human-1', pid)

    const quoteBody = 'Article 1: All evidence must be verified against the primary source.'
    const quoteSha256 = 'b'.repeat(64)
    const res = svc.insertBlock({
      cwd,
      sessionId: 'sess-human-1',
      actor: 'human',
      block: {
        type: 'source_text',
        title: 'Primary Charter',
        body: quoteBody,
        provenance: {
          sourceId: 'pas-abcdef012345',
          quoteSha256,
          citation: 'Charter (1948)',
          locator: '§1 ¶1',
        },
      },
    })

    assert.equal(res.ok, true)
    assert.equal(res.packetId, pid)
    assert.equal(res.sheetId, 's1')
    assert.ok(res.blockId.startsWith('b'))
    assert.equal(res.rev, initialRev + 1)

    // Reload packet from disk and verify block fields & origin
    const reloaded = store.load(pid)
    assert.equal(reloaded.rev, initialRev + 1)
    const inserted = reloaded.sheets.s1.blocks.find((b) => b.id === res.blockId)
    assert.ok(inserted)
    assert.equal(inserted.type, 'source_text')
    assert.equal(inserted.origin, 'human')
    assert.equal(inserted.title, 'Primary Charter')
    assert.deepEqual(inserted.provenance, {
      sourceId: 'pas-abcdef012345',
      quoteSha256,
      citation: 'Charter (1948)',
      locator: '§1 ¶1',
    })
    assert.equal(
      inserted.body.map((n) => (n.t === 'text' ? n.v : '')).join(''),
      quoteBody,
    )

    // Verify Morgue / compliance audit hook fired
    assert.equal(auditEvents.length, 1)
    assert.equal(auditEvents[0].kind, 'block-committed')
    assert.equal(auditEvents[0].actor, 'human')
    assert.equal(auditEvents[0].op, 'insert')
    assert.equal(auditEvents[0].packetId, pid)
    assert.equal(auditEvents[0].sheetId, 's1')
    assert.equal(auditEvents[0].blockId, res.blockId)
    assert.equal(auditEvents[0].rev, initialRev + 1)
    assert.equal(auditEvents[0].sessionId, 'sess-human-1')

    // Falls back to store active packet when an unbound sessionId is passed
    const fallbackRes = svc.insertBlock({
      cwd,
      sessionId: 'sess-other-unbound',
      actor: 'human',
      block: {
        type: 'prose',
        body: 'Follow-up note.',
      },
    })
    assert.equal(fallbackRes.ok, true)
    assert.equal(fallbackRes.packetId, pid)
    assert.equal(fallbackRes.rev, initialRev + 2)
  })

  it('rejects invalid block types and invalid provenance with INVALID_BLOCK', () => {
    const cwd = join(wsRoot, 'active-ws')
    const registry = new GalleyServiceRegistry()
    const svc = registry.toCordisService()

    const badType = svc.insertBlock({
      cwd,
      block: { type: 'nonexistent_type', body: 'x' },
    })
    assert.equal(badType.ok, false)
    assert.equal(badType.code, 'INVALID_BLOCK')

    const badProv = svc.insertBlock({
      cwd,
      block: { type: 'source_text', body: 'x', provenance: { sourceId: '   ' } },
    })
    assert.equal(badProv.ok, false)
    assert.equal(badProv.code, 'INVALID_BLOCK')
  })

  it('ships inline Fundus Spotlight quick-picker + Open full Library link inside client bundle', async () => {
    const { readFileSync, existsSync } = await import('node:fs')
    const { dirname } = await import('node:path')
    const { fileURLToPath } = await import('node:url')
    const pkgRoot = join(dirname(fileURLToPath(import.meta.url)), '..')
    const clientJs = readFileSync(join(pkgRoot, 'lib', 'client.js'), 'utf8')
    assert.equal(existsSync(join(pkgRoot, 'lib', 'client.css')), false)
    assert.ok(clientJs.includes('galley-paper-from-fundus-btn'))
    assert.ok(clientJs.includes('galley-fundus-spotlight'))
    assert.ok(clientJs.includes('galley-spotlight-open-fundus'))
    assert.ok(clientJs.includes('/api/fundus/library'))
    assert.ok(clientJs.includes('insert_passage'))
  })
})
