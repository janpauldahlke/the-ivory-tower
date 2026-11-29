import type { CompiledPlate, TimelineSpec } from '../../shared/types.ts'
import { PlateCompileError, WIDTH_FULL, WIDTH_SIDE } from '../../shared/types.ts'
import {
  parseEraBand,
  parseTimelineEvent,
  assertTitle,
  assertOrientation,
  type ParsedTimelineEvent,
  type ParsedEraBand,
} from '../dsl.ts'
import { canvasWidth, wrapTextLines } from '../metrics.ts'
import { assertSafeSvgMarkup, arrowMarkerDefs, toneStyle } from '../palette.ts'
import { bgRect, buildSvgRoot, round2, textEl } from '../xml.ts'
import { layoutChrome } from './_chrome.ts'

function resolveOrientation(
  spec: TimelineSpec,
  events: readonly ParsedTimelineEvent[],
): 'horizontal' | 'vertical' {
  const size = spec.size ?? 'full'
  if (size === 'side') return 'vertical'
  const ori = assertOrientation(spec.orientation)
  if (ori === 'horizontal') return 'horizontal'
  if (ori === 'vertical') return 'vertical'
  // auto
  if (
    size === 'full' &&
    events.length <= 6 &&
    events.every((e) => (e.detail?.length ?? 0) <= 90)
  ) {
    return 'horizontal'
  }
  return 'vertical'
}

const HIGHLIGHT_BORDER = '#3D6B4F'
const HIGHLIGHT_HEADER_TINT = '#EFF6F1'
const HIGHLIGHT_STROKE = 1.75
const HIGHLIGHT_DOT_R = 7.5

function renderCard(
  x: number,
  y: number,
  w: number,
  ev: ParsedTimelineEvent,
  titleSize: number,
): { svg: string; h: number } {
  const ts = toneStyle(ev.tone)
  const highlighted = !!ev.highlight
  const border = highlighted ? HIGHLIGHT_BORDER : ts.border
  const strokeWidth = highlighted ? HIGHLIGHT_STROKE : ts.strokeWidth
  const fill = highlighted ? HIGHLIGHT_HEADER_TINT : ts.fill
  const padX = 8
  const dateLines = wrapTextLines(ev.date, w - padX * 2, 10, { bold: true, maxLines: 1 })
  const titleLines = wrapTextLines(ev.title, w - padX * 2, titleSize, { bold: true, maxLines: 3 })
  const detailLines = ev.detail
    ? wrapTextLines(ev.detail, w - padX * 2, 10, { maxLines: 4 })
    : []
  let innerH = 8 + 14 + titleLines.length * (titleSize + 3) + detailLines.length * 12 + 8
  innerH = Math.max(innerH, 40)

  const parts: string[] = []
  parts.push(
    `<rect x="${round2(x)}" y="${round2(y)}" width="${round2(w)}" height="${round2(innerH)}" rx="5" ` +
      `fill="${fill}" stroke="${border}" stroke-width="${strokeWidth}"` +
      (!highlighted && ts.dasharray ? ` stroke-dasharray="${ts.dasharray}"` : '') +
      `/>`,
  )
  if (highlighted) {
    // Soft accent header tint band behind the date line (rx≠5 so card-bound probes stay clean).
    parts.push(
      `<rect x="${round2(x)}" y="${round2(y)}" width="${round2(w)}" height="22" rx="4" fill="${HIGHLIGHT_HEADER_TINT}" opacity="0.95"/>`,
    )
  }
  let ty = y + 16
  for (const line of dateLines) {
    parts.push(textEl(x + padX, ty, line, { size: 10, bold: true, fill: '#1C1917', font: 'mono' }))
    ty += 14
  }
  for (const line of titleLines) {
    parts.push(textEl(x + padX, ty, line, { size: titleSize, bold: true, fill: '#1C1917' }))
    ty += titleSize + 3
  }
  for (const line of detailLines) {
    parts.push(textEl(x + padX, ty, line, { size: 10, fill: '#57534E' }))
    ty += 12
  }
  return { svg: parts.join(''), h: innerH }
}

function renderNodeDot(cx: number, cy: number, ev: ParsedTimelineEvent): string {
  if (ev.highlight) {
    return (
      `<circle cx="${round2(cx)}" cy="${round2(cy)}" r="${HIGHLIGHT_DOT_R}" ` +
      `fill="${HIGHLIGHT_BORDER}" stroke="${HIGHLIGHT_BORDER}" stroke-width="1.5"/>`
    )
  }
  const ts = toneStyle(ev.tone)
  return (
    `<circle cx="${round2(cx)}" cy="${round2(cy)}" r="5.5" fill="${ts.fill}" stroke="${ts.border}" stroke-width="1.5"/>`
  )
}

function renderHorizontal(
  spec: TimelineSpec,
  events: readonly ParsedTimelineEvent[],
  eras: readonly ParsedEraBand[],
): CompiledPlate {
  const size = spec.size ?? 'full'
  const widthPx = canvasWidth(size)
  const chrome = layoutChrome(widthPx, size, spec.title, spec.subtitle, spec.caption)
  const N = events.length
  const margin = chrome.pad
  const cardW = Math.min(196, Math.floor((640 - 16) / Math.ceil(N / 2)) - 12)
  const usable = widthPx - margin * 2 - cardW
  const xs: number[] = []
  for (let i = 0; i < N; i++) {
    xs.push(margin + cardW / 2 + (N === 1 ? usable / 2 : (usable * i) / (N - 1)))
  }

  const cardTitleSize = 11
  const measured = events.map((ev) => {
    const r = renderCard(0, 0, cardW, ev, cardTitleSize)
    return r.h
  })
  let topCardMaxH = 0
  let botCardMaxH = 0
  for (let i = 0; i < N; i++) {
    if (i % 2 === 0) topCardMaxH = Math.max(topCardMaxH, measured[i]!)
    else botCardMaxH = Math.max(botCardMaxH, measured[i]!)
  }

  const stemLen = 22
  const spineY = chrome.headerBottom + topCardMaxH + stemLen
  const parts: string[] = [chrome.headerSvg]

  // Era bands behind spine
  for (const era of eras) {
    const si = resolveEraIndex(era.start, events)
    const ei = resolveEraIndex(era.end, events)
    if (si < 0 || ei < 0) continue
    const x1 = xs[Math.min(si, ei)]! - cardW / 2
    const x2 = xs[Math.max(si, ei)]! + cardW / 2
    parts.push(
      `<rect x="${round2(x1)}" y="${round2(spineY - 10)}" width="${round2(x2 - x1)}" height="20" rx="4" fill="#F3EDE2" opacity="0.85"/>`,
    )
    parts.push(
      textEl((x1 + x2) / 2, spineY - 14, era.label, {
        size: 9,
        fill: '#57534E',
        anchor: 'middle',
      }),
    )
  }

  // Spine
  const spineX0 = xs[0]!
  const spineX1 = xs[N - 1]!
  parts.push(
    `<line x1="${round2(spineX0)}" y1="${round2(spineY)}" x2="${round2(spineX1)}" y2="${round2(spineY)}" ` +
      `stroke="#1C1917" stroke-width="1.6" marker-end="url(#plt-arrow)"/>`,
  )

  for (let i = 0; i < N; i++) {
    const x = xs[i]!
    const top = i % 2 === 0
    const cardY = top ? spineY - stemLen - measured[i]! : spineY + stemLen
    const cardX = x - cardW / 2
    const stemY1 = top ? cardY + measured[i]! : spineY
    const stemY2 = top ? spineY : cardY
    parts.push(
      `<line x1="${round2(x)}" y1="${round2(stemY1)}" x2="${round2(x)}" y2="${round2(stemY2)}" stroke="#1C1917" stroke-width="1.2"/>`,
    )
    parts.push(renderNodeDot(x, spineY, events[i]!))
    const card = renderCard(cardX, cardY, cardW, events[i]!, cardTitleSize)
    parts.push(card.svg)
  }

  const contentBottom = spineY + stemLen + botCardMaxH + 8
  const foot = chrome.measureFooter(contentBottom)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs: arrowMarkerDefs(),
  })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'timeline' }
}

function resolveEraIndex(token: string, events: readonly ParsedTimelineEvent[]): number {
  const asNum = Number(token)
  if (Number.isInteger(asNum) && asNum >= 0 && asNum < events.length) return asNum
  const byDate = events.findIndex((e) => e.date === token)
  return byDate
}

function renderVertical(
  spec: TimelineSpec,
  events: readonly ParsedTimelineEvent[],
  eras: readonly ParsedEraBand[],
): CompiledPlate {
  const size = spec.size ?? 'full'
  const widthPx = canvasWidth(size)
  const chrome = layoutChrome(widthPx, size, spec.title, spec.subtitle, spec.caption)
  const pad = chrome.pad
  const dateColW = size === 'full' ? 108 : 64
  const spineX = pad + dateColW + 14
  const cardX = spineX + 16
  const cardW = widthPx - cardX - pad
  const titleSize = size === 'side' ? 11 : 12

  const parts: string[] = [chrome.headerSvg]
  let y = chrome.headerBottom
  const gap = 10
  const cardHeights: number[] = []
  const cardYs: number[] = []

  for (let i = 0; i < events.length; i++) {
    const ev = events[i]!
    const card = renderCard(cardX, y, cardW, ev, titleSize)
    cardHeights.push(card.h)
    cardYs.push(y)

    // Date on left rail
    const dateLines = wrapTextLines(ev.date, dateColW - 4, 10, { bold: true, maxLines: 2 })
    let dy = y + 14
    for (const line of dateLines) {
      parts.push(textEl(spineX - 12, dy, line, { size: 10, bold: true, fill: '#1C1917', anchor: 'end', font: 'mono' }))
      dy += 12
    }

    parts.push(renderNodeDot(spineX, y + 10, ev))
    parts.push(
      `<line x1="${round2(spineX)}" y1="${round2(y + 10)}" x2="${round2(cardX)}" y2="${round2(y + 10)}" stroke="#1C1917" stroke-width="1"/>`,
    )
    parts.push(card.svg)
    y += card.h + gap
  }

  // Spine line
  if (events.length > 0) {
    const y0 = cardYs[0]! + 10
    const y1 = cardYs[cardYs.length - 1]! + 10
    parts.push(
      `<line x1="${round2(spineX)}" y1="${round2(y0)}" x2="${round2(spineX)}" y2="${round2(y1)}" stroke="#1C1917" stroke-width="1.6"/>`,
    )
  }

  void eras // era bands optional on vertical; labels already supported via parse
  const foot = chrome.measureFooter(y)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs: arrowMarkerDefs(),
  })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'timeline' }
}

export function renderTimeline(spec: TimelineSpec): CompiledPlate {
  const title = assertTitle(spec.title)
  const eventsRaw = spec.events
  if (!Array.isArray(eventsRaw) || eventsRaw.length < 2 || eventsRaw.length > 16) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'timeline events must contain 2..16 items.')
  }
  const events = eventsRaw.map((e, i) => parseTimelineEvent(e, i))
  const eras = (spec.eraBands ?? []).slice(0, 6).map(parseEraBand)
  const resolved: TimelineSpec = { ...spec, title }
  const orientation = resolveOrientation(resolved, events)
  return orientation === 'horizontal'
    ? renderHorizontal(resolved, events, eras)
    : renderVertical(resolved, events, eras)
}

export { WIDTH_FULL, WIDTH_SIDE }
