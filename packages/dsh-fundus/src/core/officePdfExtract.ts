/**
 * Zero-binary office/PDF text extraction (Node built-ins only).
 * Supports store + deflate ZIP entries for .docx/.odt and FlateDecode text-layer PDFs.
 */
import { inflateRawSync, inflateSync } from 'node:zlib'

const MAX_ZIP_ENTRIES = 500
const MAX_UNCOMPRESSED_TOTAL = 64 * 1024 * 1024
const MAX_PDF_STREAM_INFLATED = 32 * 1024 * 1024
const MAX_PDF_TOTAL_INFLATED = 64 * 1024 * 1024
const MAX_ODT_SPACE_REPEAT = 256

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

function isSafeXmlCodePoint(cp: number): boolean {
  return (
    Number.isInteger(cp) &&
    cp >= 0 &&
    cp <= 0x10ffff &&
    (cp < 0xd800 || cp > 0xdfff)
  )
}

export function inflateZipEntry(
  entry: ZipEntry,
  maxBytes: number = MAX_UNCOMPRESSED_TOTAL,
): Uint8Array {
  if (maxBytes <= 0) {
    throw new FundusZipGuardError('ZIP_BOMB_SIZE', 'Inflated ZIP payload exceeds size cap')
  }
  if (entry.method === 0) {
    if (entry.compressed.length > maxBytes) {
      throw new FundusZipGuardError('ZIP_BOMB_SIZE', 'Stored ZIP entry exceeds size cap')
    }
    if (
      entry.uncompressedSize > 0 &&
      entry.compressed.length > entry.uncompressedSize * 2 + 1024
    ) {
      throw new FundusZipGuardError(
        'ZIP_BOMB_SIZE',
        `Stored entry ${entry.name} exceeds declared uncompressed size`,
      )
    }
    return entry.compressed
  }
  if (entry.method === 8) {
    // Cap by declared size (when forged small) so zlib refuses before allocating
    // tens of MB from a tiny compressed bomb.
    const declaredCap =
      entry.uncompressedSize > 0
        ? entry.uncompressedSize * 2 + 1024
        : MAX_UNCOMPRESSED_TOTAL
    const cap = Math.min(maxBytes, declaredCap, MAX_UNCOMPRESSED_TOTAL)
    let out: Buffer
    try {
      out = inflateRawSync(Buffer.from(entry.compressed), { maxOutputLength: cap })
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code
      if (code === 'ERR_BUFFER_TOO_LARGE') {
        throw new FundusZipGuardError('ZIP_BOMB_SIZE', 'Inflated entry exceeds size cap')
      }
      throw err
    }
    if (
      entry.uncompressedSize > 0 &&
      out.length > entry.uncompressedSize * 2 + 1024
    ) {
      throw new FundusZipGuardError(
        'ZIP_BOMB_SIZE',
        `Inflated entry ${entry.name} exceeds declared uncompressed size`,
      )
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

interface ZipInflateBudget {
  used: number
}

function entryText(
  entries: ZipEntry[],
  path: string,
  budget: ZipInflateBudget = { used: 0 },
): string {
  const hit = entries.find((e) => e.name === path || e.name.endsWith(`/${path}`))
  if (!hit) {
    throw new FundusZipGuardError('MISSING_ENTRY', `Missing ZIP entry: ${path}`)
  }
  const remaining = Math.max(
    0,
    Math.min(MAX_UNCOMPRESSED_TOTAL, MAX_UNCOMPRESSED_TOTAL - budget.used),
  )
  const inflated = inflateZipEntry(hit, remaining)
  budget.used += inflated.length
  return new TextDecoder('utf-8').decode(inflated)
}

/** Full XML entity decoding (named + decimal/hex numeric). */
export function decodeXmlEntities(raw: string): string {
  return raw
    .replace(/&#x([0-9a-fA-F]+);/g, (_m, hex: string) => {
      const cp = Number.parseInt(hex, 16)
      return isSafeXmlCodePoint(cp) ? String.fromCodePoint(cp) : ''
    })
    .replace(/&#([0-9]+);/g, (_m, dec: string) => {
      const cp = Number.parseInt(dec, 10)
      return isSafeXmlCodePoint(cp) ? String.fromCodePoint(cp) : ''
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

/**
 * Extract a balanced XML element starting at `start` (must point at `<tag`).
 * Uses a depth counter so nested same-name tags do not truncate early.
 * OOXML/ODF tags are lowercase ASCII — `indexOf` keeps this O(N) overall.
 */
function extractBalancedElement(
  src: string,
  start: number,
  tag: string,
): { xml: string; end: number } | null {
  if (start < 0 || start >= src.length) return null
  const openTok = `<${tag}`
  const openLen = openTok.length
  if (!src.startsWith(openTok, start)) {
    // Rare mixed-case fallback
    if (src.slice(start, start + openLen).toLowerCase() !== openTok.toLowerCase()) return null
  }
  const afterName = src[start + openLen]
  if (afterName !== undefined && afterName !== '>' && afterName !== '/' && !/\s/.test(afterName)) {
    return null
  }
  const gt = src.indexOf('>', start)
  if (gt < 0) return null
  if (src[gt - 1] === '/') {
    return { xml: src.slice(start, gt + 1), end: gt + 1 }
  }
  const closeTok = `</${tag}>`
  let depth = 1
  let i = gt + 1
  while (i < src.length && depth > 0) {
    let nextOpen = src.indexOf(openTok, i)
    while (nextOpen >= 0) {
      const ch = src[nextOpen + openLen]
      if (ch === '>' || ch === '/' || (ch !== undefined && /\s/.test(ch))) break
      nextOpen = src.indexOf(openTok, nextOpen + openLen)
    }
    const nextClose = src.indexOf(closeTok, i)
    if (nextClose < 0) return null
    if (nextOpen >= 0 && nextOpen < nextClose) {
      depth += 1
      i = nextOpen + openLen
      continue
    }
    depth -= 1
    if (depth === 0) {
      const end = nextClose + closeTok.length
      return { xml: src.slice(start, end), end }
    }
    i = nextClose + closeTok.length
  }
  return null
}

function docxTableToMarkdown(tblXml: string): string {
  const rows: string[][] = []
  // Walk the table's inner XML (strip outer <w:tbl>…</w:tbl>) with a
  // nested-table depth counter so outer rows survive nested <w:tbl> cells.
  const openEnd = tblXml.indexOf('>')
  const closeAt = tblXml.toLowerCase().lastIndexOf('</w:tbl>')
  const inner =
    openEnd >= 0 && closeAt > openEnd ? tblXml.slice(openEnd + 1, closeAt) : tblXml
  let cursor = 0
  let nestDepth = 0
  const lower = inner.toLowerCase()
  while (cursor < inner.length) {
    const nextRow = lower.indexOf('<w:tr', cursor)
    const nextTblOpen = lower.indexOf('<w:tbl', cursor)
    const nextTblClose = lower.indexOf('</w:tbl>', cursor)
    let next = -1
    let kind: 'row' | 'open' | 'close' | null = null
    const consider = (at: number, k: typeof kind) => {
      if (at < 0) return
      if (next < 0 || at < next) {
        next = at
        kind = k
      }
    }
    consider(nextRow, 'row')
    consider(nextTblOpen, 'open')
    consider(nextTblClose, 'close')
    if (next < 0 || kind === null) break

    if (kind === 'close') {
      nestDepth = Math.max(0, nestDepth - 1)
      cursor = next + 8
      continue
    }
    if (kind === 'open') {
      const ch = inner[next + 6]
      if (ch !== '>' && ch !== '/' && ch !== undefined && !/\s/.test(ch)) {
        cursor = next + 6
        continue
      }
      nestDepth += 1
      cursor = next + 6
      continue
    }

    const ch = inner[next + 5]
    if (ch !== '>' && ch !== '/' && ch !== undefined && !/\s/.test(ch)) {
      cursor = next + 5
      continue
    }
    const rowEl = extractBalancedElement(inner, next, 'w:tr')
    if (!rowEl) break
    if (nestDepth === 0) {
      const cells: string[] = []
      let cellCursor = 0
      const rowInner = rowEl.xml
      const rowLower = rowInner.toLowerCase()
      while (cellCursor < rowInner.length) {
        const cellAt = rowLower.indexOf('<w:tc', cellCursor)
        if (cellAt < 0) break
        const cch = rowInner[cellAt + 5]
        if (cch !== '>' && cch !== '/' && cch !== undefined && !/\s/.test(cch)) {
          cellCursor = cellAt + 5
          continue
        }
        const cellEl = extractBalancedElement(rowInner, cellAt, 'w:tc')
        if (!cellEl) break
        const cellText = extractDocxInlineText(cellEl.xml)
          .replace(/\s+/g, ' ')
          .trim()
          .replace(/\|/g, '\\|')
        cells.push(cellText)
        cellCursor = cellEl.end
      }
      if (cells.length) rows.push(cells)
    }
    cursor = rowEl.end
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

/** True when `src[at]` starts a real `<tag` (not a longer name like `w:pPr`). */
function isTagAt(src: string, at: number, tag: string): boolean {
  const openTok = `<${tag}`
  if (!src.startsWith(openTok, at)) return false
  const ch = src[at + openTok.length]
  return ch === '>' || ch === '/' || (ch !== undefined && /\s/.test(ch))
}

/** Extract Markdown text from a .docx ZIP (word/document.xml). */
export function extractDocxMarkdown(bytes: Uint8Array): string {
  const entries = parseZipEntries(bytes)
  const budget: ZipInflateBudget = { used: 0 }
  const xml = entryText(entries, 'word/document.xml', budget)
  const bodyOpen = /<w:body\b[^>]*>/i.exec(xml)
  let body = xml
  if (bodyOpen && bodyOpen.index !== undefined) {
    const bodyStart = bodyOpen.index + bodyOpen[0].length
    const closeAt = xml.lastIndexOf('</w:body>')
    body = closeAt > bodyStart ? xml.slice(bodyStart, closeAt) : xml.slice(bodyStart)
  }
  const blocks: string[] = []
  // Linear walk: cache next table open/close so we never rescan the whole
  // remainder for absent tags (that was O(N^2) on table-free bodies).
  let i = 0
  let tblDepth = 0
  let nextTblOpen = body.indexOf('<w:tbl')
  let nextTblClose = body.indexOf('</w:tbl>')
  while (i < body.length) {
    let nextP = body.indexOf('<w:p', i)
    while (nextP >= 0 && !isTagAt(body, nextP, 'w:p')) {
      nextP = body.indexOf('<w:p', nextP + 4)
    }
    while (nextTblOpen >= 0 && nextTblOpen < i) {
      nextTblOpen = body.indexOf('<w:tbl', nextTblOpen + 6)
    }
    while (nextTblClose >= 0 && nextTblClose < i) {
      nextTblClose = body.indexOf('</w:tbl>', nextTblClose + 8)
    }
    // Skip non-tag lookalikes for table open
    while (nextTblOpen >= 0 && !isTagAt(body, nextTblOpen, 'w:tbl')) {
      nextTblOpen = body.indexOf('<w:tbl', nextTblOpen + 6)
    }

    let next = -1
    let kind: 'p' | 'tblOpen' | 'tblClose' | null = null
    const consider = (at: number, k: typeof kind) => {
      if (at < 0) return
      if (next < 0 || at < next) {
        next = at
        kind = k
      }
    }
    consider(nextP, 'p')
    consider(nextTblOpen, 'tblOpen')
    consider(nextTblClose, 'tblClose')
    if (next < 0 || kind === null) break

    if (kind === 'tblClose') {
      tblDepth = Math.max(0, tblDepth - 1)
      i = next + 8
      nextTblClose = body.indexOf('</w:tbl>', i)
      continue
    }

    if (kind === 'tblOpen') {
      if (tblDepth === 0) {
        const el = extractBalancedElement(body, next, 'w:tbl')
        if (!el) break
        const md = docxTableToMarkdown(el.xml)
        if (md) blocks.push(md)
        i = el.end
        nextTblOpen = body.indexOf('<w:tbl', i)
        nextTblClose = body.indexOf('</w:tbl>', i)
        continue
      }
      tblDepth += 1
      i = next + 6
      nextTblOpen = body.indexOf('<w:tbl', i)
      continue
    }

    // paragraph — OOXML paragraphs do not nest
    const gt = body.indexOf('>', next)
    if (gt < 0) break
    if (body[gt - 1] === '/') {
      i = gt + 1
      continue
    }
    const closeAt = body.indexOf('</w:p>', gt + 1)
    if (closeAt < 0) break
    const end = closeAt + 6
    if (tblDepth === 0) {
      const md = docxParagraphToMarkdown(body.slice(next, end))
      if (md) blocks.push(md)
    }
    i = end
  }
  return blocks.join('\n\n').trim()
}

function extractOdtInline(xmlFragment: string): string {
  let s = xmlFragment
  s = s.replace(/<text:s\b[^>]*\bc="(\d+)"[^/]*\/>/gi, (_m, n: string) => {
    const raw = Number(n)
    const count = Number.isFinite(raw)
      ? Math.min(MAX_ODT_SPACE_REPEAT, Math.max(1, Math.trunc(raw)))
      : 1
    return ' '.repeat(count)
  })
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
  const budget: ZipInflateBudget = { used: 0 }
  const xml = entryText(entries, 'content.xml', budget)
  const blocks: string[] = []
  // Linear walk with cached table positions (avoid O(N^2) absent-tag rescans).
  let i = 0
  let tblDepth = 0
  let nextTblOpen = xml.indexOf('<table:table')
  let nextTblClose = xml.indexOf('</table:table>')
  while (i < xml.length) {
    let nextH = xml.indexOf('<text:h', i)
    while (nextH >= 0 && !isTagAt(xml, nextH, 'text:h')) {
      nextH = xml.indexOf('<text:h', nextH + 7)
    }
    let nextP = xml.indexOf('<text:p', i)
    while (nextP >= 0 && !isTagAt(xml, nextP, 'text:p')) {
      nextP = xml.indexOf('<text:p', nextP + 7)
    }
    while (nextTblOpen >= 0 && nextTblOpen < i) {
      nextTblOpen = xml.indexOf('<table:table', nextTblOpen + 12)
    }
    while (nextTblClose >= 0 && nextTblClose < i) {
      nextTblClose = xml.indexOf('</table:table>', nextTblClose + 14)
    }
    while (nextTblOpen >= 0 && !isTagAt(xml, nextTblOpen, 'table:table')) {
      nextTblOpen = xml.indexOf('<table:table', nextTblOpen + 12)
    }

    let next = -1
    let kind: 'h' | 'p' | 'tblOpen' | 'tblClose' | null = null
    const consider = (at: number, k: typeof kind) => {
      if (at < 0) return
      if (next < 0 || at < next) {
        next = at
        kind = k
      }
    }
    consider(nextH, 'h')
    consider(nextP, 'p')
    consider(nextTblOpen, 'tblOpen')
    consider(nextTblClose, 'tblClose')
    if (next < 0 || kind === null) break

    if (kind === 'tblClose') {
      tblDepth = Math.max(0, tblDepth - 1)
      i = next + 14
      nextTblClose = xml.indexOf('</table:table>', i)
      continue
    }

    if (kind === 'tblOpen') {
      if (tblDepth === 0) {
        const el = extractBalancedElement(xml, next, 'table:table')
        if (!el) break
        const md = odtTableToMarkdown(el.xml)
        if (md) blocks.push(md)
        i = el.end
        nextTblOpen = xml.indexOf('<table:table', i)
        nextTblClose = xml.indexOf('</table:table>', i)
        continue
      }
      tblDepth += 1
      i = next + 12
      nextTblOpen = xml.indexOf('<table:table', i)
      continue
    }

    const tag = kind === 'h' ? 'text:h' : 'text:p'
    const gt = xml.indexOf('>', next)
    if (gt < 0) break
    if (xml[gt - 1] === '/') {
      i = gt + 1
      continue
    }
    const closeTok = `</${tag}>`
    const closeAt = xml.indexOf(closeTok, gt + 1)
    if (closeAt < 0) break
    const end = closeAt + closeTok.length
    if (tblDepth === 0) {
      const attrs = xml.slice(next + tag.length + 1, gt)
      const inner = xml.slice(gt + 1, closeAt)
      if (kind === 'h') {
        const levelMatch = /text:outline-level="(\d+)"/i.exec(attrs)
        const level = Math.min(6, Math.max(1, Number(levelMatch?.[1] || 1)))
        const text = extractOdtInline(inner).replace(/\s+/g, ' ').trim()
        if (text) blocks.push(`${'#'.repeat(level)} ${text}`)
      } else {
        const text = extractOdtInline(inner).trim()
        if (text) blocks.push(text)
      }
    }
    i = end
  }
  return blocks.join('\n\n').trim()
}

function inflatePdfStream(data: Uint8Array, maxBytes: number): Uint8Array {
  const cap = Math.min(MAX_PDF_STREAM_INFLATED, Math.max(0, maxBytes))
  if (cap <= 0) {
    throw new FundusZipGuardError('ZIP_BOMB_SIZE', 'PDF inflated payload exceeds size cap')
  }
  try {
    const out = inflateSync(Buffer.from(data), { maxOutputLength: cap })
    return new Uint8Array(out.buffer, out.byteOffset, out.byteLength)
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code
    if (code === 'ERR_BUFFER_TOO_LARGE') {
      throw new FundusZipGuardError('ZIP_BOMB_SIZE', 'PDF stream exceeds size cap')
    }
    try {
      const out = inflateRawSync(Buffer.from(data), { maxOutputLength: cap })
      return new Uint8Array(out.buffer, out.byteOffset, out.byteLength)
    } catch (err2) {
      const code2 = (err2 as NodeJS.ErrnoException).code
      if (code2 === 'ERR_BUFFER_TOO_LARGE') {
        throw new FundusZipGuardError('ZIP_BOMB_SIZE', 'PDF stream exceeds size cap')
      }
      throw err2
    }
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

function resolveIndirectPdfLength(
  refId: number,
  objs: ReadonlyMap<number, ParsedPdfObject>,
  ascii: string,
): number | null {
  const existing = objs.get(refId)
  if (existing) {
    const n = Number.parseInt(existing.body.trim(), 10)
    if (Number.isFinite(n) && n >= 0) return n
  }
  const re = new RegExp(`\\b${refId}\\s+\\d+\\s+obj\\s+(\\d+)\\s*endobj`, 'm')
  const m = re.exec(ascii)
  if (m) {
    const n = Number(m[1])
    if (Number.isFinite(n) && n >= 0) return n
  }
  return null
}

function stripPdfStreamTrailingNewline(data: Uint8Array): Uint8Array {
  if (data.length >= 1 && data[data.length - 1] === 0x0a) {
    const end =
      data.length - (data.length >= 2 && data[data.length - 2] === 0x0d ? 2 : 1)
    return data.subarray(0, end)
  }
  return data
}

function parsePdfObjects(bytes: Uint8Array): Map<number, ParsedPdfObject> {
  const ascii = Buffer.from(bytes).toString('latin1')
  const objs = new Map<number, ParsedPdfObject>()
  let inflatedTotal = 0
  const objRe = /(\d+)\s+\d+\s+obj\b([\s\S]*?)endobj/g
  let m: RegExpExecArray | null
  while ((m = objRe.exec(ascii)) !== null) {
    const id = Number(m[1])
    const body = m[2] || ''
    let streamText: string | null = null
    const sm = /([\s\S]*?)stream\r?\n([\s\S]*?)endstream/.exec(body)
    if (sm) {
      const dict = sm[1] || ''
      let data: Uint8Array = Buffer.from(sm[2] || '', 'latin1')
      // Check indirect /Length N G R FIRST so multi-digit N (e.g. /Length 15 0 R)
      // can never backtrack (\d+) into a bogus 1-digit direct length!
      const indirectLen = /\/Length\s+(\d+)\s+\d+\s+R\b/.exec(dict)
      const directLen = !indirectLen ? /\/Length\s+(\d+)\b(?!\s+\d+\s+R\b)/.exec(dict) : null
      if (indirectLen) {
        const refId = Number(indirectLen[1])
        const resolved =
          Number.isFinite(refId) && refId >= 0
            ? resolveIndirectPdfLength(refId, objs, ascii)
            : null
        if (resolved !== null && resolved <= data.length) {
          data = data.subarray(0, resolved)
        } else {
          data = stripPdfStreamTrailingNewline(data)
        }
      } else if (directLen) {
        const len = Number(directLen[1])
        if (Number.isFinite(len) && len >= 0 && len <= data.length) {
          data = data.subarray(0, len)
        }
      } else {
        data = stripPdfStreamTrailingNewline(data)
      }
      if (/\/FlateDecode\b/.test(dict)) {
        try {
          const remaining = MAX_PDF_TOTAL_INFLATED - inflatedTotal
          const inflated = inflatePdfStream(data, remaining)
          inflatedTotal += inflated.length
          streamText = Buffer.from(inflated).toString('latin1')
        } catch {
          streamText = null
        }
      } else {
        streamText = Buffer.from(data).toString('latin1')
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
