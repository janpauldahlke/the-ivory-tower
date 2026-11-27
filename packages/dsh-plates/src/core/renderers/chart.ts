import type { ChartSpec, CompiledPlate } from '../../shared/types.ts'
import { PlateCompileError } from '../../shared/types.ts'
import { assertChartType, assertTitle, parseChartSeries } from '../dsl.ts'
import { canvasWidth, measureTextPx, wrapTextLines } from '../metrics.ts'
import { assertSafeSvgMarkup, hatchPatternDefs, SERIES_STYLES } from '../palette.ts'
import { bgRect, buildSvgRoot, round2, textEl } from '../xml.ts'
import { layoutChrome } from './_chrome.ts'

export interface NiceScale {
  readonly domainMin: number
  readonly domainMax: number
  readonly ticks: readonly number[]
  readonly step: number
}

function niceNum(range: number, round: boolean): number {
  const exp = Math.floor(Math.log10(Math.max(range, Number.EPSILON)))
  const f = range / Math.pow(10, exp)
  let nf: number
  if (round) {
    if (f < 1.5) nf = 1
    else if (f < 3) nf = 2
    else if (f < 7) nf = 5
    else nf = 10
  } else {
    if (f <= 1) nf = 1
    else if (f <= 2) nf = 2
    else if (f <= 5) nf = 5
    else nf = 10
  }
  return nf * Math.pow(10, exp)
}

/** Prefer {1, 2, 2.5, 5, 10} × 10^k steps (Heckbert-style). */
function niceStep(span: number, targetTicks: number): number {
  const rough = span / Math.max(targetTicks, 1)
  const exp = Math.floor(Math.log10(Math.max(rough, Number.EPSILON)))
  const base = Math.pow(10, exp)
  const candidates = [1, 2, 2.5, 5, 10].map((m) => m * base)
  let best = candidates[0]!
  let bestDist = Infinity
  for (const c of candidates) {
    const ticks = span / c
    const dist = Math.abs(ticks - targetTicks)
    if (dist < bestDist) {
      bestDist = dist
      best = c
    }
  }
  // also try neighbouring decades
  for (const c of [1, 2, 2.5, 5, 10].map((m) => m * base * 10).concat([1, 2, 2.5, 5, 10].map((m) => m * base * 0.1))) {
    if (c <= 0) continue
    const ticks = span / c
    const dist = Math.abs(ticks - targetTicks)
    if (dist < bestDist) {
      bestDist = dist
      best = c
    }
  }
  return best
}

export function computeNiceScale(
  minVal: number,
  maxVal: number,
  targetTicks = 5,
  opts?: { includeZero?: boolean; padPct?: number; yMin?: number; yMax?: number },
): NiceScale {
  let lo = minVal
  let hi = maxVal
  if (opts?.yMin !== undefined) lo = opts.yMin
  if (opts?.yMax !== undefined) hi = opts.yMax

  if (opts?.includeZero) {
    lo = Math.min(lo, 0)
    hi = Math.max(hi, 0)
  } else if (opts?.padPct) {
    const span = hi - lo || 1
    const pad = span * opts.padPct
    lo -= pad
    hi += pad
  }

  if (lo === hi) {
    if (lo === 0) {
      lo = 0
      hi = 10
    } else {
      lo = lo - 1
      hi = hi + 1
    }
  }

  const span = niceNum(hi - lo, false)
  const step = niceStep(hi - lo || span, targetTicks)
  let domainMin = Math.floor(lo / step) * step
  let domainMax = Math.ceil(hi / step) * step
  if (opts?.includeZero) {
    domainMin = Math.min(domainMin, 0)
    domainMax = Math.max(domainMax, 0)
  }
  if (opts?.yMin !== undefined) domainMin = opts.yMin
  if (opts?.yMax !== undefined) domainMax = opts.yMax

  const ticks: number[] = []
  // Guard floating point drift
  const start = domainMin
  const end = domainMax
  const nSteps = Math.round((end - start) / step)
  for (let i = 0; i <= nSteps; i++) {
    const t = start + i * step
    ticks.push(Number(t.toPrecision(12)))
  }
  if (ticks[ticks.length - 1] !== end && Math.abs(ticks[ticks.length - 1]! - end) > step * 1e-6) {
    ticks.push(end)
  }
  return { domainMin, domainMax, ticks, step }
}

export function formatNumber(n: number, unit?: string): string {
  let s: string
  if (Number.isInteger(n)) s = String(n)
  else {
    s = String(Number(n.toPrecision(12)))
    if (s.includes('e') || s.includes('E')) s = n.toFixed(4).replace(/\.?0+$/, '')
  }
  // strip floating noise like 0.30000000000000004
  if (s.includes('.')) {
    const cleaned = Number(s)
    s = String(cleaned)
  }
  return unit ? `${s}${unit}` : s
}

function scaleY(v: number, domainMin: number, domainMax: number, top: number, bottom: number): number {
  const t = (v - domainMin) / (domainMax - domainMin || 1)
  return bottom - t * (bottom - top)
}

export function renderChart(spec: ChartSpec): CompiledPlate {
  const title = assertTitle(spec.title)
  const chartType = assertChartType(spec.chartType)
  const xLabels = [...(spec.xLabels ?? [])]
  if (xLabels.length < 1 || xLabels.length > 24 || xLabels.some((l) => !String(l).trim())) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'xLabels must contain 1..24 non-empty labels.')
  }
  const seriesRaw = spec.series ?? []
  if (seriesRaw.length < 1 || seriesRaw.length > 4) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'series must contain 1..4 items.')
  }
  const series = seriesRaw.map((s, i) => parseChartSeries(s, i, xLabels.length, seriesRaw.length === 1))

  const size = spec.size ?? 'full'
  const widthPx = canvasWidth(size)
  const chrome = layoutChrome(widthPx, size, title, spec.subtitle, spec.caption)

  const allVals = series.flatMap((s) => s.values)
  let minVal = Math.min(...allVals)
  let maxVal = Math.max(...allVals)

  const includeZero =
    chartType === 'bar' || chartType === 'horizontal-bar' || chartType === 'stacked-bar'
      ? spec.yMin === undefined && spec.yMax === undefined
      : minVal >= 0 && minVal <= maxVal * 0.25

  if (chartType === 'stacked-bar') {
    // per-category positive/negative stacks
    const pos = xLabels.map((_, i) =>
      series.reduce((a, s) => a + Math.max(0, s.values[i]!), 0),
    )
    const neg = xLabels.map((_, i) =>
      series.reduce((a, s) => a + Math.min(0, s.values[i]!), 0),
    )
    minVal = Math.min(0, ...neg)
    maxVal = Math.max(0, ...pos)
  }

  const scale = computeNiceScale(minVal, maxVal, 5, {
    includeZero: includeZero || chartType !== 'line',
    padPct: chartType === 'line' && !includeZero ? 0.08 : undefined,
    yMin: spec.yMin,
    yMax: spec.yMax,
  })

  const showValues =
    spec.showValues !== undefined
      ? spec.showValues
      : xLabels.length * series.length <= 12

  const pad = chrome.pad
  const legendH =
    series.length > 1 || (series[0]?.name ?? '') !== '' ? 22 : 0
  let plotTop = chrome.headerBottom + legendH + 4
  const yLabelW = spec.yLabel ? 16 : 0

  const parts: string[] = [chrome.headerSvg]

  // Legend
  if (legendH > 0) {
    let lx = pad
    const ly = chrome.headerBottom + 12
    series.forEach((s, i) => {
      const st = SERIES_STYLES[i]!
      parts.push(`<rect x="${lx}" y="${ly - 8}" width="12" height="10" fill="${st.barFill}" stroke="#1C1917" stroke-width="0.8"/>`)
      const label = s.name || st.name
      parts.push(textEl(lx + 16, ly, label, { size: 10, fill: '#1C1917' }))
      lx += 16 + measureTextPx(label, 10) + 14
    })
  }

  if (chartType === 'horizontal-bar') {
    return renderHorizontalBar({
      spec: { ...spec, title },
      series,
      xLabels,
      scale,
      chrome,
      parts,
      plotTop,
      showValues,
      widthPx,
      size,
      chartType,
    })
  }

  // Vertical plot box
  const tickLabelW = Math.max(
    ...scale.ticks.map((t) => measureTextPx(formatNumber(t, spec.unit), 9)),
    24,
  )
  const plotLeft = pad + yLabelW + tickLabelW + 8
  let rotateX = false
  const slotW = (widthPx - plotLeft - pad) / xLabels.length
  for (const lab of xLabels) {
    if (measureTextPx(lab, 9) > slotW - 4) {
      rotateX = true
      break
    }
  }
  const xLabelH = rotateX ? 52 : 28
  const footReserve = chrome.footerH + 4
  const plotBottomGuess = plotTop + Math.max(160, size === 'side' ? 140 : 200)
  // We'll finalize height after drawing

  const plotRight = widthPx - pad
  const plotBottom = plotBottomGuess
  const plotTopY = plotTop
  const plotH = plotBottom - plotTopY

  // Y grid + ticks
  for (const tick of scale.ticks) {
    const y = scaleY(tick, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
    parts.push(
      `<line x1="${round2(plotLeft)}" y1="${round2(y)}" x2="${round2(plotRight)}" y2="${round2(y)}" stroke="#E3DCD0" stroke-width="1"/>`,
    )
    parts.push(
      textEl(plotLeft - 6, y + 3, formatNumber(tick, spec.unit), {
        size: 9,
        fill: '#57534E',
        anchor: 'end',
      }),
    )
  }

  // Zero baseline
  if (scale.domainMin <= 0 && scale.domainMax >= 0) {
    const z = scaleY(0, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
    parts.push(
      `<line x1="${round2(plotLeft)}" y1="${round2(z)}" x2="${round2(plotRight)}" y2="${round2(z)}" stroke="#1C1917" stroke-width="1.2"/>`,
    )
  }

  // Axes box
  parts.push(
    `<rect x="${round2(plotLeft)}" y="${round2(plotTopY)}" width="${round2(plotRight - plotLeft)}" height="${round2(plotH)}" fill="none" stroke="#78716C" stroke-width="1"/>`,
  )

  if (spec.yLabel) {
    parts.push(
      `<text x="${pad + 10}" y="${round2((plotTopY + plotBottom) / 2)}" font-family="'Liberation Sans', Arial, Helvetica, sans-serif" font-size="10" fill="#57534E" text-anchor="middle" transform="rotate(-90 ${pad + 10} ${(plotTopY + plotBottom) / 2})">${spec.yLabel.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`,
    )
  }

  const zeroY = scaleY(0, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
  const catW = (plotRight - plotLeft) / xLabels.length

  if (chartType === 'bar') {
    const groupW = catW * 0.72
    const barW = groupW / series.length
    xLabels.forEach((_, ci) => {
      const cx = plotLeft + catW * ci + catW / 2
      series.forEach((s, si) => {
        const v = s.values[ci]!
        const y = scaleY(v, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
        const top = Math.min(y, zeroY)
        const h = Math.abs(y - zeroY) || 1
        const x = cx - groupW / 2 + si * barW
        const st = SERIES_STYLES[si]!
        const fill =
          series.length > 1 && st.patternId ? `url(#${st.patternId})` : st.barFill
        parts.push(
          `<rect x="${round2(x)}" y="${round2(top)}" width="${round2(barW - 1)}" height="${round2(h)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`,
        )
        if (showValues) {
          parts.push(
            textEl(x + (barW - 1) / 2, top - 3, formatNumber(v, spec.unit), {
              size: 8,
              fill: '#1C1917',
              anchor: 'middle',
            }),
          )
        }
      })
    })
  } else if (chartType === 'stacked-bar') {
    xLabels.forEach((_, ci) => {
      let posBase = 0
      let negBase = 0
      const cx = plotLeft + catW * ci + catW / 2
      const barW = catW * 0.55
      series.forEach((s, si) => {
        const v = s.values[ci]!
        const st = SERIES_STYLES[si]!
        const fill =
          series.length > 1 && st.patternId ? `url(#${st.patternId})` : st.barFill
        if (v >= 0) {
          const y0 = scaleY(posBase, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
          const y1 = scaleY(posBase + v, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
          parts.push(
            `<rect x="${round2(cx - barW / 2)}" y="${round2(y1)}" width="${round2(barW)}" height="${round2(Math.abs(y0 - y1) || 1)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`,
          )
          posBase += v
        } else {
          const y0 = scaleY(negBase, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
          const y1 = scaleY(negBase + v, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
          parts.push(
            `<rect x="${round2(cx - barW / 2)}" y="${round2(y0)}" width="${round2(barW)}" height="${round2(Math.abs(y1 - y0) || 1)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`,
          )
          negBase += v
        }
      })
    })
  } else {
    // line
    series.forEach((s, si) => {
      const st = SERIES_STYLES[si]!
      const pts = s.values.map((v, ci) => {
        const x = plotLeft + catW * ci + catW / 2
        const y = scaleY(v, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
        return { x, y, v }
      })
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${round2(p.x)} ${round2(p.y)}`).join(' ')
      parts.push(
        `<path d="${d}" fill="none" stroke="${st.hex}" stroke-width="1.8"` +
          (st.dasharray ? ` stroke-dasharray="${st.dasharray}"` : '') +
          `/>`,
      )
      for (const p of pts) {
        parts.push(markerAt(p.x, p.y, st.marker, st.hex))
        if (showValues) {
          parts.push(
            textEl(p.x, p.y - 8, formatNumber(p.v, spec.unit), {
              size: 8,
              fill: '#1C1917',
              anchor: 'middle',
            }),
          )
        }
      }
    })
  }

  // Goal line
  if (spec.goalValue !== undefined && Number.isFinite(spec.goalValue)) {
    const gy = scaleY(spec.goalValue, scale.domainMin, scale.domainMax, plotTopY, plotBottom)
    parts.push(
      `<line x1="${round2(plotLeft)}" y1="${round2(gy)}" x2="${round2(plotRight)}" y2="${round2(gy)}" stroke="#B3402A" stroke-width="1.4" stroke-dasharray="5,4"/>`,
    )
    if (spec.goalLabel) {
      parts.push(
        textEl(plotRight - 4, gy - 4, spec.goalLabel, {
          size: 9,
          fill: '#B3402A',
          anchor: 'end',
        }),
      )
    }
  }

  // X labels
  xLabels.forEach((lab, ci) => {
    const x = plotLeft + catW * ci + catW / 2
    if (rotateX) {
      const lines = wrapTextLines(lab, 80, 9, { maxLines: 2 })
      parts.push(
        `<text x="${round2(x)}" y="${round2(plotBottom + 12)}" font-family="'Liberation Sans', Arial, Helvetica, sans-serif" font-size="9" fill="#57534E" text-anchor="end" transform="rotate(-30 ${round2(x)} ${round2(plotBottom + 12)})">${lines.map((l) => l.replace(/&/g, '&amp;').replace(/</g, '&lt;')).join(' ')}</text>`,
      )
    } else {
      const lines = wrapTextLines(lab, catW - 2, 9, { maxLines: 2 })
      let ly = plotBottom + 14
      for (const line of lines) {
        parts.push(textEl(x, ly, line, { size: 9, fill: '#57534E', anchor: 'middle' }))
        ly += 11
      }
    }
  })

  const contentBottom = plotBottom + xLabelH
  const foot = chrome.measureFooter(contentBottom)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const defs = hatchPatternDefs(series.length)
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: title, body, defs })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title, size, kind: 'chart' }
}

function markerAt(
  x: number,
  y: number,
  marker: 'circle' | 'square' | 'diamond' | 'triangle',
  hex: string,
): string {
  if (marker === 'circle') {
    return `<circle cx="${round2(x)}" cy="${round2(y)}" r="4" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`
  }
  if (marker === 'square') {
    return `<rect x="${round2(x - 3.5)}" y="${round2(y - 3.5)}" width="7" height="7" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`
  }
  if (marker === 'diamond') {
    const r = 4.5
    return `<path d="M ${round2(x)} ${round2(y - r)} L ${round2(x + r)} ${round2(y)} L ${round2(x)} ${round2(y + r)} L ${round2(x - r)} ${round2(y)} Z" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`
  }
  // triangle
  const r = 5
  return `<path d="M ${round2(x)} ${round2(y - r)} L ${round2(x + r)} ${round2(y + r * 0.7)} L ${round2(x - r)} ${round2(y + r * 0.7)} Z" fill="${hex}" stroke="#FAF7F2" stroke-width="1"/>`
}

function renderHorizontalBar(ctx: {
  spec: ChartSpec
  series: ReturnType<typeof parseChartSeries>[]
  xLabels: string[]
  scale: NiceScale
  chrome: ReturnType<typeof layoutChrome>
  parts: string[]
  plotTop: number
  showValues: boolean
  widthPx: number
  size: 'full' | 'side'
  chartType: string
}): CompiledPlate {
  const { spec, series, xLabels, scale, chrome, parts, showValues, widthPx, size } = ctx
  const pad = chrome.pad
  const labelW = Math.min(
    120,
    Math.max(...xLabels.map((l) => measureTextPx(l, 10)), 40),
  )
  const plotLeft = pad + labelW + 8
  const plotRight = widthPx - pad
  const rowH = 22
  const plotTop = ctx.plotTop
  const plotBottom = plotTop + xLabels.length * rowH + 8
  const plotW = plotRight - plotLeft

  // vertical grid
  for (const tick of scale.ticks) {
    const x = plotLeft + ((tick - scale.domainMin) / (scale.domainMax - scale.domainMin || 1)) * plotW
    parts.push(
      `<line x1="${round2(x)}" y1="${round2(plotTop)}" x2="${round2(x)}" y2="${round2(plotBottom)}" stroke="#E3DCD0" stroke-width="1"/>`,
    )
    parts.push(
      textEl(x, plotBottom + 12, formatNumber(tick, spec.unit), {
        size: 9,
        fill: '#57534E',
        anchor: 'middle',
      }),
    )
  }

  const zeroX =
    plotLeft + ((0 - scale.domainMin) / (scale.domainMax - scale.domainMin || 1)) * plotW
  if (scale.domainMin <= 0 && scale.domainMax >= 0) {
    parts.push(
      `<line x1="${round2(zeroX)}" y1="${round2(plotTop)}" x2="${round2(zeroX)}" y2="${round2(plotBottom)}" stroke="#1C1917" stroke-width="1.2"/>`,
    )
  }

  xLabels.forEach((lab, ci) => {
    const cy = plotTop + rowH * ci + rowH / 2
    parts.push(textEl(plotLeft - 6, cy + 3, lab, { size: 10, fill: '#1C1917', anchor: 'end' }))
    const groupH = rowH * 0.6
    const barH = groupH / series.length
    series.forEach((s, si) => {
      const v = s.values[ci]!
      const x1 = zeroX
      const x2 =
        plotLeft + ((v - scale.domainMin) / (scale.domainMax - scale.domainMin || 1)) * plotW
      const left = Math.min(x1, x2)
      const w = Math.abs(x2 - x1) || 1
      const y = cy - groupH / 2 + si * barH
      const st = SERIES_STYLES[si]!
      const fill = series.length > 1 && st.patternId ? `url(#${st.patternId})` : st.barFill
      parts.push(
        `<rect x="${round2(left)}" y="${round2(y)}" width="${round2(w)}" height="${round2(barH - 1)}" fill="${fill}" stroke="#1C1917" stroke-width="1"/>`,
      )
      if (showValues) {
        parts.push(
          textEl(Math.max(x1, x2) + 4, y + barH - 3, formatNumber(v, spec.unit), {
            size: 8,
            fill: '#1C1917',
          }),
        )
      }
    })
  })

  const contentBottom = plotBottom + 24
  const foot = chrome.measureFooter(contentBottom)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const defs = hatchPatternDefs(series.length)
  const svg = buildSvgRoot({
    widthPx,
    heightPx,
    ariaLabel: spec.title,
    body,
    defs,
  })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'chart' }
}
