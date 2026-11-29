import type { PlateTone } from '../shared/types.ts'
import { PlateCompileError } from '../shared/types.ts'

export const PLATES_PALETTE = {
  bg: '#FAF7F2',
  cardBg: '#FFFFFF',
  subtleBg: '#F3EDE2',
  ink: '#1C1917',
  inkMuted: '#57534E',
  gridLine: '#E3DCD0',
  axisLine: '#78716C',
  writeRule: '#CFC6B8',
  borderSoft: '#E3DCD0',
  verified: '#3D6B4F',
  vermilion: '#B3402A',
  slate: '#2B5B84',
  sage: '#3D6B4F',
  accentFill: '#FDF3F1',
  verifiedFill: '#EFF6F1',
  infoFill: '#EEF4F9',
  mutedBorder: '#8A8379',
  barSolid: '#2E2A27',
} as const

export type SeriesMarker = 'circle' | 'square' | 'diamond' | 'triangle'

export interface SeriesStyle {
  readonly name: string
  readonly hex: string
  readonly dasharray: string | null
  readonly marker: SeriesMarker
  readonly barFill: string
  readonly patternId: string | null
}

export const SERIES_STYLES: readonly SeriesStyle[] = [
  {
    name: 'ink',
    hex: '#1C1917',
    dasharray: null,
    marker: 'circle',
    barFill: '#2E2A27',
    patternId: null,
  },
  {
    name: 'slate',
    hex: '#2B5B84',
    dasharray: '7,4',
    marker: 'square',
    barFill: '#2B5B84',
    patternId: 'plt-pat-1',
  },
  {
    name: 'vermilion',
    hex: '#B3402A',
    dasharray: '2.5,3.5',
    marker: 'diamond',
    barFill: '#B3402A',
    patternId: 'plt-pat-2',
  },
  {
    name: 'sage',
    hex: '#3D6B4F',
    dasharray: '9,3.5,2.5,3.5',
    marker: 'triangle',
    barFill: '#3D6B4F',
    patternId: 'plt-pat-3',
  },
]

export interface ToneStyle {
  readonly fill: string
  readonly border: string
  readonly strokeWidth: number
  readonly dasharray: string | null
}

const TONE_STYLES: Record<PlateTone, ToneStyle> = {
  default: { fill: '#FFFFFF', border: '#1C1917', strokeWidth: 1.2, dasharray: null },
  accent: { fill: '#FDF3F1', border: '#B3402A', strokeWidth: 1.6, dasharray: null },
  verified: { fill: '#EFF6F1', border: '#3D6B4F', strokeWidth: 1.5, dasharray: null },
  info: { fill: '#EEF4F9', border: '#2B5B84', strokeWidth: 1.5, dasharray: null },
  muted: { fill: '#F3EDE2', border: '#8A8379', strokeWidth: 1, dasharray: '4,3' },
}

const TONE_ALIASES: Record<string, PlateTone> = {
  default: 'default',
  accent: 'accent',
  warn: 'accent',
  correction: 'accent',
  verified: 'verified',
  positive: 'verified',
  info: 'info',
  muted: 'muted',
}

export function normalizeTone(raw: string | undefined | null): PlateTone {
  if (!raw) return 'default'
  const key = raw.trim().toLowerCase()
  return TONE_ALIASES[key] ?? 'default'
}

export function isValidToneToken(raw: string): boolean {
  return Object.prototype.hasOwnProperty.call(TONE_ALIASES, raw.trim().toLowerCase())
}

export function toneStyle(tone: PlateTone): ToneStyle {
  return TONE_STYLES[tone]
}

/** Reserved Typst block-anchor hexes: #010000..#ff0000 (and 3-digit #f00..#100 equivalents). */
export function isReservedTypstAnchorHex(hex: string): boolean {
  const h = hex.trim().toLowerCase()
  if (/^#(?!000000)[0-9a-f]{2}0000$/i.test(h)) return true
  // 3-digit: #f00, #e00, ... #100 (but not #000)
  const m3 = /^#([0-9a-f])00$/i.exec(h)
  if (m3) {
    const nibble = parseInt(m3[1]!, 16)
    return nibble >= 1
  }
  return false
}

const FILL_STROKE_HEX_RE = /(?:fill|stroke)\s*=\s*["'](#(?:[0-9a-f]{3}|[0-9a-f]{6}))["']/gi

export function assertSafeSvgMarkup(svg: string): void {
  FILL_STROKE_HEX_RE.lastIndex = 0
  let m: RegExpExecArray | null
  while ((m = FILL_STROKE_HEX_RE.exec(svg)) !== null) {
    const hex = m[1]!
    if (isReservedTypstAnchorHex(hex)) {
      throw new PlateCompileError(
        'PLATES_RESERVED_HEX',
        `Reserved Typst anchor hex "${hex}" is forbidden in plate SVG fill/stroke.`,
      )
    }
  }
}

/** Hatch pattern defs for multi-series bar/stacked-bar charts. */
export function hatchPatternDefs(seriesCount: number): string {
  if (seriesCount <= 1) return ''
  const parts: string[] = ['<defs>']
  if (seriesCount > 1) {
    parts.push(
      `<pattern id="plt-pat-1" patternUnits="userSpaceOnUse" width="6" height="6">` +
        `<rect width="6" height="6" fill="#2B5B84"/>` +
        `<path d="M0 6 L6 0" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="1.2"/>` +
        `</pattern>`,
    )
  }
  if (seriesCount > 2) {
    parts.push(
      `<pattern id="plt-pat-2" patternUnits="userSpaceOnUse" width="6" height="6">` +
        `<rect width="6" height="6" fill="#B3402A"/>` +
        `<path d="M0 0 L6 6" stroke="#FFFFFF" stroke-opacity="0.25" stroke-width="1.2"/>` +
        `</pattern>`,
    )
  }
  if (seriesCount > 3) {
    parts.push(
      `<pattern id="plt-pat-3" patternUnits="userSpaceOnUse" width="6" height="6">` +
        `<rect width="6" height="6" fill="#3D6B4F"/>` +
        `<path d="M0 3 H6" stroke="#FFFFFF" stroke-opacity="0.3" stroke-width="1.2"/>` +
        `</pattern>`,
    )
  }
  parts.push(
    `<marker id="plt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
      `<path d="M 0 0 L 10 5 L 0 10 z" fill="#1C1917"/>` +
      `</marker>`,
  )
  parts.push(
    `<marker id="plt-arrow-muted" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">` +
      `<path d="M 0 0 L 10 5 L 0 10 z" fill="#57534E"/>` +
      `</marker>`,
  )
  parts.push('</defs>')
  return parts.join('')
}

export function arrowMarkerDefs(): string {
  return (
    `<defs>` +
    `<marker id="plt-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
    `<path d="M 0 0 L 10 5 L 0 10 z" fill="#1C1917"/>` +
    `</marker>` +
    `<marker id="plt-arrow-verified" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">` +
    `<path d="M 0 0 L 10 5 L 0 10 z" fill="#3D6B4F"/>` +
    `</marker>` +
    `</defs>`
  )
}
