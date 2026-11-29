export interface PassageChunk {
  readonly ordinal: number
  readonly sectionHeading: string
  readonly locator: string
  readonly body: string
}

export interface ChunkOptions {
  readonly maxPassageChars?: number
  readonly locatorPrefix?: string
}

const HEADING_RE = /^(#{1,4})\s+(.+)$/

/**
 * Deterministic MediaWiki (`.wiki`) preprocessor (CR-003 §1.1):
 * - Converts `== Heading ==` .. `===== Heading =====` into Markdown `#`..`####` headings
 *   so `chunkTextIntoPassages` populates `sectionHeading` cleanly.
 * - Strips leading `:` / `;` MediaWiki definition/indent markers.
 * - Unwraps internal wiki links `[[target|label]]` / `[[label]]` -> `label`.
 * - Strips MediaWiki `'''` bold and `''` italic quote wrappers.
 */
export function preprocessWikiText(raw: string): string {
  let s = raw.normalize('NFC').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  s = s.replace(/^[ \t]*(={2,5})[ \t]*(.+?)[ \t]*\1[ \t]*$/gm, (_m, eqs: string, title: string) => {
    const cleanTitle = title
      .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
      .replace(/'{2,5}/g, '')
      .trim()
    const level = Math.min(4, Math.max(1, eqs.length - 1))
    return `${'#'.repeat(level)} ${cleanTitle}`
  })
  s = s.replace(/^[ \t]*[:;]+[ \t]?/gm, '')
  s = s.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  s = s.replace(/'{2,5}/g, '')
  return s
}

function stripFrontmatter(text: string): string {
  if (!text.startsWith('---\n') && !text.startsWith('---\r\n')) return text
  const end = text.indexOf('\n---', 4)
  if (end < 0) return text
  const after = text.slice(end + 4)
  return after.replace(/^\r?\n/, '')
}

function splitParagraphs(sectionText: string): string[] {
  // Keep fenced code blocks and tables intact as single paragraphs.
  const lines = sectionText.split('\n')
  const paras: string[] = []
  let buf: string[] = []
  let inFence = false

  const flush = () => {
    const t = buf.join('\n').trim()
    if (t) paras.push(t)
    buf = []
  }

  for (const line of lines) {
    if (/^```/.test(line)) {
      inFence = !inFence
      buf.push(line)
      continue
    }
    if (!inFence && line.trim() === '') {
      flush()
      continue
    }
    buf.push(line)
  }
  flush()
  return paras
}

function splitOversized(para: string, maxChars: number): string[] {
  const hard = Math.floor(maxChars * 1.5)
  const softMax = maxChars
  const fallback = Math.floor(maxChars * 1.75)
  if (para.length <= hard) return [para]

  const parts: string[] = []
  let rest = para
  while (rest.length > softMax) {
    const window = rest.slice(0, softMax)
    const sentenceSplit = window.match(/^[\s\S]*?[.!?](?=\s+[A-ZÄÖÜ"„0-9])/)
    let cut = 0
    if (sentenceSplit && sentenceSplit[0].length >= Math.floor(maxChars * 0.4)) {
      cut = sentenceSplit[0].length
    } else {
      const ws = rest.slice(0, fallback).lastIndexOf(' ')
      cut = ws > 0 ? ws : Math.min(fallback, rest.length)
      if (cut <= 0) cut = Math.min(fallback, rest.length)
    }
    const piece = rest.slice(0, cut).trim()
    if (piece) parts.push(piece)
    rest = rest.slice(cut).trim()
  }
  if (rest) parts.push(rest)
  return parts.length ? parts : [para]
}

export function chunkTextIntoPassages(
  rawText: string,
  opts: ChunkOptions = {},
): PassageChunk[] {
  const maxPassageChars = opts.maxPassageChars ?? 900
  const locatorPrefix = opts.locatorPrefix

  let text = rawText.normalize('NFC').replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  text = stripFrontmatter(text)

  type Section = { heading: string; seq: number; body: string }
  const sections: Section[] = []
  let currentHeading = ''
  let sectionSeq = 1
  let buf: string[] = []

  const flushSection = () => {
    const body = buf.join('\n').trim()
    if (body || currentHeading) {
      sections.push({ heading: currentHeading, seq: sectionSeq, body })
    }
    buf = []
  }

  const lines = text.split('\n')
  let sawContent = false
  for (const line of lines) {
    const m = HEADING_RE.exec(line)
    if (m) {
      if (sawContent || buf.some((l) => l.trim()) || currentHeading) {
        flushSection()
        sectionSeq += 1
      } else if (!sawContent && !currentHeading) {
        // first heading — keep sectionSeq at 1
      }
      currentHeading = m[2]!.trim()
      sawContent = true
      continue
    }
    buf.push(line)
    if (line.trim()) sawContent = true
  }
  flushSection()

  if (sections.length === 0) {
    sections.push({ heading: '', seq: 1, body: text.trim() })
  }

  const chunks: PassageChunk[] = []
  let ordinal = 0

  for (const section of sections) {
    const paras = splitParagraphs(section.body)
    let packed: string[] = []
    let paraSeq = 0

    const emitPacked = () => {
      if (!packed.length) return
      paraSeq += 1
      const body = packed.join('\n\n')
      const locator = locatorPrefix
        ? `${locatorPrefix} ¶${ordinal + 1}`
        : `§${section.seq} ¶${paraSeq}`
      chunks.push({
        ordinal,
        sectionHeading: section.heading,
        locator,
        body,
      })
      ordinal += 1
      packed = []
    }

    for (const para of paras) {
      const pieces = splitOversized(para, maxPassageChars)
      for (const piece of pieces) {
        if (!packed.length) {
          packed.push(piece)
          continue
        }
        const combined = `${packed.join('\n\n')}\n\n${piece}`
        if (combined.length <= maxPassageChars) {
          packed.push(piece)
        } else {
          emitPacked()
          packed.push(piece)
        }
      }
    }
    emitPacked()
  }

  return chunks
}
