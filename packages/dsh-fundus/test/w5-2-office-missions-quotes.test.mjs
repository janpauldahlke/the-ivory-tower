import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { deflateRawSync, deflateSync } from 'node:zlib'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  decodeXmlEntities,
  extractDocxMarkdown,
  extractOdtMarkdown,
  extractPdfText,
  FundusPdfNoTextLayerError,
  FundusZipGuardError,
  listUnimportedMissions,
  openFundusVault,
  parseZipEntries,
  resolveMissionsRoot,
} from '../lib/core.mjs'

/** CRC-32 (ISO 3309) for ZIP local/central headers. */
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

/** Build a minimal ZIP (store or deflate) from name→utf8/buffer map. */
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
    <w:p>
      <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
      <w:r><w:t>Kinderarbeit in Preußen</w:t></w:r>
    </w:p>
    <w:p>
      <w:pPr><w:pStyle w:val="berschrift2"/></w:pPr>
      <w:r><w:t>Fabrikinspektion 1839</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>Die Inspektoren meldeten &quot;zwölf Stunden&quot; täglich &amp; mehr.</w:t></w:r>
      <w:r><w:tab/></w:r>
      <w:r><w:t>Siehe &#65;&#x42;.</w:t></w:r>
      <w:r><w:br/></w:r>
      <w:r><w:t>Zweite Zeile.</w:t></w:r>
    </w:p>
    <w:tbl>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Ort</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>Jahr</w:t></w:r></w:p></w:tc>
      </w:tr>
      <w:tr>
        <w:tc><w:p><w:r><w:t>Schlesien</w:t></w:r></w:p></w:tc>
        <w:tc><w:p><w:r><w:t>1839</w:t></w:r></w:p></w:tc>
      </w:tr>
    </w:tbl>
    <w:sectPr/>
  </w:body>
</w:document>`
  return buildZip({
    '[Content_Types].xml':
      '<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"></Types>',
    'word/document.xml': documentXml,
  })
}

function buildOdtZip() {
  const contentXml = `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:opencument:xmlns:office:1.0"
  xmlns:text="urn:oasis:names:opencument:xmlns:text:1.0"
  xmlns:table="urn:oasis:names:opencument:xmlns:table:1.0">
  <office:body>
    <office:text>
      <text:h text:outline-level="1">Industriegeschichte</text:h>
      <text:p>Kinder&apos;s Arbeit <text:s/>in Spinnereien.<text:line-break/>Neue Zeile.</text:p>
      <text:p>Mit <text:tab/>Tab und <text:s c="3"/>drei Spaces.</text:p>
      <table:table>
        <table:table-row>
          <table:table-cell><text:p>Stadt</text:p></table:table-cell>
          <table:table-cell><text:p>Quote</text:p></table:table-cell>
        </table:table-row>
        <table:table-row>
          <table:table-cell><text:p>Berlin</text:p></table:table-cell>
          <table:table-cell><text:p>&lt;100&gt;</text:p></table:table-cell>
        </table:table-row>
      </table:table>
    </office:text>
  </office:body>
</office:document-content>`
  return buildZip({
    'mimetype': 'application/vnd.oasis.opendocument.text',
    'content.xml': contentXml,
  })
}

function buildTextLayerPdf(phrase) {
  const contentStream = `BT /F1 12 Tf 72 720 Td (${phrase}) Tj T* (Second line of selectable text.) Tj ET`
  const compressed = deflateSync(Buffer.from(contentStream, 'utf8'))
  const obj4Dict = Buffer.from(
    `4 0 obj\n<< /Length ${compressed.length} /Filter /FlateDecode >>\nstream\n`,
    'utf8',
  )
  const obj4End = Buffer.from('\nendstream\nendobj\n', 'utf8')
  const head = Buffer.from(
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
`,
    'utf8',
  )
  const font = Buffer.from(
    `5 0 obj
<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>
endobj
`,
    'utf8',
  )
  const body = Buffer.concat([head, obj4Dict, compressed, obj4End, font])
  const xrefOffset = body.length
  const xref = Buffer.from(
    `xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000266 00000 n 
0000000400 00000 n 
trailer
<< /Size 6 /Root 1 0 R >>
startxref
${xrefOffset}
%%EOF
`,
    'utf8',
  )
  return Buffer.concat([body, xref])
}

function buildScanOnlyPdf() {
  // Image-like stream with no BT/ET text operators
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

describe('W5-2 office/PDF extract (#E5)', () => {
  it('decodes XML entities (named + decimal + hex)', () => {
    assert.equal(
      decodeXmlEntities(`A &amp; B &lt;C&gt; &quot;q&quot; &apos;x&apos; &#65; &#x42;`),
      `A & B <C> "q" 'x' A B`,
    )
  })

  it('extracts .docx headings, entities, breaks, and pipe tables', () => {
    const bytes = buildDocxZip()
    const md = extractDocxMarkdown(new Uint8Array(bytes))
    assert.match(md, /^# Kinderarbeit in Preußen/m)
    assert.match(md, /^## Fabrikinspektion 1839/m)
    assert.match(md, /"zwölf Stunden"/)
    assert.match(md, /täglich & mehr/)
    assert.match(md, /Siehe AB\./)
    assert.match(md, /Zweite Zeile/)
    assert.match(md, /\| Ort \| Jahr \|/)
    assert.match(md, /\| Schlesien \| 1839 \|/)

    const entries = parseZipEntries(new Uint8Array(bytes))
    assert.ok(entries.some((e) => e.name === 'word/document.xml'))
  })

  it('extracts .odt headings, whitespace tags, and tables', () => {
    const md = extractOdtMarkdown(new Uint8Array(buildOdtZip()))
    assert.match(md, /^# Industriegeschichte/m)
    assert.match(md, /Kinder's Arbeit/)
    assert.match(md, /Neue Zeile/)
    assert.match(md, /\| Stadt \| Quote \|/)
    assert.match(md, /\| Berlin \| <100> \|/)
  })

  it('extracts FlateDecode text-layer PDF content', () => {
    const phrase = 'Hello World from PDF text layer selectable content!'
    const text = extractPdfText(new Uint8Array(buildTextLayerPdf(phrase)))
    assert.match(text, /Hello World from PDF text layer/)
    assert.match(text, /Second line of selectable text/)
  })

  it('throws FUNDUS_PDF_NO_TEXT_LAYER for scan-only PDFs', () => {
    assert.throws(
      () => extractPdfText(new Uint8Array(buildScanOnlyPdf())),
      (err) =>
        err instanceof FundusPdfNoTextLayerError && err.code === 'FUNDUS_PDF_NO_TEXT_LAYER',
    )
  })

  it('rejects zip bombs by entry count and traversal paths', () => {
    const many = {}
    for (let i = 0; i < 501; i += 1) many[`f${i}.txt`] = 'x'
    assert.throws(
      () => parseZipEntries(new Uint8Array(buildZip(many, { method: 0 }))),
      (err) => err instanceof FundusZipGuardError && err.code === 'ZIP_BOMB_ENTRIES',
    )

    assert.throws(
      () => parseZipEntries(new Uint8Array(buildZip({ '../evil.txt': 'boom' }, { method: 0 }))),
      (err) => err instanceof FundusZipGuardError && err.code === 'ZIP_TRAVERSAL',
    )
  })

  it('ingests .docx/.odt/.pdf into searchable FTS5 passages', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-office-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 900 })
    try {
      const docxPath = join(dir, 'sample.docx')
      writeFileSync(docxPath, buildDocxZip())
      const docxRes = vault.ingestFile(docxPath)
      assert.equal(docxRes.ok, true)
      assert.equal(docxRes.kind, 'docx')
      assert.ok(docxRes.passageCount >= 1)

      const odtPath = join(dir, 'sample.odt')
      writeFileSync(odtPath, buildOdtZip())
      const odtRes = vault.ingestFile(odtPath)
      assert.equal(odtRes.ok, true)
      assert.equal(odtRes.kind, 'odt')

      const pdfPath = join(dir, 'sample.pdf')
      writeFileSync(
        pdfPath,
        buildTextLayerPdf('Prussian factory inspectors documented child labor extensively.'),
      )
      const pdfRes = vault.ingestFile(pdfPath)
      assert.equal(pdfRes.ok, true)
      assert.equal(pdfRes.kind, 'pdf')

      const hit = vault.search({ query: 'Fabrikinspektion Schlesien', limit: 5 })
      assert.equal(hit.ok, true)
      assert.ok(hit.hits.length >= 1, 'docx content should be FTS5-searchable')
      assert.ok(
        hit.hits.some(
          (h) =>
            String(h.snippet ?? h.title ?? '').includes('Schlesien') ||
            String(h.snippet ?? h.title ?? '').includes('Fabrikinspektion') ||
            String(h.title ?? '').includes('Kinderarbeit'),
        ),
      )

      const pdfHit = vault.search({ query: 'factory inspectors', limit: 5 })
      assert.ok(pdfHit.hits.some((h) => String(h.snippet ?? '').includes('factory')))

      const scanPath = join(dir, 'scan.pdf')
      writeFileSync(scanPath, buildScanOnlyPdf())
      const scanRes = vault.ingestFile(scanPath)
      assert.equal(scanRes.ok, false)
      assert.equal(scanRes.code, 'FUNDUS_PDF_NO_TEXT_LAYER')
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('W5-2 adapted quote mode (#E5)', () => {
  it('returns VERIFIED_ADAPTED without requiring verbatim indexOf', () => {
    const dir = mkdtempSync(join(tmpdir(), 'fundus-adapted-'))
    const vault = openFundusVault({ enabled: true, vaultDir: dir, maxPassageChars: 900 })
    try {
      const body =
        'The factory inspector reported that children under nine years worked twelve hours daily.'
      const ingest = vault.ingestText(body, { title: 'Report 1839' })
      assert.equal(ingest.ok, true)
      const pasId = vault.search({ query: 'factory inspector', limit: 1 }).hits[0].id

      const adapted = vault.verifyQuote({
        text: 'Kids toiled long days in Prussian mills — a didactic paraphrase.',
        provenance: { sourceId: pasId, mode: 'adapted' },
      })
      assert.equal(adapted.ok, true)
      assert.equal(adapted.code, 'VERIFIED_ADAPTED')
      assert.equal(adapted.sourceId, pasId)
      assert.ok(adapted.canonicalSha256)

      // Default / verbatim still drifts
      const drift = vault.verifyQuote({
        text: 'Kids toiled long days in Prussian mills — a didactic paraphrase.',
        provenance: { sourceId: pasId },
      })
      assert.equal(drift.ok, false)
      assert.equal(drift.code, 'FUNDUS_QUOTE_DRIFT')

      const unknown = vault.verifyQuote({
        text: 'anything',
        provenance: { sourceId: 'src-deadbeefcafe', mode: 'adapted' },
      })
      assert.equal(unknown.ok, false)
      assert.equal(unknown.code, 'FUNDUS_UNKNOWN_SOURCE')
    } finally {
      vault.close()
      rmSync(dir, { recursive: true, force: true })
    }
  })
})

describe('W5-2 unimported web missions (#E6b)', () => {
  it('lists missions with full pages not yet in Fundus', () => {
    const courseDir = mkdtempSync(join(tmpdir(), 'fundus-unimp-'))
    const vaultDir = mkdtempSync(join(tmpdir(), 'fundus-vault-'))
    const mid = 'm-abcdef01'
    const missionsRoot = join(courseDir, '.dsh', 'web-missions')
    const pageDir = join(missionsRoot, mid, 'pages', 'p-aabbccdd')
    mkdirSync(pageDir, { recursive: true })
    writeFileSync(
      join(missionsRoot, 'index.json'),
      JSON.stringify([{ mission_id: mid, note: 'Kinderarbeit research', status: 'completed' }]),
    )
    writeFileSync(
      join(pageDir, 'page.json'),
      JSON.stringify({
        artifact_id: 'p-aabbccdd',
        mission_id: mid,
        url: 'https://example.org/full-unimported',
        finalUrl: 'https://example.org/full-unimported',
        normalized_url: 'https://example.org/full-unimported',
        status: 200,
        contentType: 'text/html',
        title: 'Unimported full page on child labor',
        content:
          'Preußen: Dokumentierte Kinderarbeit in Spinnereien mit langen Schichten und Inspektorenberichten.',
        fetchedAt: '2025-01-01T00:00:00Z',
        quality: 'full',
      }),
    )

    const vault = openFundusVault({ enabled: true, vaultDir, maxPassageChars: 900 })
    try {
      const root = resolveMissionsRoot(courseDir)
      assert.equal(root, missionsRoot)

      const listed = vault.listUnimportedWebMissions(courseDir)
      assert.equal(listed.length, 1)
      assert.equal(listed[0].missionId, mid)
      assert.equal(listed[0].unimportedPageCount, 1)
      assert.ok(listed[0].title.includes('Kinderarbeit') || listed[0].sampleTitles.length >= 1)

      // Pure helper path
      const helper = listUnimportedMissions(missionsRoot, () => false)
      assert.equal(helper.length, 1)

      const imported = vault.importMission({ missionId: mid, cwd: courseDir })
      assert.equal(imported.ok, true)
      assert.ok(imported.importedSources >= 1)

      const after = vault.listUnimportedWebMissions(courseDir)
      assert.equal(after.length, 0)
    } finally {
      vault.close()
      rmSync(courseDir, { recursive: true, force: true })
      rmSync(vaultDir, { recursive: true, force: true })
    }
  })
})
