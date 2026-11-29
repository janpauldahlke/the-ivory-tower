/**
 * Zero-binary office/PDF text extraction (Node built-ins only).
 * Supports store + deflate ZIP entries for .docx/.odt and FlateDecode text-layer PDFs.
 */
import { inflateRawSync, inflateSync } from 'node:zlib'

const MAX_ZIP_ENTRIES = 500
const MAX_UNCOMPRESSED_TOTAL = 64 * 1024 * 1024

export class FundusZipGuardError extends Error {
  readonly code: string
  constructor(code: string, message: string) {
    super(message)
    this.name = 'FundusZipGuardError'
    this.code = code
  }
}

export class FundusPdfNoTextLayerError extends Error {
  readonly code = 'FUNDUS_PDF_NO_TEXT_LAYER' as const
  constructor(
    message = 'Scanned PDF without selectable text layer (FUNDUS_PDF_NO_TEXT_LAYER)',
  ) {
    super(message)
    this.name = 'FundusPdfNoTextLayerError'
  }
}

export interface ZipEntry {
  readonly name: string
  readonly method: number
  readonly compressed: Uint8Array
  readonly uncompressedSize: number
}

function readU16(buf: Uint8Array, off: number): number {
  return buf[off]! | (buf[off + 1]! << 8)
}

function readU32(buf: Uint8Array, off: number): number {
  return (
    (buf[off]! |
      (buf[off + 1]! << 8) |
      (buf[off + 2]! << 16) |
      (buf[off + 3]! << 24)) >>>
    0
  )
}

function findEocdOffset(bytes: Uint8Array): number {
  // EOCD is at least 22 bytes; comment can be up to 65535.
  const min = Math.max(0, bytes.length - 22 - 65535)
  for (let i = bytes.length - 22; i >= min; i -= 1) {
    if (
      bytes[i] === 0x50 &&
      bytes[i + 1] === 0x4b &&
      bytes[i + 2] === 0x05 &&
      bytes[i + 3] === 0x06
    ) {
      return i
    }
  }
  throw new FundusZipGuardError('INVALID_ZIP', 'ZIP End-of-Central-Directory not found')
}

/**
 * Parse ZIP central directory + local headers.
 * Supports store (method 0) and deflate (method 8 via inflateRawSync).
 */
export function parseZipEntries(bytes: Uint8Array): ZipEntry[] {
  if (bytes.length < 22) {
    throw new FundusZipGuardError('INVALID_ZIP', 'ZIP too small')
  }
  const eocd = findEocdOffset(bytes)
  const totalEntries = readU16(bytes, eocd + 10)
  const cdSize = readU32(bytes, eocd + 12)
  const cdOffset = readU32(bytes, eocd + 16)

  if (totalEntries > MAX_ZIP_ENTRIES) {
    throw new FundusZipGuardError(
      'ZIP_BOMB_ENTRIES',
      `ZIP has ${totalEntries} entries (max ${MAX_ZIP_ENTRIES})`,
    )
  }
  if (cdOffset + cdSize > bytes.length) {
    throw new FundusZipGuardError('INVALID_ZIP', 'Central directory extends past file end')
  }

  const entries: ZipEntry[] = []
  let totalUncompressed = 0
  let cursor = cdOffset

  for (let i = 0; i < totalEntries; i += 1) {
    if (cursor + 46 > bytes.length) {
      throw new FundusZipGuardError('INVALID_ZIP', 'Truncated central directory entry')
    }
    if (readU32(bytes, cursor) !== 0x02014b50) {
      throw new FundusZipGuardError('INVALID_ZIP', 'Bad central directory signature')
    }
    const method = readU16(bytes, cursor + 10)
    const compressedSize = readU32(bytes, cursor + 20)
    const uncompressedSize = readU32(bytes, cursor + 24)
    const nameLen = readU16(bytes, cursor + 28)
    const extraLen = readU16(bytes, cursor + 30)
    const commentLen = readU16(bytes, cursor + 32)
    const localOffset = readU32(bytes, cursor + 42)
    const nameStart = cursor + 46
    const nameEnd = nameStart + nameLen
    if (nameEnd > bytes.length) {
      throw new FundusZipGuardError('INVALID_ZIP', 'Truncated filename in central directory')
    }
    const name = new TextDecoder('utf-8').decode(bytes.subarray(nameStart, nameEnd))
    if (name.includes('..') || name.startsWith('/') || name.startsWith('\\')) {
      throw new FundusZipGuardError('ZIP_TRAVERSAL', `Rejected path traversal entry: ${name}`)
    }
    totalUncompressed += uncompressedSize
    if (totalUncompressed > MAX_UNCOMPRESSED_TOTAL) {
      throw new FundusZipGuardError(
        'ZIP_BOMB_SIZE',
        `Uncompressed ZIP payload exceeds ${MAX_UNCOMPRESSED_TOTAL} bytes`,
      )
    }

    if (localOffset + 30 > bytes.length) {
      throw new FundusZipGuardError('INVALID_ZIP', `Local header OOB for ${name}`)
    }
    if (readU32(bytes, localOffset) !== 0x04034b50) {
      throw new FundusZipGuardError('INVALID_ZIP', `Bad local header for ${name}`)
    }
    const locNameLen = readU16(bytes, localOffset + 26)
    const locExtraLen = readU16(bytes, localOffset + 28)
    const dataStart = localOffset + 30 + locNameLen + locExtraLen
    const dataEnd = dataStart + compressedSize
    if (dataEnd > bytes.length) {
      throw new FundusZipGuardError('INVALID_ZIP', `Compressed data OOB for ${name}`)
    }
    entries.push({
      name,
      method,
      compressed: bytes.subarray(dataStart, dataEnd),
      uncompressedSize,
    })
    cursor = nameEnd + extraLen + commentLen
  }
  return entries
}

export function inflateZipEntry(entry: ZipEntry): Uint8Array {
  if (entry.method === 0) {
    return entry.compressed
  }
  if (entry.method === 8) {
    const out = inflateRawSync(Buffer.from(entry.compressed))
    if (out.length > entry.uncompressedSize && entry.uncompressedSize > 0) {
      // Prefer declared size when present; still enforce total via parseZipEntries.
    }
    if (out.length > MAX_UNCOMPRESSED_TOTAL) {
      throw new FundusZipGuardError('ZIP_BOMB_SIZE', 'Inflated entry exceeds size cap')
    }
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength)
  }
  throw new FundusZipGuardError(
    'UNSUPPORTED_COMPRESSION',
    `Unsupported ZIP method ${entry.method} for ${entry.name}`,
  )
}

function entryText(entries: ZipEntry[], path: string): string {
  const hit = entries.find((e) => e.name === path || e.name.endsWith(`/${path}`))
  if (!hit) {
    throw new FundusZipGuardError('MISSING_ENTRY', `Missing ZIP entry: ${path}`)
  }
  return new TextDecoder('utf-8').decode(inflateZipEntry(hit))
}

/** Full XML entity decoding (named + decimal/hex numeric). */
export function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) => {
      const cp = Number.parseInt(hex, 16)
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : ''
    })
    .replace(/&#([0-9]+);/g, (_m, dec: string) => {
      const cp = Number.parseInt(dec, 10)
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : ''
    })
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
}

function headingLevelFromStyle(styleVal: string): number | null {
  const s = styleVal.trim()
  if (/^Title$/i.test(s)) return 1
  const m =
    /^(?:Heading|berschrift|Überschrift|Heading\s*)([1-6])$/i.exec(s) ||
    /^(?:Heading|berschrift)([1-6])$/i.exec(s)
  if (m) return Number(m[1])
  // OOXML German styleIds are often "berschrift1" (Ü dropped)
  const m2 = /^berschrift([1-6])$/i.exec(s)
  if (m2) return Number(m2[1])
  return null
}

function extractDocxInlineText(xmlFragment: string): string {
  let out = ''
  const tokenRe = /<w:tab\s*\/>|<w:br\b[^>]*?\/>|<w:t\b[^>]*>([\s\S]*?)<\/w:t>/gi
  let m: RegExpExecArray | null
  while ((m = tokenRe.exec(xmlFragment)) !== null) {
    const full = m[0]
    if (/^<w:tab/i.test(full)) {
      out += '\t'
    } else if (/^<w:br/i.test(full)) {
      out += '\n'
    } else {
      out += decodeXmlEntities(m[1] ?? '')
    }
  }
  return out
}

function docxParagraphToMarkdown(pXml: string): string {
  const styleMatch = /<w:pStyle\b[^>]*\bw:val="([^"]+)"/i.exec(pXml)
  const level = styleMatch ? headingLevelFromStyle(styleMatch[1]!) : null
  const text = extractDocxInlineText(pXml).replace(/[ \t]+\n/g, '\n').trim()
  if (!text) return ''
  if (level !== null) {
    return `${'#'.repeat(Math.min(6, Math.max(1, level)))} ${text}`
  }
  return text
}

function docxTableToMarkdown(tblXml: string): string {
  const rows: string[][] = []
  const rowRe = /<w:tr\b[^>]*>([\s\S]*?)<\/w:tr>/gi
  let rowMatch: RegExpExecArray | null
  while ((rowMatch = rowRe.exec(tblXml)) !== null) {
    const cells: string[] = []
    const cellRe = /<w:tc\b[^>]*>([\s\S]*?)<\/w:tc>/gi
    let cellMatch: RegExpExecArray | null
    while ((cellMatch = cellRe.exec(rowMatch[1]!)) !== null) {
      const cellText = extractDocxInlineText(cellMatch[1]!)
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/\|/g, '\\|')
      cells.push(cellText)
    }
    if (cells.length) rows.push(cells)
  }
  if (!rows.length) return ''
  const width = Math.max(...rows.map((r) => r.length))
  const pad = (r: string[]) => {
    const copy = r.slice()
    while (copy.length < width) copy.push('')
    return copy
  }
  const lines: string[] = []
  rows.forEach((r, idx) => {
    const cells = pad(r)
    lines.push(`| ${cells.join(' | ')} |`)
    if (idx === 0) {
      lines.push(`| ${cells.map(() => '---').join(' | ')} |`)
    }
  })
  return lines.join('\n')
}

/** Extract Markdown text from a .docx ZIP (word/document.xml). */
export function extractDocxMarkdown(bytes: Uint8Array): string {
  const entries = parseZipEntries(bytes)
  const xml = entryText(entries, 'word/document.xml')
  const bodyMatch = /<w:body\b[^>]*>([\s\S]*?)<\/w:body>/i.exec(xml)
  const body = bodyMatch ? bodyMatch[1]! : xml
  const blocks: string[] = []
  // Walk top-level body children: paragraphs and tables (tables may nest paragraphs).
  const topRe = /<(w:tbl|w:p)\b[^>]*>([\s\S]*?)<\/\1>/gi
  let m: RegExpExecArray | null
  while ((m = topRe.exec(body)) !== null) {
    const tag = m[1]!.toLowerCase()
    const inner = m[0]
    if (tag === 'w:tbl') {
      const md = docxTableToMarkdown(inner)
      if (md) blocks.push(md)
    } else {
      // Skip paragraphs nested inside tables (already rendered).
      const before = body.slice(0, m.index)
      const openTbl = (before.match(/<w:tbl\b/gi) || []).length
      const closeTbl = (before.match(/<\/w:tbl>/gi) || []).length
      if (openTbl > closeTbl) continue
      const md = docxParagraphToMarkdown(inner)
      if (md) blocks.push(md)
    }
  }
  return blocks.join('\n\n').trim()
}

function extractOdtInline(xmlFragment: string): string {
  let s = xmlFragment
  s = s.replace(/<text:s\b[^>]*\bc="(\d+)"[^/]*\/>/gi, (_m, n: string) =>
    ' '.repeat(Number(n) || 1),
  )
  s = s.replace(/<text:s\b[^/]*\/>/gi, ' ')
  s = s.replace(/<text:tab\s*\/>/gi, '\t')
  s = s.replace(/<text:line-break\s*\/>/gi, '\n')
  s = s.replace(/<[^>]+>/g, '')
  return decodeXmlEntities(s)
}

function odtTableToMarkdown(tableXml: string): string {
  const rows: string[][] = []
  const rowRe = /<table:table-row\b[^>]*>([\s\S]*?)<\/table:table-row>/gi
  let rowMatch: RegExpExecArray | null
  while ((rowMatch = rowRe.exec(tableXml)) !== null) {
    const cells: string[] = []
    const cellRe = /<table:table-cell\b[^>]*>([\s\S]*?)<\/table:table-cell>/gi
    let cellMatch: RegExpExecArray | null
    while ((cellMatch = cellRe.exec(rowMatch[1]!)) !== null) {
      const paras: string[] = []
      const pRe = /<text:p\b[^>]*>([\s\S]*?)<\/text:p>/gi
      let pMatch: RegExpExecArray | null
      while ((pMatch = pRe.exec(cellMatch[1]!)) !== null) {
        const t = extractOdtInline(pMatch[1]!).replace(/\s+/g, ' ').trim()
        if (t) paras.push(t)
      }
      cells.push(paras.join(' ').replace(/\|/g, '\\|'))
    }
    if (cells.length) rows.push(cells)
  }
  if (!rows.length) return ''
  const width = Math.max(...rows.map((r) => r.length))
  const pad = (r: string[]) => {
    const copy = r.slice()
    while (copy.length < width) copy.push('')
    return copy
  }
  const lines: string[] = []
  rows.forEach((r, idx) => {
    const cells = pad(r)
    lines.push(`| ${cells.join(' | ')} |`)
    if (idx === 0) lines.push(`| ${cells.map(() => '---').join(' | ')} |`)
  })
  return lines.join('\n')
}

/** Extract Markdown text from an .odt ZIP (content.xml). */
export function extractOdtMarkdown(bytes: Uint8Array): string {
  const entries = parseZipEntries(bytes)
  const xml = entryText(entries, 'content.xml')
  const blocks: string[] = []
  const topRe =
    /<(text:h|text:p|table:table)\b([^>]*)>([\s\S]*?)<\/\1>|<text:h\b([^>]*)\/>|<text:p\b([^>]*)\/>/gi
  let m: RegExpExecArray | null
  while ((m = topRe.exec(xml)) !== null) {
    const tag = (m[1] || '').toLowerCase()
    if (!tag) continue
    // Skip nested content inside tables.
    const before = xml.slice(0, m.index)
    const openTbl = (before.match(/<table:table\b/gi) || []).length
    const closeTbl = (before.match(/<\/table:table>/gi) || []).length
    if (openTbl > closeTbl && tag !== 'table:table') continue

    if (tag === 'table:table') {
      const md = odtTableToMarkdown(m[0])
      if (md) blocks.push(md)
      continue
    }
    if (tag === 'text:h') {
      const attrs = m[2] || ''
      const levelMatch = /text:outline-level="(\d+)"/i.exec(attrs)
      const level = Math.min(6, Math.max(1, Number(levelMatch?.[1] || 1)))
      const text = extractOdtInline(m[3] || '').replace(/\s+/g, ' ').trim()
      if (text) blocks.push(`${'#'.repeat(level)} ${text}`)
      continue
    }
    if (tag === 'text:p') {
      const text = extractOdtInline(m[3] || '').trim()
      if (text) blocks.push(text)
    }
  }
  return blocks.join('\n\n').trim()
}

function inflatePdfStream(data: Uint8Array): Uint8Array {
  try {
    const out = inflateSync(Buffer.from(data))
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength)
  } catch {
    const out = inflateRawSync(Buffer.from(data))
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength)
  }
}

interface PdfFontCMap {
  readonly codeByteWidth: 1 | 2
  readonly map: ReadonlyMap<number, string>
}

function decodeUtf16BeHex(hex: string): string {
  const clean = hex.replace(/[\s\n\r\t]/g, '')
  const units: number[] = []
  for (let i = 0; i + 3 < clean.length; i += 4) {
    units.push(Number.parseInt(clean.slice(i, i + 4), 16))
  }
  if (units.length === 0 && clean.length === 2) {
    return String.fromCharCode(Number.parseInt(clean, 16))
  }
  return String.fromCharCode(...units)
}

function parsePdfToUnicodeCMap(cmapSrc: string): PdfFontCMap {
  let codeByteWidth: 1 | 2 = 2
  const csMatch = /begincodespacerange[\s\S]*?<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>[\s\S]*?endcodespacerange/i.exec(
    cmapSrc,
  )
  if (csMatch && csMatch[1]!.length <= 2 && csMatch[2]!.length <= 2) {
    codeByteWidth = 1
  }

  const map = new Map<number, string>()

  const bfCharRe = /beginbfchar([\s\S]*?)endbfchar/gi
  let cm: RegExpExecArray | null
  while ((cm = bfCharRe.exec(cmapSrc)) !== null) {
    const pairRe = /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>/g
    let pm: RegExpExecArray | null
    while ((pm = pairRe.exec(cm[1]!)) !== null) {
      if (pm[1]!.length <= 2) codeByteWidth = 1
      const cid = Number.parseInt(pm[1]!, 16)
      if (Number.isFinite(cid)) {
        map.set(cid, decodeUtf16BeHex(pm[2]!))
      }
    }
  }

  const bfRangeRe = /beginbfrange([\s\S]*?)endbfrange/gi
  let rm: RegExpExecArray | null
  while ((rm = bfRangeRe.exec(cmapSrc)) !== null) {
    const rangeLineRe =
      /<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(?:<([0-9A-Fa-f]+)>|\[([\s\S]*?)\])/g
    let lm: RegExpExecArray | null
    while ((lm = rangeLineRe.exec(rm[1]!)) !== null) {
      if (lm[1]!.length <= 2) codeByteWidth = 1
      const lo = Number.parseInt(lm[1]!, 16)
      const hi = Number.parseInt(lm[2]!, 16)
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || hi < lo || hi - lo > 65535) continue
      if (lm[3] !== undefined) {
        let dst = Number.parseInt(lm[3], 16)
        for (let cid = lo; cid <= hi; cid += 1, dst += 1) {
          map.set(cid, String.fromCodePoint(dst))
        }
      } else if (lm[4] !== undefined) {
        const targets: string[] = []
        const tgtRe = /<([0-9A-Fa-f]+)>/g
        let tm: RegExpExecArray | null
        while ((tm = tgtRe.exec(lm[4])) !== null) {
          targets.push(decodeUtf16BeHex(tm[1]!))
        }
        for (let idx = 0; idx < targets.length && lo + idx <= hi; idx += 1) {
          map.set(lo + idx, targets[idx]!)
        }
      }
    }
  }

  return { codeByteWidth, map }
}

function decodePdfLiteralBytes(raw: string): Uint8Array {
  const out: number[] = []
  for (let i = 0; i < raw.length; i += 1) {
    const ch = raw.charCodeAt(i)
    if (ch !== 0x5c /* '\\' */) {
      out.push(ch & 0xff)
      continue
    }
    const next = raw[i + 1]
    if (next === undefined) break
    if (next >= '0' && next <= '7') {
      let oct = next
      i += 1
      for (let k = 0; k < 2; k += 1) {
        const peek = raw[i + 1]
        if (peek !== undefined && peek >= '0' && peek <= '7') {
          oct += peek
          i += 1
        } else break
      }
      out.push(Number.parseInt(oct, 8) & 0xff)
      continue
    }
    i += 1
    if (next === '\r' && raw[i + 1] === '\n') {
      i += 1
      continue
    }
    if (next === '\r' || next === '\n') continue
    switch (next) {
      case 'n':
        out.push(0x0a)
        break
      case 'r':
        out.push(0x0d)
        break
      case 't':
        out.push(0x09)
        break
      case 'b':
        out.push(0x08)
        break
      case 'f':
        out.push(0x0c)
        break
      default:
        out.push(next.charCodeAt(0) & 0xff)
        break
    }
  }
  return Uint8Array.from(out)
}

function decodePdfHexBytes(hex: string): Uint8Array {
  let clean = hex.replace(/[\s\n\r\t]/g, '')
  if (clean.length % 2 === 1) clean += '0'
  const out = new Uint8Array(clean.length / 2)
  for (let i = 0; i < out.length; i += 1) {
    out[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16) & 0xff
  }
  return out
}

function decodePdfBytesWithCMap(rawBytes: Uint8Array, cmap: PdfFontCMap | undefined): string {
  if (cmap && cmap.map.size > 0) {
    let out = ''
    if (cmap.codeByteWidth === 2 && rawBytes.length >= 2) {
      for (let i = 0; i + 1 < rawBytes.length; i += 2) {
        const cid = (rawBytes[i]! << 8) | rawBytes[i + 1]!
        const mapped = cmap.map.get(cid)
        if (mapped !== undefined) out += mapped
      }
      return out
    }
    for (let i = 0; i < rawBytes.length; i += 1) {
      const cid = rawBytes[i]!
      const mapped = cmap.map.get(cid)
      out += mapped !== undefined ? mapped : String.fromCharCode(cid)
    }
    return out
  }

  if (rawBytes.length >= 2 && rawBytes[0] === 0xfe && rawBytes[1] === 0xff) {
    let s = ''
    for (let i = 2; i + 1 < rawBytes.length; i += 2) {
      s += String.fromCharCode((rawBytes[i]! << 8) | rawBytes[i + 1]!)
    }
    return s
  }

  let out = ''
  for (let i = 0; i < rawBytes.length; i += 1) {
    const b = rawBytes[i]!
    if (b >= 0x20 || b === 0x09 || b === 0x0a || b === 0x0d) {
      out += String.fromCharCode(b)
    }
  }
  return out
}

function extractTextFromPdfContent(
  content: string,
  fontCMaps?: ReadonlyMap<string, PdfFontCMap>,
): string {
  const spans: Array<{ y: number | null; text: string }> = []
  let currentY: number | null = null
  let activeFont: string | null = null

  // Walk graphics matrix `cm` + `BT ... ET` text blocks in document order
  const chunkRe =
    /(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+cm\b|\bBT\b([\s\S]*?)\bET\b/g
  let chMatch: RegExpExecArray | null
  while ((chMatch = chunkRe.exec(content)) !== null) {
    if (chMatch[7] === undefined) {
      const ty = Number(chMatch[6])
      if (Number.isFinite(ty)) currentY = ty
      continue
    }

    const body = chMatch[7]
    let line = ''
    let spanY = currentY
    const flush = () => {
      const t = line.replace(/[ \t]+/g, ' ').trim()
      if (t) spans.push({ y: spanY, text: t })
      line = ''
    }

    const tokenRe =
      /\/([A-Za-z0-9_.+-]+)\s+-?\d*\.?\d+\s+Tf\b|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+Td\b|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+TD\b|(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+(-?\d*\.?\d+)\s+Tm\b|\((?:\\.|[^\\)])*\)|<([0-9A-Fa-f \t\r\n]+)>|\[([\s\S]*?)\]|Tj|TJ|T\*|'|"/g
    let tm: RegExpExecArray | null
    let pendingText: string | null = null

    while ((tm = tokenRe.exec(body)) !== null) {
      const tok = tm[0]
      if (tm[1] !== undefined) {
        activeFont = tm[1]
        continue
      }
      if (tm[2] !== undefined || tm[4] !== undefined) {
        const dy = Number(tm[3] ?? tm[5] ?? 0)
        if (Math.abs(dy) > 1.5) {
          flush()
          if (spanY !== null && Number.isFinite(dy)) spanY += dy
        }
        continue
      }
      if (tm[6] !== undefined) {
        const nextY = Number(tm[11])
        if (Number.isFinite(nextY) && nextY !== 0) {
          if (spanY !== null && Math.abs(nextY - spanY) > 2.5) flush()
          spanY = nextY
        }
        continue
      }
      const cmap = activeFont ? fontCMaps?.get(activeFont) : undefined
      if (tok.startsWith('(') && tok.endsWith(')')) {
        pendingText = decodePdfBytesWithCMap(decodePdfLiteralBytes(tok.slice(1, -1)), cmap)
        continue
      }
      if (tok.startsWith('<') && tok.endsWith('>') && tm[12] !== undefined) {
        pendingText = decodePdfBytesWithCMap(decodePdfHexBytes(tm[12]), cmap)
        continue
      }
      if (tok.startsWith('[') && tm[13] !== undefined) {
        const arr = tm[13]
        const parts: string[] = []
        const innerRe = /\((?:\\.|[^\\)])*\)|<([0-9A-Fa-f \t\r\n]+)>|(-?\d*\.?\d+)/g
        let im: RegExpExecArray | null
        while ((im = innerRe.exec(arr)) !== null) {
          if (im[0].startsWith('(')) {
            parts.push(decodePdfBytesWithCMap(decodePdfLiteralBytes(im[0].slice(1, -1)), cmap))
          } else if (im[1] !== undefined) {
            parts.push(decodePdfBytesWithCMap(decodePdfHexBytes(im[1]), cmap))
          } else if (im[2] !== undefined) {
            const kern = Number(im[2])
            if (kern <= -180 && parts.length > 0 && !parts[parts.length - 1]!.endsWith(' ')) {
              parts.push(' ')
            }
          }
        }
        pendingText = parts.join('')
        continue
      }
      if (tok === 'Tj' || tok === 'TJ' || tok === "'" || tok === '"') {
        if (tok === "'" || tok === '"') flush()
        if (pendingText !== null) {
          if (line && !line.endsWith(' ') && !pendingText.startsWith(' ')) {
            line += pendingText
          } else {
            line += pendingText
          }
          pendingText = null
        }
        continue
      }
      if (tok === 'T*') {
        flush()
        continue
      }
    }
    flush()
  }

  // Merge consecutive spans positioned on the same horizontal baseline
  const lines: string[] = []
  let prevY: number | null = null
  for (const sp of spans) {
    if (
      lines.length > 0 &&
      sp.y !== null &&
      prevY !== null &&
      Math.abs(sp.y - prevY) <= 2.5
    ) {
      const prev = lines[lines.length - 1]!
      const sep = prev.endsWith(' ') || sp.text.startsWith(' ') || /^[,.;:!?)}\]]/.test(sp.text) ? '' : ' '
      lines[lines.length - 1] = `${prev}${sep}${sp.text}`
    } else {
      lines.push(sp.text)
    }
    if (sp.y !== null) prevY = sp.y
  }
  return lines.join('\n').trim()
}

interface ParsedPdfObject {
  readonly id: number
  readonly body: string
  readonly streamText: string | null
}

function parsePdfObjects(bytes: Uint8Array): Map<number, ParsedPdfObject> {
  const ascii = Buffer.from(bytes).toString('latin1')
  const objs = new Map<number, ParsedPdfObject>()
  const objRe = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g
  let m: RegExpExecArray | null
  while ((m = objRe.exec(ascii)) !== null) {
    const id = Number(m[1])
    const body = m[2] || ''
    let streamText: string | null = null
    const sm = /([\s\S]*?)stream\r?\n([\s\S]*?)endstream/.exec(body)
    if (sm) {
      const dict = sm[1] || ''
      let data = Buffer.from(sm[2] || '', 'latin1')
      const lenMatch = /\/Length\s+(\d+)\b/.exec(dict)
      if (lenMatch) {
        const len = Number(lenMatch[1])
        if (Number.isFinite(len) && len >= 0 && len <= data.length) {
          data = data.subarray(0, len)
        }
      } else if (data.length >= 1 && data[data.length - 1] === 0x0a) {
        data = data.subarray(
          0,
          data.length - (data.length >= 2 && data[data.length - 2] === 0x0d ? 2 : 1),
        )
      }
      if (/\/FlateDecode\b/.test(dict)) {
        try {
          const inflated = inflatePdfStream(new Uint8Array(data))
          streamText = Buffer.from(inflated).toString('latin1')
        } catch {
          streamText = null
        }
      } else {
        streamText = data.toString('latin1')
      }
    }
    objs.set(id, { id, body, streamText })
  }
  return objs
}

function resolveFontCMapsForDict(
  dictSource: string,
  objs: ReadonlyMap<number, ParsedPdfObject>,
  cmapByFontObj: ReadonlyMap<number, PdfFontCMap>,
): Map<string, PdfFontCMap> {
  const result = new Map<string, PdfFontCMap>()
  let fontSection = dictSource

  const resRef = /\/Resources\s+(\d+)\s+\d+\s+R\b/.exec(dictSource)
  if (resRef) {
    const resObj = objs.get(Number(resRef[1]))
    if (resObj) fontSection += `\n${resObj.body}`
  }
  const fontDictRef = /\/Font\s+(\d+)\s+\d+\s+R\b/.exec(fontSection)
  if (fontDictRef) {
    const fObj = objs.get(Number(fontDictRef[1]))
    if (fObj) fontSection += `\n${fObj.body}`
  }

  const fontEntryRe = /\/([A-Za-z0-9_.+-]+)\s+(\d+)\s+\d+\s+R\b/g
  let fm: RegExpExecArray | null
  while ((fm = fontEntryRe.exec(fontSection)) !== null) {
    const alias = fm[1]!
    const targetId = Number(fm[2])
    const cmap = cmapByFontObj.get(targetId)
    if (cmap) result.set(alias, cmap)
  }
  return result
}

/**
 * Extract selectable text from a text-layer PDF (supporting both /ToUnicode CIDFont CMaps
 * used by Word/LibreOffice/Typst/Chrome and direct literal/hex PDF strings).
 * Throws FundusPdfNoTextLayerError when fewer than 20 printable non-whitespace chars are found.
 */
export function extractPdfText(bytes: Uint8Array): string {
  const objs = parsePdfObjects(bytes)

  // 1. Build FontObjId -> ToUnicode CMap table
  const cmapByFontObj = new Map<number, PdfFontCMap>()
  const globalFontAliases = new Map<string, PdfFontCMap>()
  for (const obj of objs.values()) {
    if (!/\/Type\s*\/Font\b/.test(obj.body) && !/\/ToUnicode\b/.test(obj.body)) continue
    const tuRef = /\/ToUnicode\s+(\d+)\s+\d+\s+R\b/.exec(obj.body)
    if (!tuRef) continue
    const cmapObj = objs.get(Number(tuRef[1]))
    if (!cmapObj?.streamText || !/begincmap|beginbf/i.test(cmapObj.streamText)) continue
    cmapByFontObj.set(obj.id, parsePdfToUnicodeCMap(cmapObj.streamText))
  }

  // Collect any document-wide font aliases as fallback
  for (const obj of objs.values()) {
    if (!obj.body.includes('/Font')) continue
    for (const [k, v] of resolveFontCMapsForDict(obj.body, objs, cmapByFontObj)) {
      if (!globalFontAliases.has(k)) globalFontAliases.set(k, v)
    }
  }

  // 2. Walk /Type /Page objects in order when present
  const pageTexts: string[] = []
  const visitedStreamIds = new Set<number>()
  for (const obj of objs.values()) {
    if (!/\/Type\s*\/Page\b(?!s)/.test(obj.body)) continue
    const pageFontMap = resolveFontCMapsForDict(obj.body, objs, cmapByFontObj)
    for (const [k, v] of globalFontAliases) {
      if (!pageFontMap.has(k)) pageFontMap.set(k, v)
    }

    const contentIds: number[] = []
    const arrMatch = /\/Contents\s*\[([\s\S]*?)\]/.exec(obj.body)
    if (arrMatch) {
      const refRe = /(\d+)\s+\d+\s+R\b/g
      let rm: RegExpExecArray | null
      while ((rm = refRe.exec(arrMatch[1]!)) !== null) contentIds.push(Number(rm[1]))
    } else {
      const singleMatch = /\/Contents\s+(\d+)\s+\d+\s+R\b/.exec(obj.body)
      if (singleMatch) contentIds.push(Number(singleMatch[1]))
    }

    const chunks: string[] = []
    for (const cid of contentIds) {
      visitedStreamIds.add(cid)
      const cObj = objs.get(cid)
      if (cObj?.streamText && /\bBT\b[\s\S]*?\bET\b/.test(cObj.streamText)) {
        const extracted = extractTextFromPdfContent(cObj.streamText, pageFontMap)
        if (extracted) chunks.push(extracted)
      }
    }
    if (chunks.length > 0) pageTexts.push(chunks.join('\n'))
  }

  // 3. Fallback for minimal / synthetic PDFs without explicit /Type /Page dictionaries
  if (pageTexts.length === 0) {
    for (const obj of objs.values()) {
      if (visitedStreamIds.has(obj.id) || !obj.streamText) continue
      if (/begincmap|beginbf/i.test(obj.streamText)) continue
      if (!/\bBT\b[\s\S]*?\bET\b/.test(obj.streamText)) continue
      const extracted = extractTextFromPdfContent(obj.streamText, globalFontAliases)
      if (extracted) pageTexts.push(extracted)
    }
  }

  const text = pageTexts
    .join('\n\n')
    .replace(/\s*\u00ad\s*\r?\n\s*/g, '')
    .replace(/\u00ad/g, '')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .trim()
  const nonWs = text.replace(/\s+/g, '').length
  if (nonWs < 20) {
    throw new FundusPdfNoTextLayerError()
  }
  return text
}

export type OfficeKind = 'docx' | 'odt' | 'pdf'

export function extractOfficeOrPdfText(kind: OfficeKind, bytes: Uint8Array): string {
  if (kind === 'docx') return extractDocxMarkdown(bytes)
  if (kind === 'odt') return extractOdtMarkdown(bytes)
  return extractPdfText(bytes)
}
