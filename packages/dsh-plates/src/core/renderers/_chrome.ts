import { canvasPad, wrapTextLines } from '../metrics.ts'
import { textEl } from '../xml.ts'
import type { PlateSize } from '../../shared/types.ts'

export interface ChromeLayout {
  readonly widthPx: number
  readonly pad: number
  readonly titleSize: number
  readonly headerBottom: number
  readonly headerSvg: string
  readonly footerH: number
  measureFooter: (yStart: number) => { svg: string; heightPx: number }
}

export function layoutChrome(
  widthPx: number,
  size: PlateSize,
  title: string,
  subtitle?: string,
  caption?: string,
): ChromeLayout {
  const pad = canvasPad(size)
  const titleSize = size === 'side' ? 13 : 15
  const titleLines = wrapTextLines(title, widthPx - pad * 2, titleSize, { bold: true, maxLines: 3 })
  const subLines = subtitle
    ? wrapTextLines(subtitle, widthPx - pad * 2, 11.5, { maxLines: 3 })
    : []

  let y = pad + titleSize
  const parts: string[] = []
  for (const line of titleLines) {
    parts.push(textEl(pad, y, line, { size: titleSize, bold: true, fill: '#1C1917' }))
    y += titleSize + 4
  }
  for (const line of subLines) {
    parts.push(textEl(pad, y, line, { size: 11.5, fill: '#57534E', font: 'serif' }))
    y += 15
  }
  const headerBottom = y + 6

  const footerH = caption ? 22 : 8

  return {
    widthPx,
    pad,
    titleSize,
    headerBottom,
    headerSvg: parts.join(''),
    footerH,
    measureFooter(yStart: number) {
      if (!caption) return { svg: '', heightPx: yStart + pad }
      const lines = wrapTextLines(caption, widthPx - pad * 2, 10, { maxLines: 2 })
      let fy = yStart + 14
      const svg = lines
        .map((line) => {
          const el = textEl(pad, fy, line, { size: 10, fill: '#57534E', font: 'serif' })
          fy += 12
          return el
        })
        .join('')
      return { svg, heightPx: fy + pad }
    },
  }
}
