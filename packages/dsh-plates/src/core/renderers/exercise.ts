import type { CompiledPlate, ExerciseSpec } from '../../shared/types.ts'
import { PlateCompileError } from '../../shared/types.ts'
import {
  assertExerciseVariant,
  assertTitle,
  parseMatchingItem,
  parseSequenceItem,
  parseVennItem,
} from '../dsl.ts'
import { canvasWidth, measureTextPx, wrapTextLines } from '../metrics.ts'
import { arrowMarkerDefs, assertSafeSvgMarkup } from '../palette.ts'
import { bgRect, buildSvgRoot, round2, seededShuffle, textEl } from '../xml.ts'
import { layoutChrome } from './_chrome.ts'

export function renderExercise(spec: ExerciseSpec): CompiledPlate {
  const title = assertTitle(spec.title)
  const variant = assertExerciseVariant(spec.variant)
  const size = spec.size ?? 'full'
  const widthPx = canvasWidth(size)
  const chrome = layoutChrome(widthPx, size, title, undefined, spec.caption)
  const parts: string[] = [chrome.headerSvg]
  let y = chrome.headerBottom

  const isCompact = spec.density === 'compact'
  if (spec.instruction) {
    const lines = wrapTextLines(spec.instruction, widthPx - chrome.pad * 2, 11, { maxLines: 3 })
    for (const line of lines) {
      parts.push(
        textEl(chrome.pad, y + 12, line, {
          size: 11,
          fill: '#57534E',
          font: 'serif',
          italic: true,
        }),
      )
      y += isCompact ? 13 : 15
    }
    y += isCompact ? 4 : 6
  }

  const resolved = { ...spec, title }
  if (variant === 'matching') {
    return finish(renderMatching(resolved, chrome, parts, y, widthPx, size))
  }
  if (variant === 'sequence-boxes') {
    return finish(renderSequence(resolved, chrome, parts, y, widthPx, size))
  }
  if (variant === 'venn-2') {
    return finish(renderVenn(resolved, chrome, parts, y, widthPx, size))
  }
  return finish(renderWordBank(resolved, chrome, parts, y, widthPx, size))
}

function finish(r: CompiledPlate): CompiledPlate {
  assertSafeSvgMarkup(r.svg)
  return r
}

function renderMatching(
  spec: ExerciseSpec,
  chrome: ReturnType<typeof layoutChrome>,
  parts: string[],
  startY: number,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const itemsRaw = spec.items ?? []
  if (itemsRaw.length < 2 || itemsRaw.length > 10) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'matching items must contain 2..10 entries.')
  }
  const items = itemsRaw.map((r, i) => parseMatchingItem(r, i))
  const pad = chrome.pad
  const gutter = size === 'side' ? 48 : 136
  const colW = (widthPx - pad * 2 - gutter) / 2
  const seed = spec.seedKey ?? spec.title
  const rightItems = items.map((it, i) => ({ ...it, idx: i }))
  const shuffled =
    spec.shuffle === false ? rightItems.slice() : seededShuffle(rightItems, seed)

  // map original index -> shuffled letter position
  const rightPos = new Map<number, number>()
  shuffled.forEach((it, pos) => rightPos.set(it.idx, pos))

  const isCompact = spec.density === 'compact'
  let y = startY
  const leftBoxes: { x: number; y: number; h: number; cy: number }[] = []
  const rightBoxes: { x: number; y: number; h: number; cy: number; origIdx: number }[] = []

  const rowGap = isCompact ? 6 : 10
  const minBoxH = isCompact ? 28 : 36
  const lineStep = isCompact ? 12 : 14
  const padStep = isCompact ? 8 : 12
  for (let i = 0; i < items.length; i++) {
    const left = items[i]!
    const leftLines = wrapTextLines(`${i + 1}. ${left.left}`, colW - 16, 11, { maxLines: 3 })
    const h = Math.max(minBoxH, padStep + leftLines.length * lineStep)
    const x = pad
    parts.push(
      `<rect x="${x}" y="${y}" width="${colW}" height="${h}" rx="5" fill="#FFFFFF" stroke="#1C1917" stroke-width="1.2"/>`,
    )
    let ty = y + (isCompact ? 14 : 16)
    for (const line of leftLines) {
      parts.push(textEl(x + 8, ty, line, { size: 11, fill: '#1C1917' }))
      ty += lineStep
    }
    const cy = y + h / 2
    parts.push(`<circle cx="${x + colW}" cy="${cy}" r="4.5" fill="#1C1917"/>`)
    leftBoxes.push({ x, y, h, cy })
    y += h + rowGap
  }

  let ry = startY
  for (let i = 0; i < shuffled.length; i++) {
    const it = shuffled[i]!
    const letter = String.fromCharCode(65 + i)
    const lines = wrapTextLines(`${letter}. ${it.right}`, colW - 16, 11, { maxLines: 3 })
    const h = Math.max(minBoxH, padStep + lines.length * lineStep)
    const x = pad + colW + gutter
    parts.push(
      `<rect x="${x}" y="${ry}" width="${colW}" height="${h}" rx="5" fill="#FFFFFF" stroke="#1C1917" stroke-width="1.2"/>`,
    )
    let ty = ry + (isCompact ? 14 : 16)
    for (const line of lines) {
      parts.push(textEl(x + 8, ty, line, { size: 11, fill: '#1C1917' }))
      ty += lineStep
    }
    const cy = ry + h / 2
    parts.push(`<circle cx="${x}" cy="${cy}" r="4.5" fill="#1C1917"/>`)
    rightBoxes.push({ x, y: ry, h, cy, origIdx: it.idx })
    ry += h + rowGap
  }

  if (spec.showSolution) {
    for (let i = 0; i < leftBoxes.length; i++) {
      const L = leftBoxes[i]!
      const rPos = rightPos.get(i)!
      const R = rightBoxes[rPos]!
      const x1 = pad + colW
      const x2 = R.x
      const mx = (x1 + x2) / 2
      parts.push(
        `<path d="M ${round2(x1)} ${round2(L.cy)} C ${round2(mx)} ${round2(L.cy)}, ${round2(mx)} ${round2(R.cy)}, ${round2(x2)} ${round2(R.cy)}" ` +
          `fill="none" stroke="#3D6B4F" stroke-width="1.6"/>`,
      )
    }
  }

  const contentBottom = Math.max(y, ry) + 4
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
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'exercise' }
}

function renderSequence(
  spec: ExerciseSpec,
  chrome: ReturnType<typeof layoutChrome>,
  parts: string[],
  startY: number,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const itemsRaw = spec.items ?? []
  if (itemsRaw.length < 2 || itemsRaw.length > 8) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'sequence-boxes items must contain 2..8 entries.')
  }
  const isCompact = spec.density === 'compact'
  const items = itemsRaw.map(parseSequenceItem)
  const writeLines = Math.min(4, Math.max(1, spec.writeLines ?? 2))
  const pad = chrome.pad
  const perRow = size === 'side' ? 1 : 2
  const gap = 28
  const boxW = (widthPx - pad * 2 - (perRow - 1) * gap) / perRow
  const lineGap = isCompact ? 20 : 26
  const boxH = (isCompact ? 22 : 28) + writeLines * lineGap + (isCompact ? 6 : 8)

  let y = startY
  let i = 0
  while (i < items.length) {
    const row = items.slice(i, i + perRow)
    // Per-row height accounts for wrapped labels
    let rowBoxH = boxH
    const rowMeta = row.map((it, j) => {
      const num = i + j + 1
      const labelLines = wrapTextLines(`${num}. ${it.label}`, boxW - 20, 11, {
        bold: true,
        maxLines: 3,
      })
      const labelBlock = Math.max(isCompact ? 15 : 18, labelLines.length * (isCompact ? 12 : 14))
      const h = Math.max(boxH, (isCompact ? 8 : 10) + labelBlock + writeLines * lineGap + (isCompact ? 6 : 8))
      rowBoxH = Math.max(rowBoxH, h)
      return { it, num, labelLines, h }
    })
    for (let j = 0; j < rowMeta.length; j++) {
      const meta = rowMeta[j]!
      const x = pad + j * (boxW + gap)
      const h = rowBoxH
      parts.push(
        `<rect x="${x}" y="${y}" width="${boxW}" height="${h}" rx="6" fill="#FFFFFF" stroke="#1C1917" stroke-width="1.3"/>`,
      )
      let ty = y + 16
      for (const line of meta.labelLines) {
        parts.push(textEl(x + 10, ty, line, { size: 11, bold: true, fill: '#1C1917' }))
        ty += 14
      }
      const rulesStart = Math.max(ty + 4, y + 28)
      for (let li = 0; li < writeLines; li++) {
        const ly = rulesStart + li * lineGap
        parts.push(
          `<line x1="${x + 10}" y1="${ly}" x2="${x + boxW - 10}" y2="${ly}" stroke="#CFC6B8" stroke-width="1"/>`,
        )
      }
      if (spec.showSolution && meta.it.solution) {
        const solLines = wrapTextLines(meta.it.solution, boxW - 20, 11, { maxLines: writeLines })
        solLines.forEach((line, li) => {
          parts.push(
            textEl(x + 12, rulesStart - 4 + li * lineGap, line, { size: 11, fill: '#3D6B4F' }),
          )
        })
      }
      if (j < rowMeta.length - 1) {
        const ax = x + boxW
        const ay = y + h / 2
        parts.push(
          `<line x1="${ax}" y1="${ay}" x2="${ax + gap}" y2="${ay}" stroke="#1C1917" stroke-width="1.4" marker-end="url(#plt-arrow)"/>`,
        )
      }
    }
    if (i + perRow < items.length && perRow === 1) {
      const midX = pad + boxW / 2
      parts.push(
        `<line x1="${midX}" y1="${y + rowBoxH}" x2="${midX}" y2="${y + rowBoxH + 20}" stroke="#1C1917" stroke-width="1.4" marker-end="url(#plt-arrow)"/>`,
      )
    }
    y += rowBoxH + (perRow === 1 ? (isCompact ? 20 : 28) : isCompact ? 14 : 20)
    i += perRow
  }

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
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'exercise' }
}

function renderVenn(
  spec: ExerciseSpec,
  chrome: ReturnType<typeof layoutChrome>,
  parts: string[],
  startY: number,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const isCompact = spec.density === 'compact'
  const pad = chrome.pad
  const titles = spec.columnTitles ?? ['Group A', 'Group B', 'Both']
  const leftTitle = titles[0] ?? 'Group A'
  const rightTitle = titles[1] ?? 'Group B'
  const bothTitle = titles[2] ?? 'Both'
  const items = (spec.items ?? []).map((r, i) => parseVennItem(r, i))
  const showItems = items.length > 0 && (spec.showSolution !== false || items.length > 0)
  // Spec: if items absent OR showSolution false when tagged as answers → write-on baselines
  const useBaselines = items.length === 0 || spec.showSolution === false

  let y = startY
  parts.push(textEl(pad, y + 10, leftTitle, { size: 10, fill: '#57534E' }))
  parts.push(
    textEl(widthPx - pad, y + 10, rightTitle, { size: 10, fill: '#57534E', anchor: 'end' }),
  )
  y += isCompact ? 14 : 18

  if (size === 'side') {
    const r = isCompact ? 46 : 55
    const cx = widthPx / 2
    const cy1 = y + r + 4
    const cy2 = cy1 + r * 1.35
    parts.push(
      `<circle cx="${cx}" cy="${cy1}" r="${r}" fill="#EEF4F9" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`,
    )
    parts.push(
      `<circle cx="${cx}" cy="${cy2}" r="${r}" fill="#FDF3F1" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`,
    )
    if (useBaselines) {
      for (let i = 0; i < 3; i++) {
        parts.push(
          `<line x1="${cx - 40}" y1="${cy1 - 10 + i * 14}" x2="${cx + 40}" y2="${cy1 - 10 + i * 14}" stroke="#CFC6B8"/>`,
        )
        parts.push(
          `<line x1="${cx - 40}" y1="${cy2 - 10 + i * 14}" x2="${cx + 40}" y2="${cy2 - 10 + i * 14}" stroke="#CFC6B8"/>`,
        )
      }
    } else if (showItems) {
      const left = items.filter((it) => it.zone === 'left')
      const right = items.filter((it) => it.zone === 'right')
      const both = items.filter((it) => it.zone === 'both')
      left.forEach((it, i) => {
        const lines = wrapTextLines(`• ${it.text}`, r * 1.4, 9, { maxLines: 2 })
        lines.forEach((line, li) => {
          parts.push(textEl(cx, cy1 - 20 + i * 18 + li * 11, line, { size: 9, fill: '#1C1917', anchor: 'middle' }))
        })
      })
      both.forEach((it, i) => {
        const lines = wrapTextLines(`• ${it.text}`, r * 1.2, 9, { maxLines: 2 })
        lines.forEach((line, li) => {
          parts.push(
            textEl(cx, (cy1 + cy2) / 2 - 6 + i * 14 + li * 11, line, {
              size: 9,
              fill: '#1C1917',
              anchor: 'middle',
            }),
          )
        })
      })
      right.forEach((it, i) => {
        const lines = wrapTextLines(`• ${it.text}`, r * 1.4, 9, { maxLines: 2 })
        lines.forEach((line, li) => {
          parts.push(textEl(cx, cy2 - 20 + i * 18 + li * 11, line, { size: 9, fill: '#1C1917', anchor: 'middle' }))
        })
      })
    }
    const contentBottom = cy2 + r + (isCompact ? 8 : 12)
    const foot = chrome.measureFooter(contentBottom)
    const heightPx = Math.max(80, Math.ceil(foot.heightPx))
    const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
    const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body })
    return { svg, widthPx, heightPx, title: spec.title, size, kind: 'exercise' }
  }

  // Full 680px canvas: generous horizontal ellipses (rx=165, ry=112 normal / 90 compact)
  // giving ~145px outer handwriting baselines and ~104px central intersection baselines (CR-002 §2.1).
  const rx = 165
  const ry = isCompact ? 90 : 112
  const cy = y + ry + (isCompact ? 6 : 10)
  const cxLeft = 235
  const cxRight = 445
  parts.push(
    `<ellipse cx="${cxLeft}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#EEF4F9" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`,
  )
  parts.push(
    `<ellipse cx="${cxRight}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#FDF3F1" fill-opacity="0.35" stroke="#1C1917" stroke-width="1.3"/>`,
  )
  parts.push(
    textEl(widthPx / 2, cy - ry + (isCompact ? 20 : 24), bothTitle, {
      size: 10,
      fill: '#57534E',
      anchor: 'middle',
    }),
  )

  if (useBaselines) {
    const outerStep = isCompact ? 16 : 20
    const innerStep = isCompact ? 15 : 18
    for (let i = 0; i < 4; i++) {
      const lyOuter = cy - (isCompact ? 22 : 28) + i * outerStep
      const lyInner = cy - (isCompact ? 16 : 20) + i * innerStep
      // ~145px outer baselines (95..240 and 440..585) + ~104px intersection baselines (288..392)
      parts.push(`<line x1="95" y1="${lyOuter}" x2="240" y2="${lyOuter}" stroke="#CFC6B8"/>`)
      parts.push(`<line x1="440" y1="${lyOuter}" x2="585" y2="${lyOuter}" stroke="#CFC6B8"/>`)
      parts.push(`<line x1="288" y1="${lyInner}" x2="392" y2="${lyInner}" stroke="#CFC6B8"/>`)
    }
  } else if (showItems) {
    const left = items.filter((it) => it.zone === 'left')
    const right = items.filter((it) => it.zone === 'right')
    const both = items.filter((it) => it.zone === 'both')
    const itemStep = isCompact ? 14 : 16
    left.forEach((it, i) => {
      parts.push(textEl(95, cy - 34 + i * itemStep, `• ${it.text}`, { size: 10, fill: '#1C1917' }))
    })
    right.forEach((it, i) => {
      parts.push(textEl(440, cy - 34 + i * itemStep, `• ${it.text}`, { size: 10, fill: '#1C1917' }))
    })
    both.forEach((it, i) => {
      parts.push(
        textEl(widthPx / 2, cy - 12 + i * itemStep, `• ${it.text}`, {
          size: 10,
          fill: '#1C1917',
          anchor: 'middle',
        }),
      )
    })
  }

  const contentBottom = cy + ry + (isCompact ? 10 : 16)
  const foot = chrome.measureFooter(contentBottom)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body })
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'exercise' }
}

function renderWordBank(
  spec: ExerciseSpec,
  chrome: ReturnType<typeof layoutChrome>,
  parts: string[],
  startY: number,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const isCompact = spec.density === 'compact'
  const itemsRaw = spec.items ?? []
  if (itemsRaw.length < 2 || itemsRaw.length > 24) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'word-bank items must contain 2..24 terms.')
  }
  const seed = spec.seedKey ?? spec.title
  const terms =
    spec.shuffle === false
      ? itemsRaw.map(String)
      : seededShuffle(itemsRaw.map(String), seed)

  const pad = chrome.pad
  const innerW = widthPx - pad * 2
  const maxChipW = Math.max(48, innerW - 24)
  let x = pad + 12
  let y = startY + (isCompact ? 13 : 16)
  const rowH = isCompact ? 23 : 28
  const chipSvgs: string[] = []

  for (const term of terms) {
    // Liberation Sans lacks U+2610 ☐ — draw a 9×9 SVG rect checkbox instead
    const labelLines = wrapTextLines(term, maxChipW - 28, 11, { maxLines: 2 })
    const label = labelLines.join(' ')
    const textW = measureTextPx(label, 11)
    const tw = Math.min(maxChipW, textW + 28)
    if (x + tw > pad + innerW - 12) {
      x = pad + 12
      y += rowH
    }
    chipSvgs.push(
      `<rect x="${x}" y="${y - 14}" width="${round2(tw)}" height="22" rx="6" fill="#FFFFFF" stroke="#1C1917" stroke-width="1"/>`,
    )
    chipSvgs.push(
      `<rect x="${round2(x + 6)}" y="${round2(y - 8)}" width="9" height="9" fill="none" stroke="#1C1917" stroke-width="1.2"/>`,
    )
    chipSvgs.push(textEl(x + 20, y + 2, label, { size: 11, fill: '#1C1917' }))
    x += tw + 8
  }

  const boxTop = startY
  const boxBottom = y + (isCompact ? 14 : 20)
  parts.push(
    `<rect x="${pad}" y="${boxTop}" width="${innerW}" height="${boxBottom - boxTop}" rx="6" fill="#FAF7F2" stroke="#1C1917" stroke-width="1.2"/>`,
  )
  // double hairline
  parts.push(
    `<rect x="${pad + 3}" y="${boxTop + 3}" width="${innerW - 6}" height="${boxBottom - boxTop - 6}" rx="4" fill="none" stroke="#E3DCD0" stroke-width="1"/>`,
  )
  parts.push(...chipSvgs)

  const foot = chrome.measureFooter(boxBottom + 8)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body })
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'exercise' }
}
