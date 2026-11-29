import { MIN_SVG_DIM } from '../shared/types.ts'

export const FONT_SANS = "'Liberation Sans', Arial, Helvetica, sans-serif"
export const FONT_SERIF = "'Liberation Serif', Georgia, serif"
export const FONT_MONO = "'Liberation Mono', monospace"

const ILLEGAL_XML = /[\x00-\x08\x0B\x0C\x0E-\x1F\uFFFE\uFFFF]/g

export function escapeXml(raw: string): string {
  return String(raw)
    .replace(ILLEGAL_XML, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function fnv1a32(seedStr: string): number {
  let h = 0x811c9dc5
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** Deterministic Fisher–Yates via xorshift32; never returns identity when n ≥ 2. */
export function seededShuffle<T>(items: readonly T[], seedStr: string): T[] {
  const arr = items.slice()
  if (arr.length < 2) return arr
  let state = fnv1a32(seedStr) || 1
  const next = (): number => {
    state ^= state << 13
    state ^= state >>> 17
    state ^= state << 5
    return state >>> 0
  }
  for (let i = arr.length - 1; i > 0; i--) {
    const j = next() % (i + 1)
    const tmp = arr[i]!
    arr[i] = arr[j]!
    arr[j] = tmp
  }
  let identity = true
  for (let i = 0; i < arr.length; i++) {
    if (arr[i] !== items[i]) {
      identity = false
      break
    }
  }
  if (identity) {
    const tmp = arr[0]!
    arr[0] = arr[1]!
    arr[1] = tmp
  }
  return arr
}

export interface SvgRootOpts {
  readonly widthPx: number
  readonly heightPx: number
  readonly ariaLabel: string
  readonly body: string
  readonly defs?: string
}

export function buildSvgRoot(opts: SvgRootOpts): string {
  const w = Math.max(MIN_SVG_DIM, Math.round(opts.widthPx))
  const h = Math.max(MIN_SVG_DIM, Math.round(opts.heightPx))
  const label = escapeXml(opts.ariaLabel)
  const defs = opts.defs ?? ''
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${label}">` +
    defs +
    opts.body +
    `</svg>`
  )
}

export function bgRect(widthPx: number, heightPx: number): string {
  return `<rect x="0" y="0" width="${widthPx}" height="${heightPx}" rx="6" fill="#FAF7F2" stroke="#E3DCD0" stroke-width="1"/>`
}

export function textEl(
  x: number,
  y: number,
  content: string,
  opts: {
    size?: number
    bold?: boolean
    fill?: string
    anchor?: 'start' | 'middle' | 'end'
    font?: 'sans' | 'serif' | 'mono'
    italic?: boolean
  } = {},
): string {
  const size = opts.size ?? 12
  const fill = opts.fill ?? '#1C1917'
  const anchor = opts.anchor ?? 'start'
  const font =
    opts.font === 'serif' ? FONT_SERIF : opts.font === 'mono' ? FONT_MONO : FONT_SANS
  const style = opts.italic ? ' font-style="italic"' : ''
  const safeWeight = opts.font === 'serif' ? '400' : opts.bold ? '700' : '400'
  return (
    `<text x="${round2(x)}" y="${round2(y)}" font-family="${font}" font-size="${size}" ` +
    `font-weight="${safeWeight}" fill="${fill}" text-anchor="${anchor}"${style}>${escapeXml(content)}</text>`
  )
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100
}
