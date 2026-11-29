import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync, deflateSync } from 'node:zlib'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  openFundusVault,
  resolveUserPath,
  isAttachmentStorePath,
} from '../lib/core.mjs'

function crc32(buf) {
  let c = ~0
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i]
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? (0xedb88320 ^ (c >>> 1)) : c >>> 1
    }
  }
  return ~c >>> 0
}

function u16(n) {
  const b = Buffer.alloc(2)
  b.writeUInt16LE(n, 0)
  return b
}

function u32(n) {
  const b = Buffer.alloc(4)
  b.writeUInt32LE(n >>> 0, 0)
  return b
}

function buildZip(files, { method = 8 } = {}) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const [name, raw] of Object.entries(files)) {
    const data = Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), 'utf8')
    const nameBuf = Buffer.from(name, 'utf8')
    const compressed = method === 0 ? data : deflateRawSync(data)
    const crc = crc32(data)
    const local = Buffer.concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(method),
      u16(0),
      u16(0),
      u32(crc),
      u32(compressed.length),
      u32(data.length),
      u16(nameBuf.length),
      u16(0),
      nameBuf,
      compressed,
    ])
    const central = Buffer.concat([
      u32(0x02014b50),
      u16(20),
      u16(20),
      u16(0),
      u16(method),
      u16(0),
      u16(0),
      u32(crc),
      u32(compressed.length),
      u32(data.length),
      u16(nameBuf.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      nameBuf,
    ])
    locals.push(local)
    centrals.push(central)
    offset += local.length
  }
  const cd = Buffer.concat(centrals)
  const eocd = Buffer.concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(centrals.length),
    u16(centrals.length),
    u32(cd.length),
    u32(offset),
    u16(0),
  ])
  return Buffer.concat([...locals, cd, eocd])
}

function buildDocxZip() {
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p><w:r><w:t>Attachment Docx Passage Alpha</w:t></w:r></w:p>
  </w:body>
</w:document>`
  return buildZip({
    '[Content_Types].xml':
      '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>',
    'word/document.xml': documentXml,
  })
}

function buildTextLayerPdf(phrase) {
  const streamBody = Buffer.from(
    `BT /F1 12 Tf 100 700 Td (${phrase}) Tj ET`,
    'utf8',
  )
  const compressed = deflateSync(streamBody)
  return Buffer.concat([
    Buffer.from(
      `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>
endobj
4 0 obj
<< /Length ${compressed.length} /Filter /FlateDecode >>
stream
`,
      'utf8',
    ),
    compressed,
    Buffer.from(
      `
endstream
endobj
5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
trailer
<< /Size 6 /Root 1 0 R >>
%%EOF
`,
      'utf8',
    ),
  ])
}

function buildScanOnlyPdf() {
  const compressed = deflateSync(Buffer.from('fake-image-bytes-without-text-ops', 'utf8'))
  return Buffer.concat([
    Buffer.from(
      `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R >>
endobj
4 0 obj
<< /Length ${compressed.length} /Filter /FlateDecode >>
stream
`,
      'utf8',
    ),
    compressed,
    Buffer.from(
      `
endstream
endobj
trailer
<< /Size 5 /Root 1 0 R >>
%%EOF
`,
      'utf8',
    ),
  ])
}

function pngBuffer(w, h) {
  const buf = Buffer.alloc(33)
  buf[0] = 0x89
  buf.write('PNG\r\n\x1a\n', 1)
  buf.writeUInt32BE(13, 8)
  buf.write('IHDR', 12)
  buf.writeUInt32BE(w, 16)
  buf.writeUInt32BE(h, 20)
  return buf
}

describe('W5-5 — Fundus admitAttachment (chat attachment admission)', () => {
  it('admits .docx / .pdf / extensionless image with dsh-attachment:// provenance + chat-attachment tag; idempotent on repeat', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-w5-5-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 900 })
    try {
      const docxPath = join(dir, 'brief.docx')
      writeFileSync(docxPath, buildDocxZip())
      const docx1 = vault.admitAttachment({
        attachmentId: 'att-docx-1',
        kind: 'file',
        filename: 'brief.docx',
        hostPath: docxPath,
        cwd: dir,
        allowWorkspacePath: true,
      })
      assert.equal(docx1.ok, true)
      assert.equal(docx1.sourceKind, 'docx')
      assert.ok(docx1.sourceId?.startsWith('src-'))
      assert.ok((docx1.passageCount ?? 0) >= 1)
      assert.equal(docx1.deduplicated, false)

      const docxRead = vault.read({ id: docx1.sourceId, includePassages: true })
      assert.equal(docxRead.ok, true)
      assert.match(String(docxRead.originUrl ?? ''), /^dsh-attachment:\/\/att-docx-1\//)
      assert.ok(
        (docxRead.tags ?? []).includes('chat-attachment'),
        'docx must carry chat-attachment tag',
      )

      const docx2 = vault.admitAttachment({
        attachmentId: 'att-docx-1',
        kind: 'file',
        filename: 'brief.docx',
        hostPath: docxPath,
        cwd: dir,
        allowWorkspacePath: true,
      })
      assert.equal(docx2.ok, true)
      assert.equal(docx2.sourceId, docx1.sourceId)
      assert.equal(docx2.deduplicated, true)

      const pdfPath = join(dir, 'notes.pdf')
      writeFileSync(pdfPath, buildTextLayerPdf('Selectable PDF attachment text layer content here.'))
      const pdf1 = vault.admitAttachment({
        attachmentId: 'att-pdf-1',
        kind: 'file',
        filename: 'notes.pdf',
        hostPath: pdfPath,
        cwd: dir,
        allowWorkspacePath: true,
      })
      assert.equal(pdf1.ok, true)
      assert.equal(pdf1.sourceKind, 'pdf')
      assert.ok((pdf1.passageCount ?? 0) >= 1)

      // Extensionless normalized image object (dsh-attachment-local objects/<aa>/<sha256>)
      const objDir = join(dir, 'objects', 'ab')
      mkdirSync(objDir, { recursive: true })
      const shaName = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789'
      const imgPath = join(objDir, shaName)
      writeFileSync(imgPath, pngBuffer(64, 48))
      const img1 = vault.admitAttachment({
        attachmentId: 'att-img-1',
        kind: 'image',
        filename: 'diagram',
        hostPath: imgPath,
        mediaType: 'image/png',
        cwd: dir,
        allowWorkspacePath: true,
      })
      assert.equal(img1.ok, true)
      assert.equal(img1.sourceKind, 'media')
      assert.ok(img1.sourceId?.startsWith('src-'))
      const imgRead = vault.read({ id: img1.sourceId })
      assert.equal(imgRead.ok, true)
      assert.match(String(imgRead.originUrl ?? ''), /^dsh-attachment:\/\/att-img-1\//)
      assert.ok((imgRead.tags ?? []).includes('chat-attachment'))
      assert.match(String(imgRead.originUrl ?? ''), /\.png/)

      const img2 = vault.admitAttachment({
        attachmentId: 'att-img-1',
        kind: 'image',
        filename: 'diagram',
        hostPath: imgPath,
        mediaType: 'image/png',
        cwd: dir,
        allowWorkspacePath: true,
      })
      assert.equal(img2.ok, true)
      assert.equal(img2.deduplicated, true)
      assert.equal(img2.sourceId, img1.sourceId)
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('returns FUNDUS_PDF_NO_TEXT_LAYER for scan-only PDF without throwing', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-w5-5-scan-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 900 })
    try {
      const scanPath = join(dir, 'scan.pdf')
      writeFileSync(scanPath, buildScanOnlyPdf())
      const res = vault.admitAttachment({
        attachmentId: 'att-scan-1',
        kind: 'file',
        filename: 'scan.pdf',
        hostPath: scanPath,
        cwd: dir,
        allowWorkspacePath: true,
      })
      assert.equal(res.ok, false)
      assert.equal(res.code, 'FUNDUS_PDF_NO_TEXT_LAYER')
      assert.equal(res.attachmentId, 'att-scan-1')
      assert.equal(res.filename, 'scan.pdf')
      assert.ok(typeof res.message === 'string' && res.message.length > 0)
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })

  it('resolves $DSH_HOME/attachments/v1 paths cleanly for fundus_ingest', () => {
    const dshHome = mkdtempSync(join(tmpdir(), 'fundus-dsh-home-'))
    const attachDir = join(dshHome, 'attachments', 'v1', 'aa')
    mkdirSync(attachDir, { recursive: true })
    const filePath = join(attachDir, 'note.txt')
    writeFileSync(filePath, 'Verbatim attachment copy for fundus_ingest.\n')

    const prev = process.env.DSH_HOME
    process.env.DSH_HOME = dshHome
    try {
      const expanded = resolveUserPath('$DSH_HOME/attachments/v1/aa/note.txt')
      assert.equal(expanded, filePath)
      assert.equal(isAttachmentStorePath(expanded), true)
      assert.equal(readFileSync(expanded, 'utf8').includes('Verbatim attachment'), true)

      const vaultDir = mkdtempSync(join(tmpdir(), 'fundus-w5-5-ingest-'))
      const vault = openFundusVault({ enabled: true, vaultDir, maxPassageChars: 900 })
      try {
        const res = vault.ingestFile('$DSH_HOME/attachments/v1/aa/note.txt', {
          tags: ['chat-attachment'],
          originUrl: 'dsh-attachment://att-x/note.txt',
        })
        assert.equal(res.ok, true)
        assert.ok(res.sourceId?.startsWith('src-'))
      } finally {
        vault.close()
        rmSync(vaultDir, { recursive: true, force: true })
      }
    } finally {
      if (prev === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = prev
      rmSync(dshHome, { recursive: true, force: true })
    }
  })
})
