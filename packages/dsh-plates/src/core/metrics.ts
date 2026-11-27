const NARROW = new Set(`iljI!|.,:;'\`()[]`.split(''))
const SEMI_NARROW = new Set(`ftr-/"` .split(''))
const DIGITS = new Set('0123456789+=<>~^'.split(''))
const WIDE_LOWER = new Set(['m', 'w', 'ß'])
const WIDE_UPPER = new Set(['M', 'W', '%', '@', '&', '—', '…'])
const STD_LOWER = new Set('abcdefghknopqstuvxyzäöü'.split('')) // a-e g h k n-q s u-z + umlauts; m/w handled above
const STD_UPPER = new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ'.split(''))

function charAdvance(ch: string): number {
  if (ch === ' ') return 0.28
  if (NARROW.has(ch)) return 0.3
  if (SEMI_NARROW.has(ch)) return 0.36
  if (DIGITS.has(ch)) return 0.56
  if (WIDE_LOWER.has(ch)) return 0.8
  if (WIDE_UPPER.has(ch)) return 0.9
  if (STD_LOWER.has(ch)) return 0.54
  if (STD_UPPER.has(ch) && !WIDE_UPPER.has(ch)) {
    // Standard uppercase A-H J-L N-V X-Z Ä Ö Ü = 0.69; M W already handled
    return 0.69
  }
  return 0.75
}

export function measureTextPx(text: string, fontSizePx: number, bold = false): number {
  let em = 0
  for (const ch of text) {
    em += charAdvance(ch)
  }
  return em * fontSizePx * (bold ? 1.07 : 1.02)
}

function splitLongToken(token: string, maxWidthPx: number, fontSizePx: number, bold: boolean): string[] {
  // Prefer existing - / boundaries
  const segs = token.split(/(?<=[-/])|(?=[-/])/).filter((s) => s.length > 0)
  const out: string[] = []
  let buf = ''
  const flush = () => {
    if (buf) out.push(buf)
    buf = ''
  }
  for (const seg of segs.length > 1 ? segs : [token]) {
    if (!buf) {
      buf = seg
      continue
    }
    if (measureTextPx(buf + seg, fontSizePx, bold) <= maxWidthPx) {
      buf += seg
    } else {
      flush()
      buf = seg
    }
  }
  flush()

  // Hard-slice any remaining oversize segment by character width with '-'
  const hard: string[] = []
  for (const piece of out.length ? out : [token]) {
    if (measureTextPx(piece, fontSizePx, bold) <= maxWidthPx) {
      hard.push(piece)
      continue
    }
    let cur = ''
    for (const ch of piece) {
      const trial = cur + ch
      const withHyphen = trial + '-'
      if (cur && measureTextPx(withHyphen, fontSizePx, bold) > maxWidthPx) {
        hard.push(cur + '-')
        cur = ch
      } else {
        cur = trial
      }
    }
    if (cur) hard.push(cur)
  }
  return hard
}

function truncateToFit(line: string, maxWidthPx: number, fontSizePx: number, bold: boolean): string {
  const ell = '…'
  if (measureTextPx(line, fontSizePx, bold) <= maxWidthPx) return line
  let cur = line
  while (cur.length > 0 && measureTextPx(cur + ell, fontSizePx, bold) > maxWidthPx) {
    cur = cur.slice(0, -1)
  }
  return cur + ell
}

export function wrapTextLines(
  text: string,
  maxWidthPx: number,
  fontSizePx: number,
  opts?: { bold?: boolean; maxLines?: number },
): string[] {
  const bold = opts?.bold ?? false
  const maxLines = opts?.maxLines
  const normalized = String(text).replace(/\s+/g, ' ').trim()
  if (!normalized) return []
  if (maxWidthPx <= 0) return [normalized]

  const words = normalized.split(' ')
  const lines: string[] = []
  let cur = ''

  const pushLine = (line: string) => {
    if (line) lines.push(line)
  }

  for (const word of words) {
    const pieces =
      measureTextPx(word, fontSizePx, bold) > maxWidthPx
        ? splitLongToken(word, maxWidthPx, fontSizePx, bold)
        : [word]

    for (const piece of pieces) {
      const trial = cur ? `${cur} ${piece}` : piece
      if (measureTextPx(trial, fontSizePx, bold) <= maxWidthPx) {
        cur = trial
      } else {
        pushLine(cur)
        cur = piece
        if (maxLines !== undefined && lines.length >= maxLines) {
          // Overshot — truncate last kept
          lines[maxLines - 1] = truncateToFit(lines[maxLines - 1]!, maxWidthPx, fontSizePx, bold)
          return lines.slice(0, maxLines)
        }
      }
    }
  }
  pushLine(cur)

  if (maxLines !== undefined && lines.length > maxLines) {
    const kept = lines.slice(0, maxLines)
    kept[maxLines - 1] = truncateToFit(kept[maxLines - 1]!, maxWidthPx, fontSizePx, bold)
    return kept
  }
  return lines
}

export function canvasWidth(size: 'full' | 'side'): number {
  return size === 'side' ? 260 : 680
}

export function canvasPad(size: 'full' | 'side'): number {
  return size === 'side' ? 12 : 20
}
