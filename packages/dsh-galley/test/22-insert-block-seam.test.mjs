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

  it('decodes a real 64x64 VP8 WebP image to a non-blank PNG when a decoder exists, and never emits a blank Resvg PNG when absent', async () => {
    const { normalizeWebpAsset } = await import('../lib/galley-core.mjs')
    const { inflateSync } = await import('node:zlib')
    const realWebpB64 =
      'UklGRs4DAABXRUJQVlA4IMIDAABwGgCdASpAAEAAPlEijEQjoiEXDbVUOAUEtgBpGKC/APwA61qd3M/xA/YD/VdIPpB2w/Yz/AZidxj/Xvuv9wHMT/0v8leAB/AP47/gP8BwgH7M9aT6AHlO/tj8Ff69/7n/h+zHmi39d7Ov5x+PFkH/lvyA9AP7BujMZr/b5wF/nfuO9uP0r/nfYZ/mn+K/NjsQPYA/R4uNsNvEWKYZW3cf6n6Rx+TWtbdlmzMG9e0eR086d7FxwV3GiFMlJRe+/rZc+c63WpVToMd+hC+QWm/Ucjfatt5v+LYP2qsAAP7l2XEjdmJyIOAFrgSugp/0sEJ6r3GqZIO+PlntW94+P3OnI7208EiiCl9mADzLcCEO6uDeT7JlizA2KJO8GPLcEs9GjnOb2C/SVCayd+x74N262vNaZpkbdjx4GE+dvH4Kw9mZeE3/BI2yf8LvnkCI2qDVOHFbs9znLZ8KWuDvpY8nkH91/69//UjAfg5ic0regSIF8MX0tKJCxP8clKx8DIVivMgxMysGrj5H+HGaVbIj72g0x8gRNNgtLylV0O/GbVIZQqa4zXGH75oe8i7ywU8gkUL1+dG4l/uH638/D5m8AFFTJ75tBlitNa+SK9ibI1fRekW2vrHHs2DCfFMB3Sd8vde/IXYTnfli00DhQK6OPVw0FVtfayacf//2LMzI9k//iWZJEiT2pqDP23OXpd0tNFtiTtfcWBEhRK/kyeBb6KfgyF3AKGhNg688I9d/42yT5K+xJ8TIIlIqrh1lffi2QlS8965H7CaZBEg9kEwaM92wccpyxKE3V9VOf+BYp/7fKDkl5qnhPn/1bCLr1wIjbVbx5JwABd6Z5G/qGu/+F+/+lqvuSn1ZPyZPMTXRMm2NdyPfX1vaX5IfOO5xTg/15Pzh2Qi8cNXyzw+jNZLmW5dQWpaYDASgSVcUNJTrSSUJbIYEKHT2/pfNPcx8qetW/tbNswVW2sef2uL9Kb2ZwagHiNXml4K5tnkTpfOwoi7fHQf8hz41BSSM4xZPCCEYBcv5uZ8OvU9MMrtFAMQFUn+jrN0nNXxQTHRPm7YAdzdNvZLv/WQ6Ix+Bc6tFETigGIXq8wSI2FNfZ7eSMWaVQkJubnl/qBLZBXy2nAKfi3uGx5xONEXoTLjuApo5qeuJgf361c9//5bYhryAoH2f2+nPtPdqMF5rWcqNqI1rL9WWzkWnaO72lGfxq4DblFnbi+BBMrPC3LTlV94txeM6n1YFD8pwfZ7ydRqrynJN/mdtw8VEMnh580bDWr51YiWAAA=='
    const webpBytes = Buffer.from(realWebpB64, 'base64')
    assert.ok(webpBytes.length > 128)
    const out = normalizeWebpAsset(webpBytes, 'image/webp')
    assert.equal(out.widthPx, 64)
    assert.equal(out.heightPx, 64)
    if (out.converted) {
      assert.equal(out.mimeType, 'image/png')
      // Extract and inflate PNG IDAT chunks to confirm real non-zero RGB pixels (not a blank canvas)
      const idatParts = []
      let pos = 8
      while (pos + 8 <= out.bytes.length) {
        const len = out.bytes.readUInt32BE(pos)
        const type = out.bytes.toString('ascii', pos + 4, pos + 8)
        if (type === 'IDAT') idatParts.push(out.bytes.subarray(pos + 8, pos + 8 + len))
        pos += 12 + len
      }
      const rawPixels = inflateSync(Buffer.concat(idatParts))
      const nonZeroBytes = rawPixels.reduce((acc, b) => acc + (b !== 0 ? 1 : 0), 0)
      assert.ok(
        nonZeroBytes > 1000,
        `expected decoded PNG to contain real pixel data (>1000 non-zero bytes), got ${nonZeroBytes}`,
      )
    } else {
      // Bare CI runner without sharp/ffmpeg/sips: preserve original WebP bytes rather than blank Resvg PNG
      assert.equal(out.mimeType, 'image/webp')
      assert.equal(Buffer.compare(out.bytes, webpBytes), 0)
    }
  })

  it('insertBlock enforces source_text size budget, validates Inline[] & slot, and supports beforeId/afterId positioning', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'galley-insert-audit-'))
    try {
      const { store } = getStoreForCwd(dir)
      const openRes = await galleyOpen({ store, cwd: dir }, {
        title: 'Insert Audit',
        blocks: [
          { type: 'prose', body: 'First block' },
          { type: 'prose', body: 'Second block' },
        ],
      })
      assert.equal(openRes.ok, true)
      const pid = openRes.packetId
      const reg = new GalleyServiceRegistry()

      // 1. Oversized source_text rejected (MEDIUM-1)
      const huge = reg.insertBlock({
        cwd: dir,
        packetId: pid,
        block: { type: 'source_text', body: 'x'.repeat(8500) },
      })
      assert.equal(huge.ok, false)
      assert.equal(huge.code, 'INVALID_BLOCK')

      // 2. Malformed Inline[] rejected (MEDIUM-1)
      const badInline = reg.insertBlock({
        cwd: dir,
        packetId: pid,
        block: { type: 'prose', body: [{ t: 'bogus', v: 123 }] },
      })
      assert.equal(badInline.ok, false)
      assert.equal(badInline.code, 'INVALID_BLOCK')

      // 3. Invalid slot mode rejected (MEDIUM-1)
      const badSlot = reg.insertBlock({
        cwd: dir,
        packetId: pid,
        block: { type: 'prose', body: 'ok', slot: { mode: 'nonexistent-mode' } },
      })
      assert.equal(badSlot.ok, false)
      assert.equal(badSlot.code, 'INVALID_BLOCK')

      // 4. Positional insert with beforeId lands before b1 (LOW-2)
      const beforeRes = reg.insertBlock({
        cwd: dir,
        packetId: pid,
        beforeId: 'b1',
        block: { type: 'prose', body: 'Inserted before b1' },
      })
      assert.equal(beforeRes.ok, true)
      const ids = store.load(pid).sheets.s1.blocks.map((b) => b.id)
      assert.equal(ids[0], beforeRes.blockId)
      assert.equal(ids[1], 'b1')
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('Clip-04 guard: rejects raw absolute $DSH_HOME/attachments paths in galley_open assets and slot.asset with fundus_stage_media hint', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'galley-clip04-'))
    try {
      const { store } = getStoreForCwd(dir)
      const { galleyEditBlock } = await import('../lib/galley-core.mjs')

      // 1. Raw absolute attachment path in galley_open.assets must be rejected (never stored as 0-byte broken path)
      const badOpen = await galleyOpen({ store, cwd: dir }, {
        title: 'Clip 04 Open',
        assets: [
          {
            id: 'a1',
            path: '/Users/pauline/Library/Application Support/Ivory Tower/dsh-home/attachments/v1/files/ab12cd',
            mimeType: 'image/png',
          },
        ],
      })
      assert.equal(badOpen.ok, false)
      assert.match(badOpen.message, /fundus_stage_media/)

      // 2. Raw absolute path in slot.asset on galley_edit_block insert returns explicit fundus_stage_media hint
      const openRes = await galleyOpen({ store, cwd: dir }, { title: 'Clip 04 Edit' })
      assert.equal(openRes.ok, true)
      const badInsert = await galleyEditBlock({ store, cwd: dir }, {
        packetId: openRes.packetId,
        sheetId: 's1',
        op: 'insert',
        block: {
          type: 'prose',
          body: 'Photo',
          slot: {
            mode: 'media-below',
            asset: {
              id: 'img-raw',
              path: '$DSH_HOME/attachments/v1/files/deadbeef',
              alt: 'Photo',
            },
          },
        },
      })
      assert.equal(badInsert.ok, false)
      assert.match(badInsert.message, /fundus_stage_media/)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
