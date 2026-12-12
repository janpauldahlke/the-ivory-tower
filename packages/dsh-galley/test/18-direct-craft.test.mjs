/**
 * CR-GALLEY-DIRECT-CRAFT — unit tests for:
 *  1. Aspect-aware image auto-rescaling (`computeDefaultImageWidthCm`) + `media-below` height clamp
 *  2. Client-side raster downscale math (`computeDownscaledDimensions`) + Option A presets
 *  3. Between-block hover hairline insertion gaps (`computeInsertGaps`) + `beforeId` / `afterId`
 *  4. `source_text` paper-budget size guard (`SOURCE_TEXT_MAX_CHARS` / `SOURCE_TEXT_MAX_LINES`)
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  SOURCE_TEXT_MAX_CHARS,
  SOURCE_TEXT_MAX_LINES,
  computeDefaultImageWidthCm,
  galleyEditBlock,
  galleyOpen,
  getStoreForCwd,
  validateSourceTextSize,
  GalleyServiceRegistry,
} from '../lib/galley-core.mjs'
import { compileSheet } from '../lib/typst-render.mjs'
import {
  IMAGE_WIDTH_PRESETS_BELOW,
  IMAGE_WIDTH_PRESETS_SIDE,
  MAX_UPLOAD_IMAGE_EDGE_PX,
  computeDownscaledDimensions,
  computeInsertGaps,
} from '../lib/galley-pane.mjs'

function makePngHeaderBytes(widthPx, heightPx) {
  // Minimal valid PNG signature + IHDR chunk with exact big-endian width/height
  const buf = Buffer.alloc(24)
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buf, 0)
  buf.writeUInt32BE(13, 8)
  buf.write('IHDR', 12, 'ascii')
  buf.writeUInt32BE(widthPx, 16)
  buf.writeUInt32BE(heightPx, 20)
  return buf
}

test('CR-GALLEY-DIRECT-CRAFT.1: computeDefaultImageWidthCm scales portraits/squares/landscapes and leaves SVGs & side slots alone', () => {
  // Portrait (e.g. Darwin photo 600x900) -> 6.5 cm
  assert.equal(computeDefaultImageWidthCm(600, 900, 'image/png', 'media-below'), 6.5)
  // Square-ish (800x800) -> 8.5 cm
  assert.equal(computeDefaultImageWidthCm(800, 800, 'image/jpeg', 'media-below'), 8.5)
  // Moderate landscape (1200x800, aspect 1.5) -> 11.5 cm
  assert.equal(computeDefaultImageWidthCm(1200, 800, 'image/png', 'media-below'), 11.5)
  // Wide landscape / banner (1800x900, aspect 2.0) -> undefined (100%)
  assert.equal(computeDefaultImageWidthCm(1800, 900, 'image/png', 'media-below'), undefined)
  // SVG plates stay full-width (undefined)
  assert.equal(computeDefaultImageWidthCm(600, 900, 'image/svg+xml', 'media-below'), undefined)
  // Side slots stay undefined (35% column + 9.5cm vertical clamp)
  assert.equal(computeDefaultImageWidthCm(600, 900, 'image/png', 'media-right'), undefined)
  assert.equal(computeDefaultImageWidthCm(600, 900, 'image/png', 'media-left'), undefined)
})

test('CR-GALLEY-DIRECT-CRAFT.2: Typst media-below clamps un-sized portrait rasters to 11cm while preserving explicit widthCm & SVGs', () => {
  const mkSheet = (widthCm) => ({
    id: 's1',
    title: 'Sheet 1',
    geometry: { paper: 'a4', margin: { top: 2, right: 2.5, bottom: 2, left: 2.5 } },
    blocks: [
      {
        id: 'b1',
        type: 'prose',
        hash: '',
        dependsOn: [],
        slot: {
          mode: 'media-below',
          asset: widthCm
            ? { id: 'a1', path: 'assets/a1.png', alt: 'Darwin', widthCm }
            : { id: 'a1', path: 'assets/a1.png', alt: 'Darwin' },
        },
        body: [{ t: 'text', v: 'Charles Darwin' }],
        origin: 'human',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ],
  })

  // Un-sized portrait raster -> 11cm vertical safety clamp
  const clamped = compileSheet(mkSheet(undefined), {
    a1: { path: 'assets/a1.png', mimeType: 'image/png', widthPx: 600, heightPx: 900 },
  })
  assert.match(clamped.typ, /measure\(img\)\.height > 11cm/)
  assert.match(clamped.typ, /height: 11cm, fit: "contain"/)

  // Explicit widthCm -> honors exact cm width
  const sized = compileSheet(mkSheet(6.5), {
    a1: { path: 'assets/a1.png', mimeType: 'image/png', widthPx: 600, heightPx: 900 },
  })
  assert.match(sized.typ, /#image\("assets\/a1\.png", width: 6\.5cm\)/)

  // Wide landscape raster without widthCm -> 100%
  const wide = compileSheet(mkSheet(undefined), {
    a1: { path: 'assets/a1.png', mimeType: 'image/png', widthPx: 1600, heightPx: 900 },
  })
  assert.match(wide.typ, /#image\("assets\/a1\.png", width: 100%\)/)
})

test('CR-GALLEY-DIRECT-CRAFT.3: stageMedia auto-sets widthCm=6.5 on portrait media-below drops and honors explicit widthCm', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'galley-craft-media-'))
  try {
    const { store } = getStoreForCwd(dir)
    const registry = new GalleyServiceRegistry()
    const opened = await galleyOpen({ store, cwd: dir }, { template: 'generic', title: 'Darwin Test' })
    assert.equal(opened.ok, true)
    const portraitPng = makePngHeaderBytes(600, 900)

    const autoStaged = registry.stageMedia({
      cwd: dir,
      packetId: opened.packetId,
      bytes: portraitPng,
      mimeType: 'image/png',
      title: 'Charles Darwin',
      slotMode: 'media-below',
      insertBlock: true,
      actor: 'human',
    })
    assert.equal(autoStaged.recommendedSlot.asset.widthCm, 6.5)
    const loaded = store.load(opened.packetId)
    assert.equal(loaded.sheets.s1.blocks[0].slot.asset.widthCm, 6.5)

    const explicitStaged = registry.stageMedia({
      cwd: dir,
      packetId: opened.packetId,
      bytes: portraitPng,
      mimeType: 'image/png',
      title: 'Charles Darwin Large',
      slotMode: 'media-below',
      widthCm: 12,
      insertBlock: true,
      actor: 'human',
    })
    assert.equal(explicitStaged.recommendedSlot.asset.widthCm, 12)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('CR-GALLEY-DIRECT-CRAFT.4: computeDownscaledDimensions, Option A presets & computeInsertGaps', () => {
  // Downscale math
  assert.deepEqual(computeDownscaledDimensions(800, 600), { width: 800, height: 600, scaled: false })
  assert.deepEqual(computeDownscaledDimensions(3200, 2400, MAX_UPLOAD_IMAGE_EDGE_PX), {
    width: 1600,
    height: 1200,
    scaled: true,
  })
  assert.deepEqual(computeDownscaledDimensions(2000, 4000, 1600), {
    width: 800,
    height: 1600,
    scaled: true,
  })

  // Option A presets
  assert.deepEqual(
    IMAGE_WIDTH_PRESETS_BELOW.map((p) => p.widthCm),
    [5, 8.5, 12, undefined],
  )
  assert.deepEqual(
    IMAGE_WIDTH_PRESETS_SIDE.map((p) => p.widthCm),
    [4, 5.5, 7, undefined],
  )

  // Between-block insertion gaps
  const bands = [
    { blockId: 'b1', page: 0, yTopPt: 60, yBottomPt: 140 },
    { blockId: 'b2', page: 0, yTopPt: 160, yBottomPt: 260 },
    { blockId: 'b3', page: 0, yTopPt: 280, yBottomPt: 380 },
  ]
  const page1Gaps = computeInsertGaps(bands, 841.89, true)
  assert.equal(page1Gaps.length, 3)
  assert.equal(page1Gaps[0].kind, 'before')
  assert.equal(page1Gaps[0].blockId, 'b1')
  assert.equal(page1Gaps[1].kind, 'after')
  assert.equal(page1Gaps[1].blockId, 'b1')
  assert.equal(page1Gaps[2].kind, 'after')
  assert.equal(page1Gaps[2].blockId, 'b2')

  // Page 2+ omits top 'before' gap to avoid duplicate anchors across pages
  const page2Gaps = computeInsertGaps(bands, 841.89, false)
  assert.equal(page2Gaps.length, 2)
  assert.equal(page2Gaps[0].kind, 'after')
})

test('CR-GALLEY-DIRECT-CRAFT.5: source_text paper-budget guard blocks full-PDF/doc dumps on insert and patch', async () => {
  // Pure validator
  const okCheck = validateSourceTextSize([{ t: 'text', v: 'Short primary source excerpt.' }])
  assert.equal(okCheck.ok, true)

  const hugeChars = 'A'.repeat(SOURCE_TEXT_MAX_CHARS + 50)
  const charFail = validateSourceTextSize([{ t: 'text', v: hugeChars }])
  assert.equal(charFail.ok, false)
  assert.match(charFail.message, /pas-\*/)

  const hugeLines = Array.from({ length: SOURCE_TEXT_MAX_LINES + 5 }, (_, i) => `Line ${i + 1}`).join('\n')
  const lineFail = validateSourceTextSize([{ t: 'text', v: hugeLines }])
  assert.equal(lineFail.ok, false)
  assert.match(lineFail.message, /exceeds worksheet size budget/)

  // End-to-end tool enforcement (insert & patch)
  const dir = mkdtempSync(join(tmpdir(), 'galley-craft-guard-'))
  try {
    const { store } = getStoreForCwd(dir)
    const deps = { store, cwd: dir }
    const opened = await galleyOpen(deps, {
      template: 'generic',
      title: 'Guard Test',
      blocks: [{ type: 'source_text', title: 'Excerpt', body: 'Initial valid quote.' }],
    })
    assert.equal(opened.ok, true)

    const insBlocked = await galleyEditBlock(deps, {
      packetId: opened.packetId,
      op: 'insert',
      block: { type: 'source_text', title: 'Whole PDF', body: hugeChars },
    })
    assert.equal(insBlocked.ok, false)
    assert.equal(insBlocked.code, 'GALLEY_INVALID_PARAMS')
    assert.match(insBlocked.message, /pas-\*/)

    const b1Id = store.load(opened.packetId).sheets.s1.blocks[0].id
    const patchBlocked = await galleyEditBlock(deps, {
      packetId: opened.packetId,
      op: 'patch',
      blockId: b1Id,
      patch: { body: hugeLines },
    })
    assert.equal(patchBlocked.ok, false)
    assert.equal(patchBlocked.code, 'GALLEY_INVALID_PARAMS')
    assert.match(patchBlocked.message, /exceeds worksheet size budget/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
