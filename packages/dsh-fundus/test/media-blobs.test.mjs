import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BlobStore, sniffMedia, openFundusVault } from '../lib/core.mjs'

function pngBuffer(w, h) {
  // Minimal IHDR-bearing PNG (not a full valid decoder target beyond header sniff)
  const buf = Buffer.alloc(33)
  buf[0] = 0x89
  buf.write('PNG\r\n\x1a\n', 1)
  buf.writeUInt32BE(13, 8) // IHDR length
  buf.write('IHDR', 12)
  buf.writeUInt32BE(w, 16)
  buf.writeUInt32BE(h, 20)
  return buf
}

function gifBuffer(w, h) {
  const buf = Buffer.alloc(10)
  buf.write('GIF89a', 0)
  buf.writeUInt16LE(w, 6)
  buf.writeUInt16LE(h, 8)
  return buf
}

describe('media sniffer', () => {
  it('sniffs PNG/GIF/JPEG/WebP/SVG dimensions', () => {
    const png = sniffMedia(pngBuffer(320, 200))
    assert.equal(png.ok, true)
    assert.equal(png.mimeType, 'image/png')
    assert.equal(png.widthPx, 320)
    assert.equal(png.heightPx, 200)

    const gif = sniffMedia(gifBuffer(11, 22))
    assert.equal(gif.ok, true)
    assert.equal(gif.widthPx, 11)
    assert.equal(gif.heightPx, 22)

    // Minimal JPEG with SOF0
    const jpeg = Buffer.from([
      0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x00, 0x40, 0x00, 0x50, 0x03, 0x01, 0x22, 0x00,
      0xff, 0xd9,
    ])
    const j = sniffMedia(jpeg)
    assert.equal(j.ok, true)
    assert.equal(j.mimeType, 'image/jpeg')
    assert.equal(j.heightPx, 64)
    assert.equal(j.widthPx, 80)

    const webp = Buffer.alloc(30)
    webp.write('RIFF', 0)
    webp.writeUInt32LE(22, 4)
    webp.write('WEBP', 8)
    webp.write('VP8X', 12)
    webp.writeUInt32LE(10, 16)
    // width-1 = 99 => 100, height-1 = 49 => 50
    webp[24] = 99
    webp[25] = 0
    webp[26] = 0
    webp[27] = 49
    webp[28] = 0
    webp[29] = 0
    const w = sniffMedia(webp)
    assert.equal(w.ok, true)
    assert.equal(w.widthPx, 100)
    assert.equal(w.heightPx, 50)

    const svg = sniffMedia(
      Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 80"></svg>'),
    )
    assert.equal(svg.ok, true)
    assert.equal(svg.mimeType, 'image/svg+xml')
    assert.equal(svg.widthPx, 120)
    assert.equal(svg.heightPx, 80)

    const bad = sniffMedia(Buffer.from('not-an-image'))
    assert.equal(bad.ok, false)
    assert.equal(bad.code, 'UNSUPPORTED_MEDIA_TYPE')
  })
})

describe('blob store', () => {
  it('deduplicates by sha256 and rejects traversal', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-b-'))
    try {
      const store = new BlobStore(dir)
      const bytes = Buffer.from('hello-fundus')
      const a = store.putBlob(bytes, 'txt')
      const b = store.putBlob(bytes, 'txt')
      assert.equal(a.sha256, b.sha256)
      assert.equal(a.deduplicated, false)
      assert.equal(b.deduplicated, true)
      assert.ok(store.readBlob(a.relPath))
      assert.equal(store.readBlob('../etc/passwd'), null)
      assert.equal(store.readBlob('/etc/passwd'), null)
      assert.equal(store.readBlob('blobs/sha256/../x'), null)
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('tags media into vault', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-m-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 900 })
    try {
      const img = join(dir, 'map.png')
      writeFileSync(img, pngBuffer(64, 32))
      const res = vault.tagMedia({
        filePath: img,
        title: 'Rhine map',
        caption: 'Historical Rhine course',
        tags: ['map', 'rhine'],
        license: 'PD',
      })
      assert.equal(res.ok, true)
      assert.match(res.sourceId, /^src-[0-9a-f]{12}$/)
      assert.equal(res.widthPx, 64)
      assert.equal(res.heightPx, 32)
      const stats = vault.getStats()
      assert.equal(stats.media, 1)
      assert.equal(stats.sources, 1)
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})
