/**
 * Wave-7 security & macOS parser fixes (P1-5, P2-1, P2-2b, P2-7, P3-10).
 */
import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { deflateRawSync, deflateSync } from 'node:zlib'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  decodeXmlEntities,
  extractDocxMarkdown,
  extractOdtMarkdown,
  extractPdfText,
  FundusZipGuardError,
  inflateZipEntry,
  openFundusVault,
  parseZipEntries,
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

function buildZip(files, { method = 8, declareUncompressed } = {}) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const [name, raw] of Object.entries(files)) {
    const data = Buffer.isBuffer(raw) ? raw : Buffer.from(String(raw), 'utf8')
    const nameBuf = Buffer.from(name, 'utf8')
    const compressed = method === 0 ? data : deflateRawSync(data)
    const crc = crc32(data)
    const declared =
      typeof declareUncompressed === 'number' ? declareUncompressed : data.length
    const local = Buffer.concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(method),
      u16(0),
      u16(0),
      u32(crc),
      u32(compressed.length),
      u32(declared),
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
      u32(declared),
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

function buildIndirectLengthPdf(phrase) {
  const contentStream = `BT /F1 12 Tf 72 720 Td (${phrase}) Tj ET`
  const compressed = deflateSync(Buffer.from(contentStream, 'utf8'))
  // Quartz/LibreOffice style: /Length 5 0 R with object 5 holding the integer.
  const head = Buffer.from(
    `%PDF-1.4
1 0 obj
<< /Type /Catalog /Pages 2 0 R >>
endobj
2 0 obj
<< /Type /Pages /Kids [3 0 R] /Count 1 >>
endobj
3 0 obj
<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 6 0 R >> >> >>
endobj
4 0 obj
<< /Length 15 0 R /Filter /FlateDecode >>
stream
`,
    'utf8',
  )
  const mid = Buffer.concat([
    compressed,
    Buffer.from(`\nendstream\nendobj\n15 0 obj\n${compressed.length}\nendobj\n`, 'utf8'),
  ])
  const font = Buffer.from(
    `6 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
`,
    'utf8',
  )
  const body = Buffer.concat([head, mid, font])
  const xrefOffset = body.length
  const xref = Buffer.from(
    `xref
0 7
0000000000 65535 f 
trailer
<< /Size 7 /Root 1 0 R >>
startxref
${xrefOffset}
%%EOF
`,
    'utf8',
  )
  return Buffer.concat([body, xref])
}

describe('W7 — security & macOS parser fixes', () => {
  it('P1-5: extracts FlateDecode PDF with indirect /Length N Gen R', () => {
    const phrase = 'Quartz indirect Length stream text layer content!'
    const text = extractPdfText(new Uint8Array(buildIndirectLengthPdf(phrase)))
    assert.match(text, /Quartz indirect Length stream/)
  })

  it('P2-1: rejects 100-byte-declared ~40 MB zip bomb via maxOutputLength', () => {
    const payload = Buffer.alloc(40 * 1024 * 1024, 0x41)
    const zip = buildZip({ 'word/document.xml': payload }, { method: 8, declareUncompressed: 100 })
    const entries = parseZipEntries(new Uint8Array(zip))
    const entry = entries.find((e) => e.name === 'word/document.xml')
    assert.ok(entry)
    assert.equal(entry.uncompressedSize, 100)
    assert.throws(
      () => inflateZipEntry(entry, 64 * 1024 * 1024),
      (err) => err instanceof FundusZipGuardError && err.code === 'ZIP_BOMB_SIZE',
    )
    assert.throws(
      () => extractDocxMarkdown(new Uint8Array(zip)),
      (err) => err instanceof FundusZipGuardError && err.code === 'ZIP_BOMB_SIZE',
    )
  })

  it('P3-10: safe XML codepoints + ODT text:c clamp', () => {
    assert.equal(decodeXmlEntities('x&#x110000;y'), 'xy')
    assert.equal(decodeXmlEntities('a&#xD800;b'), 'ab')
    assert.equal(decodeXmlEntities('ok&#65;'), 'okA')

    const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:opencument:xmlns:office:1.0"
  xmlns:text="urn:oasis:names:opencument:xmlns:text:1.0">
  <office:body><office:text>
    <text:p>Hi<text:s text:c="20000000"/>there</text:p>
  </office:text></office:body>
</office:document-content>`
    const zip = buildZip({
      mimetype: 'application/vnd.oasis.opendocument.text',
      'content.xml': contentXml,
    })
    const md = extractOdtMarkdown(new Uint8Array(zip))
    assert.match(md, /^Hi {256}there$/m)
    assert.ok(!md.includes(' '.repeat(300)))
  })

  it('P2-7: preserves outer DOCX rows when a cell nests a table', () => {
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:tbl>
      <w:tr>
        <w:tc>
          <w:p><w:r><w:t>OuterA</w:t></w:r></w:p>
          <w:tbl>
            <w:tr>
              <w:tc><w:p><w:r><w:t>InnerX</w:t></w:r></w:p></w:tc>
            </w:tr>
          </w:tbl>
        </w:tc>
        <w:tc><w:p><w:r><w:t>OuterB</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>OuterC</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>OuterD</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
  </w:body>
</w:document>`
    const zip = buildZip({
      '[Content_Types].xml':
        '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>',
      'word/document.xml': documentXml,
    })
    const md = extractDocxMarkdown(new Uint8Array(zip))
    assert.match(md, /OuterA/)
    assert.match(md, /OuterB/)
    assert.match(md, /OuterC/)
    assert.match(md, /OuterD/)
    assert.match(md, /InnerX/)
  })

  it('P2-7: 8,000-paragraph DOCX extracts in under 500 ms', () => {
    const paras = []
    for (let i = 0; i < 8000; i += 1) {
      paras.push(`<w:p><w:r><w:t>Paragraph ${i} content here.</w:t></w:r></w:p>`)
    }
    const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    ${paras.join('\n')}
  </w:body>
</w:document>`
    const zip = buildZip({
      '[Content_Types].xml':
        '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>',
      'word/document.xml': documentXml,
    })
    const t0 = Date.now()
    const md = extractDocxMarkdown(new Uint8Array(zip))
    const elapsed = Date.now() - t0
    assert.match(md, /Paragraph 0 content here/)
    assert.match(md, /Paragraph 7999 content here/)
    assert.ok(elapsed < 500, `expected <500ms, got ${elapsed}ms`)
  })

  it('P2-2b: admitAttachment denies $DSH_HOME/.env and sha256 mismatches', () => {
    const dshHome = mkdtempSync(join(tmpdir(), 'fundus-w7-dsh-'))
    const attachDir = join(dshHome, 'attachments', 'v1', 'aa')
    mkdirSync(attachDir, { recursive: true })
    const secretPath = join(dshHome, '.env')
    writeFileSync(secretPath, 'OPENAI_API_KEY=sk-secret\n')
    const goodPath = join(attachDir, 'note.txt')
    const body = Buffer.from('Verbatim attachment for hash check.\n', 'utf8')
    writeFileSync(goodPath, body)
    const digest = createHash('sha256').update(body).digest('hex')

    const prev = process.env.DSH_HOME
    process.env.DSH_HOME = dshHome
    const vaultDir = mkdtempSync(join(tmpdir(), 'fundus-w7-vault-'))
    const vault = openFundusVault({ enabled: true, vaultDir, maxPassageChars: 900 })
    try {
      const denied = vault.admitAttachment({
        attachmentId: 'att-env',
        kind: 'file',
        filename: '.env',
        hostPath: secretPath,
        cwd: vaultDir,
      })
      assert.equal(denied.ok, false)
      assert.equal(denied.code, 'FUNDUS_ATTACHMENT_PATH_DENIED')

      const mismatch = vault.admitAttachment({
        attachmentId: '0'.repeat(64),
        kind: 'file',
        filename: 'note.txt',
        hostPath: goodPath,
        cwd: vaultDir,
      })
      assert.equal(mismatch.ok, false)
      assert.equal(mismatch.code, 'FUNDUS_ATTACHMENT_HASH_MISMATCH')

      const ok = vault.admitAttachment({
        attachmentId: digest,
        kind: 'file',
        filename: 'note.txt',
        hostPath: goodPath,
        cwd: vaultDir,
      })
      assert.equal(ok.ok, true)
      assert.equal(ok.sha256, digest)
    } finally {
      vault.close()
      rmSync(vaultDir, { recursive: true, force: true })
      if (prev === undefined) delete process.env.DSH_HOME
      else process.env.DSH_HOME = prev
      rmSync(dshHome, { recursive: true, force: true })
    }
  })
})
