import {
  PlateCompileError,
  type ChartType,
  type ExerciseVariant,
  type FlowDirection,
  type FlowLayout,
  type PlateTone,
  type TimelineOrientation,
} from '../shared/types.ts'
import { isValidToneToken, normalizeTone } from './palette.ts'

export interface ParsedTimelineEvent {
  readonly date: string
  readonly title: string
  readonly detail?: string
  readonly tone: PlateTone
  /** Accented station (#E7): sage border + tinted header + larger filled node. */
  readonly highlight?: boolean
}

const HIGHLIGHT_TOKENS = new Set([
  'highlight',
  'hint',
  'accent',
  'focus',
  'true',
  '*',
])

export function isHighlightToken(raw: string | undefined | null): boolean {
  if (!raw) return false
  return HIGHLIGHT_TOKENS.has(raw.trim().toLowerCase())
}

export interface ParsedEraBand {
  readonly start: string
  readonly end: string
  readonly label: string
}

export interface ParsedChartSeries {
  readonly name: string
  readonly values: readonly number[]
}

export interface ParsedFlowNode {
  readonly id: string
  readonly label: string
  readonly sublabel?: string
  readonly tone: PlateTone
}

export type FlowEdgeKind = 'forward' | 'dashed' | 'bidirectional'

export interface ParsedFlowEdge {
  readonly fromId: string
  readonly toId: string
  readonly label?: string
  readonly kind: FlowEdgeKind
}

export interface ParsedMatchingItem {
  readonly left: string
  readonly right: string
}

export interface ParsedSequenceItem {
  readonly label: string
  readonly solution?: string
}

export interface ParsedVennItem {
  readonly zone: 'left' | 'right' | 'both'
  readonly text: string
}

export function parseTimelineEvent(raw: string, index: number): ParsedTimelineEvent {
  const parts = String(raw).split('|').map((p) => p.trim())
  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw new PlateCompileError(
      'PLATES_INVALID_EVENT',
      `Event #${index + 1} must follow "DATE | TITLE | DETAIL? | HIGHLIGHT|TONE?".`,
    )
  }

  let date = parts[0]!
  let title = parts[1]!
  let detail: string | undefined
  let tone: PlateTone = 'default'
  let highlight = false

  if (parts.length === 3) {
    if (isHighlightToken(parts[2]!)) highlight = true
    else if (isValidToneToken(parts[2]!)) tone = normalizeTone(parts[2])
    else detail = parts[2]
  } else if (parts.length === 4) {
    detail = parts[2] || undefined
    if (isHighlightToken(parts[3]!)) highlight = true
    else if (isValidToneToken(parts[3]!)) tone = normalizeTone(parts[3])
  } else if (parts.length > 4) {
    const last = parts[parts.length - 1]!
    if (isHighlightToken(last)) {
      highlight = true
      detail = parts.slice(2, -1).join(' | ')
    } else if (isValidToneToken(last)) {
      tone = normalizeTone(last)
      detail = parts.slice(2, -1).join(' | ')
    } else {
      detail = parts.slice(2).join(' | ')
    }
  }

  if (!date || !title) {
    throw new PlateCompileError(
      'PLATES_INVALID_EVENT',
      `Event #${index + 1} must follow "DATE | TITLE | DETAIL? | HIGHLIGHT|TONE?".`,
    )
  }

  return { date, title, detail, tone, ...(highlight ? { highlight: true } : {}) }
}

export function parseEraBand(raw: string): ParsedEraBand {
  const parts = String(raw).split('|').map((p) => p.trim())
  if (parts.length < 3 || !parts[0] || !parts[1] || !parts[2]) {
    throw new PlateCompileError(
      'PLATES_INVALID_SPEC',
      'eraBands items must follow "START | END | ERA_LABEL".',
    )
  }
  return { start: parts[0]!, end: parts[1]!, label: parts.slice(2).join(' | ') }
}

export function parseChartSeries(
  raw: string,
  index: number,
  expectedLen: number,
  alone: boolean,
): ParsedChartSeries {
  const s = String(raw)
  const colon = s.indexOf(':')
  let name = ''
  let valuesPart = s
  if (colon >= 0) {
    name = s.slice(0, colon).trim()
    valuesPart = s.slice(colon + 1).trim()
  } else if (!alone) {
    name = `Series ${index + 1}`
  }

  const toks = valuesPart.split(',').map((t) => t.trim()).filter((t) => t.length > 0)
  const values: number[] = []
  for (const tok of toks) {
    const n = Number(tok)
    if (!Number.isFinite(n)) {
      throw new PlateCompileError(
        'PLATES_INVALID_NUMBER',
        `Series "${name || index + 1}" contains non-finite value "${tok}".`,
      )
    }
    values.push(n)
  }

  if (values.length !== expectedLen) {
    throw new PlateCompileError(
      'PLATES_SERIES_LENGTH_MISMATCH',
      `Series "${name || `Series ${index + 1}`}" has ${values.length} values, expected ${expectedLen} to match xLabels.`,
    )
  }

  return { name, values }
}

export function parseFlowNode(
  raw: string,
  index: number,
  seen: Set<string>,
  opts?: { hasExplicitId?: boolean },
): ParsedFlowNode {
  const parts = String(raw).split('|').map((p) => p.trim())
  const explicitId = opts?.hasExplicitId ?? parts.length >= 2

  if (!explicitId || parts.length === 1) {
    const label = parts[0] ?? ''
    if (!label) {
      throw new PlateCompileError(
        'PLATES_INVALID_SPEC',
        `Node #${index + 1} must follow "id | Label | Sublabel? | tone?".`,
      )
    }
    let n = index + 1
    let autoId = `n${n}`
    while (seen.has(autoId)) {
      n += 1
      autoId = `n${n}`
    }
    seen.add(autoId)

    let sublabel: string | undefined
    let tone: PlateTone = 'default'
    if (parts.length === 2) {
      if (isValidToneToken(parts[1]!)) tone = normalizeTone(parts[1])
      else sublabel = parts[1] || undefined
    } else if (parts.length >= 3) {
      const last = parts[parts.length - 1]!
      if (isValidToneToken(last)) {
        tone = normalizeTone(last)
        sublabel = parts.slice(1, -1).join(' | ') || undefined
      } else {
        sublabel = parts.slice(1).join(' | ') || undefined
      }
    }
    return { id: autoId, label, sublabel, tone }
  }

  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw new PlateCompileError(
      'PLATES_INVALID_SPEC',
      `Node #${index + 1} must follow "id | Label | Sublabel? | tone?".`,
    )
  }
  const id = parts[0]!
  if (seen.has(id)) {
    throw new PlateCompileError('PLATES_DUPLICATE_NODE', `Duplicate node id "${id}".`)
  }
  seen.add(id)

  let label = parts[1]!
  let sublabel: string | undefined
  let tone: PlateTone = 'default'

  if (parts.length === 3) {
    if (isValidToneToken(parts[2]!)) tone = normalizeTone(parts[2])
    else sublabel = parts[2]
  } else if (parts.length >= 4) {
    sublabel = parts[2] || undefined
    const last = parts[parts.length - 1]!
    if (isValidToneToken(last)) tone = normalizeTone(last)
    if (parts.length > 4) sublabel = parts.slice(2, -1).join(' | ')
  }

  return { id, label, sublabel, tone }
}

export function extractFlowEdgeEndpoints(raw: string): [string, string] | null {
  const s = String(raw).trim()
  const arrow = s.includes('<->') ? '<->' : s.includes('-->') ? '-->' : s.includes('->') ? '->' : null
  if (!arrow) return null
  const [left] = s.split('|')
  const [fromRaw, toRaw] = (left ?? '').split(arrow)
  const from = (fromRaw ?? '').trim()
  const to = (toRaw ?? '').trim()
  return from && to ? [from, to] : null
}

export function parseFlowEdge(
  raw: string,
  known: Set<string>,
  aliasMap?: ReadonlyMap<string, string>,
): ParsedFlowEdge {
  const s = String(raw).trim()
  let kind: FlowEdgeKind = 'forward'
  let arrow = '->'
  if (s.includes('<->')) {
    kind = 'bidirectional'
    arrow = '<->'
  } else if (s.includes('-->')) {
    kind = 'dashed'
    arrow = '-->'
  } else if (s.includes('->')) {
    kind = 'forward'
    arrow = '->'
  } else {
    throw new PlateCompileError(
      'PLATES_INVALID_SPEC',
      `Edge "${raw}" must use "fromId -> toId | label?", "-->", or "<->".`,
    )
  }

  const [left, ...rest] = s.split('|')
  const label = rest.length ? rest.join('|').trim() || undefined : undefined
  const [fromRaw, toRaw] = left!.split(arrow)
  const rawFrom = (fromRaw ?? '').trim()
  const rawTo = (toRaw ?? '').trim()
  if (!rawFrom || !rawTo) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', `Edge "${raw}" missing from/to ids.`)
  }
  const fromId = aliasMap?.get(rawFrom) ?? rawFrom
  const toId = aliasMap?.get(rawTo) ?? rawTo
  if (!known.has(fromId) || !known.has(toId)) {
    throw new PlateCompileError(
      'PLATES_UNKNOWN_NODE',
      `Edge references unknown node "${!known.has(fromId) ? rawFrom : rawTo}".`,
    )
  }
  return { fromId, toId, label, kind }
}

export function parseMatchingItem(raw: string, index: number): ParsedMatchingItem {
  const s = String(raw)
  const sep = s.includes('<=>') ? '<=>' : s.includes('|') ? '|' : null
  if (!sep) {
    throw new PlateCompileError(
      'PLATES_INVALID_SPEC',
      `Matching item #${index + 1} must follow "LEFT_PROMPT | RIGHT_MATCH" (or "Left Term <=> Right Match").`,
    )
  }
  const parts = s.split(sep)
  const left = parts[0]!.trim()
  const right = parts.slice(1).join(sep).trim()
  if (!left || !right) {
    throw new PlateCompileError(
      'PLATES_INVALID_SPEC',
      `Matching item #${index + 1} must follow "LEFT_PROMPT | RIGHT_MATCH" (or "Left Term <=> Right Match").`,
    )
  }
  return { left, right }
}

export function parseSequenceItem(raw: string): ParsedSequenceItem {
  const parts = String(raw).split('|').map((p) => p.trim())
  return { label: parts[0] || String(raw).trim(), solution: parts[1] || undefined }
}

export function parseVennItem(raw: string, index: number): ParsedVennItem {
  const parts = String(raw).split('|').map((p) => p.trim())
  if (parts.length < 2) {
    throw new PlateCompileError(
      'PLATES_INVALID_SPEC',
      `Venn item #${index + 1} must follow "left|both|right | text".`,
    )
  }
  const zoneRaw = parts[0]!.toLowerCase()
  const zone =
    zoneRaw === 'left' || zoneRaw === 'a'
      ? 'left'
      : zoneRaw === 'right' || zoneRaw === 'b'
        ? 'right'
        : zoneRaw === 'both' || zoneRaw === 'overlap'
          ? 'both'
          : null
  if (!zone) {
    throw new PlateCompileError(
      'PLATES_INVALID_SPEC',
      `Venn item #${index + 1} zone must be left, right, or both.`,
    )
  }
  return { zone, text: parts.slice(1).join(' | ') }
}

export function assertTitle(title: unknown): string {
  const t = String(title ?? '').trim()
  if (t.length < 1 || t.length > 140) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'title must be 1..140 characters.')
  }
  return t
}

export function assertChartType(v: unknown): ChartType {
  const ok = ['bar', 'horizontal-bar', 'stacked-bar', 'line'] as const
  if (typeof v !== 'string' || !(ok as readonly string[]).includes(v)) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', `chartType must be one of ${ok.join(', ')}.`)
  }
  return v as ChartType
}

export function assertFlowLayout(v: unknown): FlowLayout {
  const ok = ['linear', 'layered', 'cause-effect', 'cycle', 'matrix-2x2'] as const
  if (typeof v !== 'string' || !(ok as readonly string[]).includes(v)) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', `layout must be one of ${ok.join(', ')}.`)
  }
  return v as FlowLayout
}

export function assertExerciseVariant(v: unknown): ExerciseVariant {
  const ok = ['matching', 'sequence-boxes', 'venn-2', 'word-bank'] as const
  if (typeof v !== 'string' || !(ok as readonly string[]).includes(v)) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', `variant must be one of ${ok.join(', ')}.`)
  }
  return v as ExerciseVariant
}

export function assertOrientation(v: unknown): TimelineOrientation {
  if (v === undefined || v === null) return 'auto'
  const ok = ['auto', 'horizontal', 'vertical'] as const
  if (typeof v !== 'string' || !(ok as readonly string[]).includes(v)) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', `orientation must be auto|horizontal|vertical.`)
  }
  return v as TimelineOrientation
}

export function assertDirection(v: unknown): FlowDirection {
  if (v === undefined || v === null) return 'LR'
  if (v !== 'LR' && v !== 'TB') {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'direction must be LR or TB.')
  }
  return v
}
