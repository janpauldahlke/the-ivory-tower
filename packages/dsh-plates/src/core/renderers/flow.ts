import type { CompiledPlate, FlowSpec, PlateTone } from '../../shared/types.ts'
import { PlateCompileError } from '../../shared/types.ts'
import {
  assertDirection,
  assertFlowLayout,
  assertTitle,
  extractFlowEdgeEndpoints,
  parseFlowEdge,
  parseFlowNode,
  type ParsedFlowEdge,
  type ParsedFlowNode,
} from '../dsl.ts'
import { canvasWidth, measureTextPx, wrapTextLines } from '../metrics.ts'
import { assertSafeSvgMarkup, arrowMarkerDefs, toneStyle } from '../palette.ts'
import { bgRect, buildSvgRoot, escapeXml, round2, textEl } from '../xml.ts'
import { layoutChrome } from './_chrome.ts'

interface NodeBox {
  readonly id: string
  readonly label: string
  readonly sublabel?: string
  readonly tone: PlateTone
  x: number
  y: number
  w: number
  h: number
  rank: number
  order: number
}

function measureNode(n: ParsedFlowNode, maxW: number): { w: number; h: number; labelLines: string[]; subLines: string[] } {
  const padX = 10
  const labelLines = wrapTextLines(n.label, maxW - padX * 2, 11, { bold: true, maxLines: 3 })
  const subLines = n.sublabel
    ? wrapTextLines(n.sublabel, maxW - padX * 2, 9, { maxLines: 2 })
    : []
  const textW = Math.max(
    ...labelLines.map((l) => measureTextPx(l, 11, true)),
    ...subLines.map((l) => measureTextPx(l, 9)),
    36,
  )
  const w = Math.min(maxW, Math.max(72, textW + padX * 2))
  const h = 10 + labelLines.length * 14 + subLines.length * 11 + 10
  return { w, h, labelLines, subLines }
}

function drawNode(box: NodeBox, labelLines: string[], subLines: string[]): string {
  const ts = toneStyle(box.tone)
  const parts: string[] = []
  parts.push(
    `<rect x="${round2(box.x)}" y="${round2(box.y)}" width="${round2(box.w)}" height="${round2(box.h)}" rx="6" ` +
      `fill="${ts.fill}" stroke="${ts.border}" stroke-width="${ts.strokeWidth}"` +
      (ts.dasharray ? ` stroke-dasharray="${ts.dasharray}"` : '') +
      `/>`,
  )
  let ty = box.y + 16
  for (const line of labelLines) {
    parts.push(textEl(box.x + box.w / 2, ty, line, { size: 11, bold: true, fill: '#1C1917', anchor: 'middle' }))
    ty += 14
  }
  for (const line of subLines) {
    parts.push(textEl(box.x + box.w / 2, ty, line, { size: 9, fill: '#57534E', anchor: 'middle' }))
    ty += 11
  }
  return parts.join('')
}

/** Horizontal S-curve (LR): control points share mid-x. */
function sCurve(x1: number, y1: number, x2: number, y2: number): string {
  const mx = (x1 + x2) / 2
  return `M ${round2(x1)} ${round2(y1)} C ${round2(mx)} ${round2(y1)}, ${round2(mx)} ${round2(y2)}, ${round2(x2)} ${round2(y2)}`
}

/** Vertical S-curve (TB): control points share mid-y. */
function sCurveV(x1: number, y1: number, x2: number, y2: number): string {
  const my = (y1 + y2) / 2
  return `M ${round2(x1)} ${round2(y1)} C ${round2(x1)} ${round2(my)}, ${round2(x2)} ${round2(my)}, ${round2(x2)} ${round2(y2)}`
}

function edgePath(
  d: string,
  label: string | undefined,
  dashed: boolean,
  midX?: number,
  midY?: number,
  bidirectional = false,
): string {
  let s =
    `<path d="${d}" fill="none" stroke="#1C1917" stroke-width="1.4" marker-end="url(#plt-arrow)"` +
    (bidirectional ? ` marker-start="url(#plt-arrow)"` : '') +
    (dashed ? ` stroke-dasharray="5,4"` : '') +
    `/>`
  if (label && midX !== undefined && midY !== undefined) {
    const tw = measureTextPx(label, 9) + 10
    s +=
      `<rect x="${round2(midX - tw / 2)}" y="${round2(midY - 8)}" width="${round2(tw)}" height="14" rx="4" fill="#FAF7F2" stroke="#E3DCD0"/>` +
      textEl(midX, midY + 3, label, { size: 9, fill: '#1C1917', anchor: 'middle' })
  }
  return s
}

function topologicalRanks(nodes: ParsedFlowNode[], edges: ParsedFlowEdge[]): Map<string, number> {
  const ids = nodes.map((n) => n.id)
  const indeg = new Map(ids.map((id) => [id, 0]))
  const outs = new Map(ids.map((id) => [id, [] as string[]]))
  for (const e of edges) {
    if (e.kind === 'bidirectional') continue // treat as non-ranking for layered
    outs.get(e.fromId)!.push(e.toId)
    indeg.set(e.toId, (indeg.get(e.toId) ?? 0) + 1)
  }
  const rank = new Map<string, number>()
  const q = ids.filter((id) => (indeg.get(id) ?? 0) === 0)
  for (const id of q) rank.set(id, 0)
  let visited = 0
  const queue = q.slice()
  while (queue.length) {
    const u = queue.shift()!
    visited++
    const ru = rank.get(u) ?? 0
    for (const v of outs.get(u) ?? []) {
      const next = Math.max(rank.get(v) ?? 0, ru + 1)
      rank.set(v, next)
      indeg.set(v, (indeg.get(v) ?? 0) - 1)
      if (indeg.get(v) === 0) queue.push(v)
    }
  }
  if (visited < ids.length) {
    throw new PlateCompileError(
      'PLATES_FLOW_CYCLE',
      'Cycle detected in layered diagram; set layout="cycle" for feedback loops.',
    )
  }
  // sources without edges already 0; ensure all set
  for (const id of ids) if (!rank.has(id)) rank.set(id, 0)
  return rank
}

function barycenterOrder(
  nodes: ParsedFlowNode[],
  edges: ParsedFlowEdge[],
  ranks: Map<string, number>,
): Map<string, number> {
  const byRank = new Map<number, string[]>()
  for (const n of nodes) {
    const r = ranks.get(n.id) ?? 0
    if (!byRank.has(r)) byRank.set(r, [])
    byRank.get(r)!.push(n.id)
  }
  // preserve input order initially
  const order = new Map<string, number>()
  for (const [, ids] of [...byRank.entries()].sort((a, b) => a[0] - b[0])) {
    ids.forEach((id, i) => order.set(id, i))
  }
  // 1-pass barycenter
  const preds = new Map<string, string[]>()
  for (const n of nodes) preds.set(n.id, [])
  for (const e of edges) {
    if ((ranks.get(e.toId) ?? 0) === (ranks.get(e.fromId) ?? 0) + 1) {
      preds.get(e.toId)!.push(e.fromId)
    }
  }
  for (const [r, ids] of [...byRank.entries()].sort((a, b) => a[0] - b[0])) {
    if (r === 0) continue
    ids.sort((a, b) => {
      const pa = preds.get(a)!
      const pb = preds.get(b)!
      const ba = pa.length ? pa.reduce((s, id) => s + (order.get(id) ?? 0), 0) / pa.length : order.get(a)!
      const bb = pb.length ? pb.reduce((s, id) => s + (order.get(id) ?? 0), 0) / pb.length : order.get(b)!
      if (ba !== bb) return ba - bb
      return (order.get(a) ?? 0) - (order.get(b) ?? 0)
    })
    ids.forEach((id, i) => order.set(id, i))
  }
  return order
}

export function renderFlow(spec: FlowSpec): CompiledPlate {
  const title = assertTitle(spec.title)
  const layout = assertFlowLayout(spec.layout)
  let direction = assertDirection(spec.direction)
  const size = spec.size ?? 'full'
  if (size === 'side' && (layout === 'linear' || layout === 'layered')) direction = 'TB'

  const nodesRaw = spec.nodes ?? []
  if (nodesRaw.length < 2 || nodesRaw.length > 16) {
    throw new PlateCompileError('PLATES_INVALID_SPEC', 'flow nodes must contain 2..16 items.')
  }

  const referencedEndpoints = new Set<string>()
  for (const rawEdge of spec.edges ?? []) {
    const pair = extractFlowEdgeEndpoints(rawEdge)
    if (pair) {
      referencedEndpoints.add(pair[0])
      referencedEndpoints.add(pair[1])
    }
  }
  const positionalRe = /^(?:\d+|n\d+|node\d+)$/i
  const allEdgesPositional =
    referencedEndpoints.size > 0 && [...referencedEndpoints].every((ep) => positionalRe.test(ep))

  const seen = new Set<string>()
  const nodes = nodesRaw.map((raw, i) => {
    const parts = String(raw).split('|').map((p) => p.trim())
    const first = parts[0] ?? ''
    const hasExplicitId =
      parts.length >= 2 &&
      (referencedEndpoints.has(first) ||
        (!/\s/.test(first) && !(allEdgesPositional && !positionalRe.test(first))))
    return parseFlowNode(raw, i, seen, { hasExplicitId })
  })

  // Build 1-based positional alias map (`"1"`, `"n1"`, `"node1"`) whenever non-colliding with explicit node IDs
  const aliasMap = new Map<string, string>()
  nodes.forEach((n, idx) => {
    aliasMap.set(n.id, n.id)
    const num = idx + 1
    for (const alias of [String(num), `n${num}`, `node${num}`]) {
      if (!seen.has(alias) && !aliasMap.has(alias)) {
        aliasMap.set(alias, n.id)
      }
    }
    if (!seen.has(n.label) && !aliasMap.has(n.label)) {
      aliasMap.set(n.label, n.id)
    }
  })

  let edges: ParsedFlowEdge[]
  if (spec.edges && spec.edges.length > 0) {
    if (spec.edges.length > 24) {
      throw new PlateCompileError('PLATES_INVALID_SPEC', 'flow edges must contain 0..24 items.')
    }
    edges = spec.edges.map((e) => parseFlowEdge(e, seen, aliasMap))
  } else if (layout === 'linear' || layout === 'cycle') {
    edges = nodes.map((n, i) => ({
      fromId: n.id,
      toId: nodes[(i + 1) % nodes.length]!.id,
      kind: 'forward' as const,
      label: undefined,
    }))
    if (layout === 'linear') edges = edges.slice(0, -1)
  } else if (layout === 'cause-effect') {
    // split evenly if no edges
    const center = nodes[0]!
    const rest = nodes.slice(1)
    const mid = Math.ceil(rest.length / 2)
    edges = [
      ...rest.slice(0, mid).map((n) => ({
        fromId: n.id,
        toId: center.id,
        kind: 'forward' as const,
        label: undefined,
      })),
      ...rest.slice(mid).map((n) => ({
        fromId: center.id,
        toId: n.id,
        kind: 'forward' as const,
        label: undefined,
      })),
    ]
  } else {
    edges = []
  }

  const widthPx = canvasWidth(size)
  const chrome = layoutChrome(widthPx, size, title, spec.subtitle, spec.caption)

  if (layout === 'layered') {
    if (nodes.length > 12) {
      throw new PlateCompileError('PLATES_INVALID_SPEC', 'layered layout supports 2..12 nodes.')
    }
    return renderLayered({ ...spec, title }, nodes, edges, direction, chrome, widthPx, size)
  }
  if (layout === 'cause-effect') {
    if (nodes.length < 3 || nodes.length > 11) {
      throw new PlateCompileError('PLATES_INVALID_SPEC', 'cause-effect layout supports 3..11 nodes.')
    }
    return renderCauseEffect({ ...spec, title }, nodes, edges, chrome, widthPx, size)
  }
  if (layout === 'cycle') {
    if (nodes.length < 3 || nodes.length > 6) {
      throw new PlateCompileError('PLATES_INVALID_SPEC', 'cycle layout supports 3..6 nodes.')
    }
    return renderCycle({ ...spec, title }, nodes, edges, chrome, widthPx, size)
  }
  if (layout === 'matrix-2x2') {
    if (nodes.length !== 4) {
      throw new PlateCompileError('PLATES_INVALID_SPEC', 'matrix-2x2 requires exactly 4 nodes.')
    }
    return renderMatrix({ ...spec, title }, nodes, chrome, widthPx, size)
  }
  return renderLinear({ ...spec, title }, nodes, edges, direction, chrome, widthPx, size)
}

function renderLinear(
  spec: FlowSpec,
  nodes: ParsedFlowNode[],
  edges: ParsedFlowEdge[],
  direction: 'LR' | 'TB',
  chrome: ReturnType<typeof layoutChrome>,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const pad = chrome.pad
  const maxNodeW = direction === 'TB' || size === 'side' ? widthPx - pad * 2 : 140
  const measured = nodes.map((n) => ({ n, ...measureNode(n, maxNodeW) }))
  const parts: string[] = [chrome.headerSvg]
  const boxes: NodeBox[] = []

  if (direction === 'TB' || size === 'side') {
    let y = chrome.headerBottom
    for (const m of measured) {
      const x = pad + (widthPx - pad * 2 - m.w) / 2
      boxes.push({
        id: m.n.id,
        label: m.n.label,
        sublabel: m.n.sublabel,
        tone: m.n.tone,
        x,
        y,
        w: m.w,
        h: m.h,
        rank: 0,
        order: 0,
      })
      parts.push(drawNode(boxes[boxes.length - 1]!, m.labelLines, m.subLines))
      y += m.h + 32
    }
    // arrows between consecutive
    for (let i = 0; i < boxes.length - 1; i++) {
      const a = boxes[i]!
      const b = boxes[i + 1]!
      const x = a.x + a.w / 2
      const e = edges[i]
      parts.push(
        edgePath(
          `M ${round2(x)} ${round2(a.y + a.h)} L ${round2(x)} ${round2(b.y)}`,
          e?.label,
          e?.kind === 'dashed',
          x,
          (a.y + a.h + b.y) / 2,
          e?.kind === 'bidirectional',
        ),
      )
    }
    const foot = chrome.measureFooter(y)
    const heightPx = Math.max(80, Math.ceil(foot.heightPx))
    const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
    const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() })
    assertSafeSvgMarkup(svg)
    return { svg, widthPx, heightPx, title: spec.title, size, kind: 'flow' }
  }

  // LR with wrap every 4
  const perRow = 4
  const alley = 48
  let y = chrome.headerBottom
  let i = 0
  let edgeIdx = 0
  while (i < measured.length) {
    const row = measured.slice(i, i + perRow)
    const rowH = Math.max(...row.map((m) => m.h))
    const totalW = row.reduce((s, m) => s + m.w, 0) + alley * (row.length - 1)
    let x = pad + Math.max(0, (widthPx - pad * 2 - totalW) / 2)
    const rowBoxes: NodeBox[] = []
    for (const m of row) {
      const box: NodeBox = {
        id: m.n.id,
        label: m.n.label,
        sublabel: m.n.sublabel,
        tone: m.n.tone,
        x,
        y,
        w: m.w,
        h: m.h,
        rank: 0,
        order: 0,
      }
      boxes.push(box)
      rowBoxes.push(box)
      parts.push(drawNode(box, m.labelLines, m.subLines))
      x += m.w + alley
    }
    // horizontal arrows in row — preserve edge labels / dash / bidirectional
    for (let j = 0; j < rowBoxes.length - 1; j++) {
      const a = rowBoxes[j]!
      const b = rowBoxes[j + 1]!
      const yMid = a.y + a.h / 2
      const e = edges[edgeIdx++]
      parts.push(
        edgePath(
          `M ${round2(a.x + a.w)} ${round2(yMid)} L ${round2(b.x)} ${round2(yMid)}`,
          e?.label,
          e?.kind === 'dashed',
          (a.x + a.w + b.x) / 2,
          yMid,
          e?.kind === 'bidirectional',
        ),
      )
    }
    // turn arrow to next row (boustrophedon)
    if (i + perRow < measured.length) {
      const last = rowBoxes[rowBoxes.length - 1]!
      const turnX = last.x + last.w / 2
      parts.push(
        edgePath(
          `M ${round2(turnX)} ${round2(last.y + last.h)} L ${round2(turnX)} ${round2(y + rowH + 20)}`,
          undefined,
          false,
        ),
      )
    }
    y += rowH + 40
    i += perRow
  }

  const foot = chrome.measureFooter(y)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'flow' }
}

function renderLayered(
  spec: FlowSpec,
  nodes: ParsedFlowNode[],
  edges: ParsedFlowEdge[],
  direction: 'LR' | 'TB',
  chrome: ReturnType<typeof layoutChrome>,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const ranks = topologicalRanks(nodes, edges)
  const order = barycenterOrder(nodes, edges, ranks)
  const pad = chrome.pad
  const alleyGap = direction === 'LR' ? 68 : 52
  const maxNodeW = direction === 'LR' ? 130 : widthPx - pad * 2 - 20
  const measured = new Map(
    nodes.map((n) => [n.id, { n, ...measureNode(n, maxNodeW) }] as const),
  )

  const byRank = new Map<number, string[]>()
  for (const n of nodes) {
    const r = ranks.get(n.id) ?? 0
    if (!byRank.has(r)) byRank.set(r, [])
    byRank.get(r)!.push(n.id)
  }
  for (const [, ids] of byRank) {
    ids.sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
  }
  const rankKeys = [...byRank.keys()].sort((a, b) => a - b)

  const boxes = new Map<string, NodeBox>()
  const parts: string[] = [chrome.headerSvg]
  let contentBottom = chrome.headerBottom

  const longSpanCount = edges.filter((e) => {
    const ra = ranks.get(e.fromId) ?? 0
    const rb = ranks.get(e.toId) ?? 0
    return rb > ra + 1
  }).length
  const topLaneH = longSpanCount > 0 ? 22 + longSpanCount * 10 : 0

  if (direction === 'LR') {
    let x = pad
    const nodeStartY = chrome.headerBottom + 8 + topLaneH
    for (const r of rankKeys) {
      const ids = byRank.get(r)!
      const colW = Math.max(...ids.map((id) => measured.get(id)!.w))
      let y = nodeStartY
      for (const id of ids) {
        const m = measured.get(id)!
        const box: NodeBox = {
          id,
          label: m.n.label,
          sublabel: m.n.sublabel,
          tone: m.n.tone,
          x,
          y,
          w: m.w,
          h: m.h,
          rank: r,
          order: order.get(id) ?? 0,
        }
        boxes.set(id, box)
        parts.push(drawNode(box, m.labelLines, m.subLines))
        contentBottom = Math.max(contentBottom, y + m.h)
        y += m.h + 16
      }
      x += colW + alleyGap
    }

    // edges — bypass lanes live in reserved topLaneH above nodes
    const outCount = new Map<string, number>()
    for (const e of edges) outCount.set(e.fromId, (outCount.get(e.fromId) ?? 0) + 1)
    const outIdx = new Map<string, number>()
    let bypassLaneY = nodeStartY - 18

    for (const e of edges) {
      const a = boxes.get(e.fromId)!
      const b = boxes.get(e.toId)!
      const oi = outIdx.get(e.fromId) ?? 0
      outIdx.set(e.fromId, oi + 1)
      const stagger = (oi - ((outCount.get(e.fromId) ?? 1) - 1) / 2) * 6
      const x1 = a.x + a.w
      const y1 = a.y + a.h / 2 + stagger
      const x2 = b.x
      const y2 = b.y + b.h / 2
      const bi = e.kind === 'bidirectional'

      if (b.rank === a.rank + 1) {
        const d = sCurve(x1, y1, x2, y2)
        const mx = (x1 + x2) / 2
        parts.push(edgePath(d, e.label, e.kind === 'dashed', mx, (y1 + y2) / 2, bi))
      } else if (b.rank > a.rank + 1) {
        const topPortY = a.y
        const laneY = Math.max(chrome.headerBottom + 6, bypassLaneY)
        bypassLaneY -= 10
        const d = `M ${round2(x1)} ${round2(topPortY)} C ${round2(x1)} ${round2(laneY)}, ${round2(x2)} ${round2(laneY)}, ${round2(x2)} ${round2(b.y)}`
        parts.push(edgePath(d, e.label, e.kind === 'dashed', (x1 + x2) / 2, laneY, bi))
        contentBottom = Math.max(contentBottom, a.y + a.h)
      } else {
        const d = sCurve(x1, y1, x2, y2)
        parts.push(edgePath(d, e.label, e.kind === 'dashed', (x1 + x2) / 2, (y1 + y2) / 2, bi))
      }
    }
  } else {
    // TB — vertical S-curves; reserve topLaneH for long-span bypasses when needed
    let y = chrome.headerBottom + topLaneH
    for (const r of rankKeys) {
      const ids = byRank.get(r)!
      const rowH = Math.max(...ids.map((id) => measured.get(id)!.h))
      const totalW =
        ids.reduce((s, id) => s + measured.get(id)!.w, 0) + 16 * (ids.length - 1)
      let x = pad + Math.max(0, (widthPx - pad * 2 - totalW) / 2)
      for (const id of ids) {
        const m = measured.get(id)!
        const box: NodeBox = {
          id,
          label: m.n.label,
          sublabel: m.n.sublabel,
          tone: m.n.tone,
          x,
          y,
          w: m.w,
          h: m.h,
          rank: r,
          order: order.get(id) ?? 0,
        }
        boxes.set(id, box)
        parts.push(drawNode(box, m.labelLines, m.subLines))
        x += m.w + 16
      }
      contentBottom = y + rowH
      y += rowH + alleyGap
    }
    for (const e of edges) {
      const a = boxes.get(e.fromId)!
      const b = boxes.get(e.toId)!
      const x1 = a.x + a.w / 2
      const y1 = a.y + a.h
      const x2 = b.x + b.w / 2
      const y2 = b.y
      const d = sCurveV(x1, y1, x2, y2)
      parts.push(
        edgePath(
          d,
          e.label,
          e.kind === 'dashed',
          (x1 + x2) / 2,
          (y1 + y2) / 2,
          e.kind === 'bidirectional',
        ),
      )
    }
  }

  const foot = chrome.measureFooter(contentBottom + 12)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'flow' }
}

function renderCauseEffect(
  spec: FlowSpec,
  nodes: ParsedFlowNode[],
  edges: ParsedFlowEdge[],
  chrome: ReturnType<typeof layoutChrome>,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  // center = node with both in and out, else nodes[0]
  const indeg = new Map(nodes.map((n) => [n.id, 0]))
  const outdeg = new Map(nodes.map((n) => [n.id, 0]))
  for (const e of edges) {
    indeg.set(e.toId, (indeg.get(e.toId) ?? 0) + 1)
    outdeg.set(e.fromId, (outdeg.get(e.fromId) ?? 0) + 1)
  }
  let center =
    nodes.find((n) => (indeg.get(n.id) ?? 0) > 0 && (outdeg.get(n.id) ?? 0) > 0) ?? nodes[0]!

  const causes = nodes.filter(
    (n) => n.id !== center.id && edges.some((e) => e.toId === center.id && e.fromId === n.id),
  )
  const effects = nodes.filter(
    (n) => n.id !== center.id && edges.some((e) => e.fromId === center.id && e.toId === n.id),
  )
  // leftover unassigned
  for (const n of nodes) {
    if (n.id === center.id) continue
    if (!causes.includes(n) && !effects.includes(n)) {
      if (causes.length <= effects.length) causes.push(n)
      else effects.push(n)
    }
  }

  const pad = chrome.pad
  const colW = (widthPx - pad * 2 - 40) / 3
  const parts: string[] = [chrome.headerSvg]
  const axis = spec.axisLabels ?? ['Causes', 'Focus', 'Effects']
  const headers = [axis[0] ?? 'Causes', axis[1] ?? 'Focus', axis[2] ?? 'Effects']
  let y = chrome.headerBottom
  headers.forEach((h, i) => {
    parts.push(
      textEl(pad + colW * i + colW / 2 + i * 20, y + 10, h, {
        size: 10,
        fill: '#57534E',
        anchor: 'middle',
      }),
    )
  })
  y += 22

  const measure = (n: ParsedFlowNode) => measureNode(n, colW - 8)
  const causeBoxes: NodeBox[] = []
  const effectBoxes: NodeBox[] = []
  let cy = y
  for (const n of causes) {
    const m = measure(n)
    const box: NodeBox = {
      id: n.id,
      label: n.label,
      sublabel: n.sublabel,
      tone: n.tone,
      x: pad,
      y: cy,
      w: m.w,
      h: m.h,
      rank: 0,
      order: 0,
    }
    causeBoxes.push(box)
    parts.push(drawNode(box, m.labelLines, m.subLines))
    cy += m.h + 12
  }
  let ey = y
  for (const n of effects) {
    const m = measure(n)
    const box: NodeBox = {
      id: n.id,
      label: n.label,
      sublabel: n.sublabel,
      tone: n.tone,
      x: pad + (colW + 20) * 2,
      y: ey,
      w: m.w,
      h: m.h,
      rank: 2,
      order: 0,
    }
    effectBoxes.push(box)
    parts.push(drawNode(box, m.labelLines, m.subLines))
    ey += m.h + 12
  }

  const cm = measure(center)
  const centerY = y + Math.max(0, (Math.max(cy, ey) - y - cm.h) / 2)
  const cBox: NodeBox = {
    id: center.id,
    label: center.label,
    sublabel: center.sublabel,
    tone: center.tone,
    x: pad + colW + 20,
    y: centerY,
    w: cm.w,
    h: cm.h,
    rank: 1,
    order: 0,
  }
  parts.push(drawNode(cBox, cm.labelLines, cm.subLines))

  for (const a of causeBoxes) {
    const d = sCurve(a.x + a.w, a.y + a.h / 2, cBox.x, cBox.y + cBox.h / 2)
    parts.push(edgePath(d, undefined, false))
  }
  for (const b of effectBoxes) {
    const d = sCurve(cBox.x + cBox.w, cBox.y + cBox.h / 2, b.x, b.y + b.h / 2)
    parts.push(edgePath(d, undefined, false))
  }

  const contentBottom = Math.max(cy, ey, centerY + cm.h) + 8
  const foot = chrome.measureFooter(contentBottom)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'flow' }
}

function renderCycle(
  spec: FlowSpec,
  nodes: ParsedFlowNode[],
  edges: ParsedFlowEdge[],
  chrome: ReturnType<typeof layoutChrome>,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const pad = chrome.pad
  const cx = widthPx / 2
  const measured = nodes.map((n) => ({ n, ...measureNode(n, 120) }))
  const maxH = Math.max(...measured.map((m) => m.h))
  const maxW = Math.max(...measured.map((m) => m.w))
  const rx = Math.min((widthPx - pad * 2) / 2 - maxW / 2 - 8, size === 'side' ? 70 : 180)
  const ry = Math.max(70, maxH + 40)
  const startY = chrome.headerBottom + ry + maxH / 2 + 8

  const parts: string[] = [chrome.headerSvg]
  const boxes: NodeBox[] = []
  const N = nodes.length
  for (let i = 0; i < N; i++) {
    const angle = -Math.PI / 2 + (i * 2 * Math.PI) / N
    const m = measured[i]!
    const x = cx + rx * Math.cos(angle) - m.w / 2
    const y = startY + ry * Math.sin(angle) - m.h / 2
    const box: NodeBox = {
      id: m.n.id,
      label: m.n.label,
      sublabel: m.n.sublabel,
      tone: m.n.tone,
      x,
      y,
      w: m.w,
      h: m.h,
      rank: 0,
      order: i,
    }
    boxes.push(box)
    parts.push(drawNode(box, m.labelLines, m.subLines))
  }

  for (let i = 0; i < N; i++) {
    const a = boxes[i]!
    const b = boxes[(i + 1) % N]!
    const x1 = a.x + a.w / 2
    const y1 = a.y + a.h / 2
    const x2 = b.x + b.w / 2
    const y2 = b.y + b.h / 2
    // outward bowed quadratic
    const mx = (x1 + x2) / 2 - cx
    const my = (y1 + y2) / 2 - startY
    const mag = Math.hypot(mx, my) || 1
    const bow = 28
    const qx = (x1 + x2) / 2 + (mx / mag) * bow
    const qy = (y1 + y2) / 2 + (my / mag) * bow
    // ports on box edges approx toward next
    const ax = a.x + a.w / 2 + ((x2 - x1) / mag) * (a.w / 2)
    const ay = a.y + a.h / 2 + ((y2 - y1) / mag) * (a.h / 2)
    const bx = b.x + b.w / 2 - ((x2 - x1) / mag) * (b.w / 2)
    const by = b.y + b.h / 2 - ((y2 - y1) / mag) * (b.h / 2)
    const e = edges.find((ed) => ed.fromId === a.id && ed.toId === b.id)
    parts.push(
      edgePath(
        `M ${round2(ax)} ${round2(ay)} Q ${round2(qx)} ${round2(qy)} ${round2(bx)} ${round2(by)}`,
        e?.label,
        e?.kind === 'dashed',
        qx,
        qy,
        e?.kind === 'bidirectional',
      ),
    )
  }

  const contentBottom = startY + ry + maxH / 2 + 16
  const foot = chrome.measureFooter(contentBottom)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'flow' }
}

function renderMatrix(
  spec: FlowSpec,
  nodes: ParsedFlowNode[],
  chrome: ReturnType<typeof layoutChrome>,
  widthPx: number,
  size: 'full' | 'side',
): CompiledPlate {
  const pad = chrome.pad
  const axis = spec.axisLabels ?? []
  const parts: string[] = [chrome.headerSvg]
  let y = chrome.headerBottom
  const gridW = widthPx - pad * 2
  const cellW = gridW / 2
  const cellH = size === 'side' ? 70 : 90

  if (axis.length >= 2) {
    if (axis.length >= 4) {
      parts.push(textEl(pad + cellW / 2, y + 10, axis[0]!, { size: 9, fill: '#57534E', anchor: 'middle' }))
      parts.push(textEl(pad + cellW + cellW / 2, y + 10, axis[1]!, { size: 9, fill: '#57534E', anchor: 'middle' }))
      // y labels drawn beside
      parts.push(textEl(pad - 2, y + 20 + cellH / 2, axis[2]!, { size: 9, fill: '#57534E', anchor: 'end' }))
      parts.push(textEl(pad - 2, y + 20 + cellH + cellH / 2, axis[3]!, { size: 9, fill: '#57534E', anchor: 'end' }))
    } else {
      parts.push(textEl(pad + gridW / 2, y + 10, axis[0]!, { size: 9, fill: '#57534E', anchor: 'middle' }))
      parts.push(
        `<text x="${pad - 2}" y="${y + 20 + cellH}" font-family="'Liberation Sans', Arial, Helvetica, sans-serif" font-size="9" fill="#57534E" text-anchor="middle" transform="rotate(-90 ${pad - 2} ${y + 20 + cellH})">${escapeXml(axis[1]!)}</text>`,
      )
    }
    y += 18
  }

  const positions = [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ] as const
  parts.push(
    `<rect x="${pad}" y="${y}" width="${gridW}" height="${cellH * 2}" fill="none" stroke="#1C1917" stroke-width="1.4"/>`,
  )
  parts.push(
    `<line x1="${pad + cellW}" y1="${y}" x2="${pad + cellW}" y2="${y + cellH * 2}" stroke="#1C1917" stroke-width="1"/>`,
  )
  parts.push(
    `<line x1="${pad}" y1="${y + cellH}" x2="${pad + gridW}" y2="${y + cellH}" stroke="#1C1917" stroke-width="1"/>`,
  )

  nodes.forEach((n, i) => {
    const [cx, cy] = positions[i]!
    const m = measureNode(n, cellW - 16)
    const x = pad + cx * cellW + (cellW - m.w) / 2
    const yy = y + cy * cellH + (cellH - m.h) / 2
    const box: NodeBox = {
      id: n.id,
      label: n.label,
      sublabel: n.sublabel,
      tone: n.tone,
      x,
      y: yy,
      w: m.w,
      h: m.h,
      rank: 0,
      order: i,
    }
    parts.push(drawNode(box, m.labelLines, m.subLines))
  })

  const contentBottom = y + cellH * 2 + 8
  const foot = chrome.measureFooter(contentBottom)
  const heightPx = Math.max(80, Math.ceil(foot.heightPx))
  const body = bgRect(widthPx, heightPx) + parts.join('') + foot.svg
  const svg = buildSvgRoot({ widthPx, heightPx, ariaLabel: spec.title, body, defs: arrowMarkerDefs() })
  assertSafeSvgMarkup(svg)
  return { svg, widthPx, heightPx, title: spec.title, size, kind: 'flow' }
}
