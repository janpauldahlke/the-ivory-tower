/**
 * Pure view-model & declarative leaf contract for the Studio Leaves health branch.
 * Zero `@deepseek-ai/*` or `node:*` imports — directly testable via `lib/core.mjs` (`node --test`).
 */

export interface StudioLeafControl {
  readonly kind: 'select' | 'toggle'
  readonly endpoint: string
  /** JSON key sent in POST body (e.g. 'mode', 'uiMode', 'enabled'). */
  readonly field: string
  /** JSON key read from /health response. */
  readonly valueKey: string
  readonly options: readonly { readonly value: string | boolean; readonly labelKey: string }[]
}

export interface StudioLeafDescriptor {
  readonly id: string
  readonly group: 'spine' | 'leaf'
  readonly labelKey: string
  readonly healthEndpoint: string
  /** Optional rightbar tab opened by "Open" action (e.g. 'galley', 'fundus', 'plates'). */
  readonly tabKind?: string | null
  readonly control?: StudioLeafControl | null
  /** Optional dotted JSON paths on /health fallback when `payload.summary` is absent. */
  readonly summaryFields?: readonly string[]
}

export type StudioLeafHealthStatus = 'healthy' | 'degraded' | 'fault' | 'paused' | 'silent'

export interface StudioLeafObserverError {
  readonly site: string
  readonly message: string
  readonly at?: string
}

export interface LeafProbeResult {
  readonly ok: boolean
  readonly httpStatus?: number | null
  readonly payload?: unknown
  readonly errorMessage?: string | null
}

export interface StudioLeafSnapshot {
  readonly descriptor: StudioLeafDescriptor
  readonly status: StudioLeafHealthStatus
  readonly ok: boolean
  readonly version: string | null
  readonly summary: string | null
  readonly observerErrors: number
  readonly lastObserverError: StudioLeafObserverError | null
  readonly controlValue: string | boolean | null
  readonly httpStatus: number | null
  readonly errorMessage: string | null
}

export interface StudioLeavesSummary {
  readonly total: number
  readonly healthy: number
  readonly degraded: number
  readonly fault: number
  readonly paused: number
  readonly silent: number
  readonly overall: StudioLeafHealthStatus
}

export interface LeafNodeLayout {
  readonly descriptor: StudioLeafDescriptor
  readonly x: number
  readonly y: number
  readonly width: number
  readonly height: number
  readonly connectorPath: string | null
}

export interface LeafBranchLayout {
  readonly width: number
  readonly height: number
  readonly spineLineX: number
  readonly spineLineY1: number
  readonly spineLineY2: number
  readonly spineNodes: readonly LeafNodeLayout[]
  readonly leafNodes: readonly LeafNodeLayout[]
}

export interface BotanicalSpineNodeLayout {
  readonly descriptor: StudioLeafDescriptor
  readonly cx: number
  readonly cy: number
  readonly ringRadius: number
  readonly tickPath: string
  readonly labelX: number
  readonly labelY: number
  readonly labelAnchor: 'start' | 'end'
}

export interface BotanicalLeafNodeLayout {
  readonly descriptor: StudioLeafDescriptor
  readonly side: 'left' | 'right'
  readonly originX: number
  readonly originY: number
  readonly cx: number
  readonly cy: number
  readonly angleDeg: number
  readonly twigPath: string
  readonly leafPath: string
  readonly veinPath: string
  readonly labelX: number
  readonly labelY: number
  readonly labelAnchor: 'start' | 'end'
}

export interface BotanicalTreeLayout {
  readonly width: number
  readonly height: number
  readonly trunkPath: string
  readonly rootTrunkPath: string
  readonly upperTrunkPath: string
  readonly rootPaths: readonly string[]
  readonly spineNodes: readonly BotanicalSpineNodeLayout[]
  readonly leafNodes: readonly BotanicalLeafNodeLayout[]
}

export interface MiniSprigLeafLayout {
  readonly descriptor: StudioLeafDescriptor
  readonly cx: number
  readonly cy: number
  readonly angleDeg: number
  readonly leafPath: string
  readonly veinPath: string
}

export interface MiniSprigLayout {
  readonly width: number
  readonly height: number
  readonly stemPath: string
  readonly leaves: readonly MiniSprigLeafLayout[]
}

export const DEFAULT_STUDIO_LEAVES: readonly StudioLeafDescriptor[] = Object.freeze([
  // Core Spine (locked ON)
  Object.freeze({
    id: 'dsh-ivory-shell',
    group: 'spine',
    labelKey: 'leafIvoryShell',
    healthEndpoint: '/api/ivory-shell/status',
    tabKind: null,
    control: null,
  }),
  Object.freeze({
    id: 'dsh-regisseur',
    group: 'spine',
    labelKey: 'leafRegisseur',
    healthEndpoint: '/api/regisseur/health',
    tabKind: null,
    control: null,
  }),
  Object.freeze({
    id: 'dsh-galley',
    group: 'spine',
    labelKey: 'leafGalley',
    healthEndpoint: '/api/galley/health',
    tabKind: 'galley',
    control: null,
  }),

  // Optional Leaves
  Object.freeze({
    id: 'dsh-fundus',
    group: 'leaf',
    labelKey: 'leafFundus',
    healthEndpoint: '/api/fundus/health',
    tabKind: 'fundus',
    control: null,
  }),
  Object.freeze({
    id: 'dsh-plates',
    group: 'leaf',
    labelKey: 'leafPlates',
    healthEndpoint: '/api/plates/health',
    tabKind: 'plates',
    control: null,
  }),
  Object.freeze({
    id: 'dsh-morgue',
    group: 'leaf',
    labelKey: 'leafMorgue',
    healthEndpoint: '/api/morgue/health',
    tabKind: null,
    control: null,
  }),
  Object.freeze({
    id: 'dsh-echo',
    group: 'leaf',
    labelKey: 'leafEcho',
    healthEndpoint: '/api/echo/health',
    tabKind: null,
    control: Object.freeze({
      kind: 'select',
      endpoint: '/api/echo/mode',
      field: 'mode',
      valueKey: 'mode',
      options: Object.freeze([
        Object.freeze({ value: 'off', labelKey: 'leafControlOff' }),
        Object.freeze({ value: 'course-only', labelKey: 'leafControlCourseOnly' }),
        Object.freeze({ value: 'full', labelKey: 'leafControlFull' }),
      ]),
    }),
  }),
  Object.freeze({
    id: 'dsh-cache-pilot',
    group: 'leaf',
    labelKey: 'leafCachePilot',
    healthEndpoint: '/api/cache-pilot/health',
    tabKind: null,
    control: Object.freeze({
      kind: 'select',
      endpoint: '/api/cache-pilot/settings',
      field: 'uiMode',
      valueKey: 'uiMode',
      options: Object.freeze([
        Object.freeze({ value: 'headless', labelKey: 'leafControlHeadless' }),
        Object.freeze({ value: 'pill', labelKey: 'leafControlPill' }),
        Object.freeze({ value: 'full', labelKey: 'leafControlFull' }),
      ]),
    }),
  }),
])

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function readControlValue(
  payload: Record<string, unknown>,
  descriptor?: StudioLeafDescriptor,
): string | boolean | null {
  const key = descriptor?.control?.valueKey
  if (key && key in payload) {
    const raw = payload[key]
    if (typeof raw === 'string' || typeof raw === 'boolean') return raw
  }
  return null
}

export function parseObserverError(raw: unknown): StudioLeafObserverError | null {
  if (typeof raw === 'string' && raw.trim().length > 0) {
    return { site: '', message: raw.trim() }
  }
  if (!isPlainRecord(raw)) return null
  const site = typeof raw.site === 'string' ? raw.site.trim() : ''
  const message = typeof raw.message === 'string' ? raw.message.trim() : ''
  const at = typeof raw.at === 'string' && raw.at.trim().length > 0 ? raw.at.trim() : undefined
  if (!site && !message) return null
  return at ? { site, message, at } : { site, message }
}

/**
 * Deterministic leaf health status derivation:
 * - `!ok` -> `'fault'` (Terracotta Red)
 * - `ok && observerErrors > 0` -> `'degraded'` (Ochre / Amber)
 * - `ok && (mode === 'off' || enabled === false)` -> `'paused'` (Muted Ink)
 * - `ok && uiMode === 'headless'` -> `'silent'` (Muted Ink)
 * - `ok && observerErrors === 0` -> `'healthy'` (Sage Green)
 */
export function deriveLeafStatus(
  payload: unknown,
  descriptor?: StudioLeafDescriptor,
): StudioLeafHealthStatus {
  if (!isPlainRecord(payload) || payload.ok !== true) {
    return 'fault'
  }

  const observerErrors =
    typeof payload.observerErrors === 'number' && Number.isFinite(payload.observerErrors)
      ? Math.max(0, Math.trunc(payload.observerErrors))
      : 0

  if (observerErrors > 0) {
    return 'degraded'
  }

  const controlVal = readControlValue(payload, descriptor)
  if (
    controlVal === 'off' ||
    controlVal === false ||
    payload.mode === 'off' ||
    payload.enabled === false
  ) {
    return 'paused'
  }

  if (controlVal === 'headless' || payload.uiMode === 'headless') {
    return 'silent'
  }

  return 'healthy'
}

function readDottedScalar(obj: Record<string, unknown>, path: string): string | number | boolean | null {
  let cur: unknown = obj
  for (const part of path.split('.')) {
    if (!isPlainRecord(cur) || !(part in cur)) return null
    cur = cur[part]
  }
  return typeof cur === 'string' || typeof cur === 'number' || typeof cur === 'boolean' ? cur : null
}

function extractLeafSummary(
  payload: Record<string, unknown>,
  descriptor?: StudioLeafDescriptor,
): string | null {
  if (typeof payload.summary === 'string' && payload.summary.trim().length > 0) {
    return payload.summary.trim()
  }
  const fields = descriptor?.summaryFields
  if (!fields || fields.length === 0) return null
  const parts: string[] = []
  for (const field of fields) {
    const val = readDottedScalar(payload, field)
    if (val === null) continue
    const label = field.split('.').pop() || field
    parts.push(`${label}: ${String(val)}`)
  }
  return parts.length > 0 ? parts.join(' · ') : null
}

export function buildLeafSnapshot(
  descriptor: StudioLeafDescriptor,
  probe: LeafProbeResult,
): StudioLeafSnapshot {
  const payload = isPlainRecord(probe.payload) ? probe.payload : null
  const payloadOk = Boolean(probe.ok && payload && payload.ok === true)
  const status = payloadOk ? deriveLeafStatus(payload, descriptor) : 'fault'

  const version =
    payload && typeof payload.version === 'string' && payload.version.trim().length > 0
      ? payload.version.trim()
      : null

  const summary = payload ? extractLeafSummary(payload, descriptor) : null

  const observerErrors =
    payload && typeof payload.observerErrors === 'number' && Number.isFinite(payload.observerErrors)
      ? Math.max(0, Math.trunc(payload.observerErrors))
      : 0

  const lastObserverError = payload ? parseObserverError(payload.lastObserverError) : null
  const controlValue = payload ? readControlValue(payload, descriptor) : null

  const errorMessage = !payloadOk
    ? probe.errorMessage ||
      (payload && typeof payload.message === 'string' && payload.message.trim().length > 0
        ? payload.message.trim()
        : typeof probe.httpStatus === 'number'
          ? `HTTP ${probe.httpStatus}`
          : 'Unreachable')
    : null

  return {
    descriptor,
    status,
    ok: payloadOk,
    version,
    summary,
    observerErrors,
    lastObserverError,
    controlValue,
    httpStatus: typeof probe.httpStatus === 'number' ? probe.httpStatus : null,
    errorMessage,
  }
}

export function summarizeLeaves(snapshots: readonly StudioLeafSnapshot[]): StudioLeavesSummary {
  let healthy = 0
  let degraded = 0
  let fault = 0
  let paused = 0
  let silent = 0

  for (const snap of snapshots) {
    if (snap.status === 'healthy') healthy += 1
    else if (snap.status === 'degraded') degraded += 1
    else if (snap.status === 'fault') fault += 1
    else if (snap.status === 'paused') paused += 1
    else if (snap.status === 'silent') silent += 1
  }

  const overall: StudioLeafHealthStatus =
    fault > 0
      ? 'fault'
      : degraded > 0
        ? 'degraded'
        : healthy > 0
          ? 'healthy'
          : paused > 0
            ? 'paused'
            : 'silent'

  return {
    total: snapshots.length,
    healthy,
    degraded,
    fault,
    paused,
    silent,
    overall,
  }
}

/**
 * Deterministic SVG coordinates for the Paper & Ink Branch & Leaves diagram.
 * Adapts automatically to any number of spine and optional leaf descriptors.
 */
export function computeLeafBranchLayout(
  descriptors: readonly StudioLeafDescriptor[],
): LeafBranchLayout {
  const spineItems = descriptors.filter((d) => d.group === 'spine')
  const leafItems = descriptors.filter((d) => d.group !== 'spine')

  const width = 480
  const nodeWidth = 176
  const nodeHeight = 32
  const spineX = 32
  const leafX = 272
  const spineGap = 54
  const leafGap = 44
  const topPad = 34
  const bottomPad = 24

  const spineSpan = spineItems.length > 0 ? (spineItems.length - 1) * spineGap + nodeHeight : 0
  const leafSpan = leafItems.length > 0 ? (leafItems.length - 1) * leafGap + nodeHeight : 0
  const contentHeight = Math.max(spineSpan, leafSpan, nodeHeight)
  const height = topPad + contentHeight + bottomPad

  const spineOffsetY = topPad + Math.max(0, Math.round((contentHeight - spineSpan) / 2))
  const leafOffsetY = topPad + Math.max(0, Math.round((contentHeight - leafSpan) / 2))

  const spineNodes: LeafNodeLayout[] = spineItems.map((descriptor, idx) => ({
    descriptor,
    x: spineX,
    y: spineOffsetY + idx * spineGap,
    width: nodeWidth,
    height: nodeHeight,
    connectorPath: null,
  }))

  const branchAnchorX = spineX + nodeWidth
  const branchAnchorY =
    spineNodes.length > 0
      ? Math.round(
          (spineNodes[0].y + spineNodes[spineNodes.length - 1].y + nodeHeight) / 2,
        )
      : Math.round(height / 2)

  const leafNodes: LeafNodeLayout[] = leafItems.map((descriptor, idx) => {
    const y = leafOffsetY + idx * leafGap
    const targetY = y + Math.round(nodeHeight / 2)
    const c1x = branchAnchorX + 30
    const c2x = leafX - 30
    return {
      descriptor,
      x: leafX,
      y,
      width: nodeWidth,
      height: nodeHeight,
      connectorPath: `M ${branchAnchorX} ${branchAnchorY} C ${c1x} ${branchAnchorY}, ${c2x} ${targetY}, ${leafX} ${targetY}`,
    }
  })

  const spineLineX = spineX + 16
  const spineLineY1 = spineNodes.length > 0 ? spineNodes[0].y + Math.round(nodeHeight / 2) : topPad
  const spineLineY2 =
    spineNodes.length > 0
      ? spineNodes[spineNodes.length - 1].y + Math.round(nodeHeight / 2)
      : topPad

  return {
    width,
    height,
    spineLineX,
    spineLineY1,
    spineLineY2,
    spineNodes,
    leafNodes,
  }
}

export const BOTANICAL_LEAF_PATH = 'M 0 0 C 5 -6, 13 -6, 19 0 C 13 6, 5 6, 0 0 Z'
export const BOTANICAL_VEIN_PATH = 'M 2 0 L 16 0'
export const MINI_SPRIG_LEAF_PATH = 'M 0 0 C 3 -3.4, 7.5 -3.4, 11 0 C 7.5 3.4, 3 3.4, 0 0 Z'
export const MINI_SPRIG_VEIN_PATH = 'M 1.5 0 L 9 0'

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function evalCubic1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3
}

/**
 * Pure deterministic 19th-century herbarium sapling geometry (`260×256` default viewBox).
 * Scales smoothly for any descriptor count (N = 8 today; N = 12+ grows gracefully up the crown).
 */
export function buildBotanicalTreeLayout(
  descriptors: readonly StudioLeafDescriptor[],
): BotanicalTreeLayout {
  const spineItems = descriptors.filter((d) => d.group === 'spine')
  const leafItems = descriptors.filter((d) => d.group !== 'spine')

  const width = 260
  const extraLeaves = Math.max(0, leafItems.length - 6)
  const height = 256 + extraLeaves * 18
  const yBottom = height - 24
  const yTop = 28
  const span = yBottom - yTop
  const yMid = round1(yBottom - span * 0.46)

  // Lower S-curve trunk (roots -> mid-trunk) & upper stem (mid-trunk -> crown tip)
  const p0 = { x: 130, y: yBottom }
  const p1 = { x: 126, y: round1(yBottom - span * 0.16) }
  const p2 = { x: 136, y: round1(yBottom - span * 0.32) }
  const p3 = { x: 129, y: yMid }

  const q1 = { x: 123, y: round1(yMid - span * 0.18) }
  const q2 = { x: 135, y: round1(yTop + span * 0.16) }
  const q3 = { x: 130, y: yTop }

  const rootTrunkPath = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`
  const upperTrunkPath = `M ${p3.x} ${p3.y} C ${q1.x} ${q1.y}, ${q2.x} ${q2.y}, ${q3.x} ${q3.y}`
  const trunkPath = `${rootTrunkPath} C ${q1.x} ${q1.y}, ${q2.x} ${q2.y}, ${q3.x} ${q3.y}`

  const rootPaths: readonly string[] = Object.freeze([
    `M 130 ${yBottom} C 122 ${yBottom + 4}, 113 ${yBottom + 6}, 103 ${yBottom + 7}`,
    `M 130 ${yBottom} C 138 ${yBottom + 4}, 147 ${yBottom + 6}, 158 ${yBottom + 7}`,
    `M 129 ${yBottom + 1} C 126 ${yBottom + 5}, 123 ${yBottom + 8}, 119 ${yBottom + 10}`,
  ])

  // Sample exact (x, y) on the 2-segment cubic trunk for u in [0, 1] (0 = root, 1 = crown)
  const sampleTrunk = (u: number): { x: number; y: number } => {
    const clamped = Math.max(0, Math.min(1, u))
    if (clamped <= 0.46) {
      const t = clamped / 0.46
      return {
        x: round1(evalCubic1D(p0.x, p1.x, p2.x, p3.x, t)),
        y: round1(evalCubic1D(p0.y, p1.y, p2.y, p3.y, t)),
      }
    }
    const t = (clamped - 0.46) / 0.54
    return {
      x: round1(evalCubic1D(p3.x, q1.x, q2.x, q3.x, t)),
      y: round1(evalCubic1D(p3.y, q1.y, q2.y, q3.y, t)),
    }
  }

  // Core Spine nodes along lower-to-mid trunk
  const spineNodes: BotanicalSpineNodeLayout[] = spineItems.map((descriptor, idx) => {
    const u =
      spineItems.length === 1
        ? 0.24
        : 0.1 + (idx / (spineItems.length - 1)) * 0.31
    const pt = sampleTrunk(u)
    const isRight = idx % 2 === 0
    const tickEndX = isRight ? round1(pt.x + 15) : round1(pt.x - 15)
    const labelX = isRight ? round1(pt.x + 19) : round1(pt.x - 19)
    return {
      descriptor,
      cx: pt.x,
      cy: pt.y,
      ringRadius: 4.5,
      tickPath: `M ${round1(pt.x + (isRight ? 4.5 : -4.5))} ${pt.y} L ${tickEndX} ${pt.y}`,
      labelX,
      labelY: round1(pt.y + 3.5),
      labelAnchor: isRight ? 'start' : 'end',
    }
  })

  // Optional Leaves alternating left/right twigs rising into the crown
  const leafNodes: BotanicalLeafNodeLayout[] = leafItems.map((descriptor, idx) => {
    const frac = leafItems.length === 1 ? 0.5 : idx / (leafItems.length - 1)
    const u = 0.45 + frac * 0.47
    const origin = sampleTrunk(u)
    const side: 'left' | 'right' = idx % 2 === 0 ? 'left' : 'right'
    const dir = side === 'left' ? -1 : 1

    // Gentle oval crown envelope: slightly wider in mid-crown, tapering toward top
    const reach = round1(36 - Math.abs(frac - 0.38) * 14)
    const lift = round1(11 + frac * 4)
    const cx = round1(origin.x + dir * reach)
    const cy = round1(origin.y - lift)

    const ctrlX = round1(origin.x + dir * (reach * 0.52))
    const ctrlY = round1(origin.y - lift * 0.18)
    const twigPath = `M ${origin.x} ${origin.y} Q ${ctrlX} ${ctrlY} ${cx} ${cy}`

    const baseTilt = 24 + Math.round(frac * 10)
    const angleDeg = side === 'right' ? -baseTilt : -(180 - baseTilt)

    // Leaf tip extends ~17px outward from (cx, cy); anchor label cleanly just beyond tip
    const rawLabelX = side === 'left' ? round1(cx - 21) : round1(cx + 21)
    const labelX = Math.max(6, Math.min(width - 6, rawLabelX))
    const labelY = round1(cy - 3)

    return {
      descriptor,
      side,
      originX: origin.x,
      originY: origin.y,
      cx,
      cy,
      angleDeg,
      twigPath,
      leafPath: BOTANICAL_LEAF_PATH,
      veinPath: BOTANICAL_VEIN_PATH,
      labelX,
      labelY,
      labelAnchor: side === 'left' ? 'end' : 'start',
    }
  })

  return {
    width,
    height,
    trunkPath,
    rootTrunkPath,
    upperTrunkPath,
    rootPaths,
    spineNodes,
    leafNodes,
  }
}

/**
 * Miniature horizontal botanical sprig (`120×26`) for the left sidebar footer plaque.
 * One delicate curved ink stem + N miniature pointed botanical leaves (zero generic circles).
 */
export function buildMiniSprigLayout(
  descriptors: readonly StudioLeafDescriptor[],
): MiniSprigLayout {
  const width = 120
  const height = 26
  const p0 = { x: 6, y: 15 }
  const p1 = { x: 36, y: 11 }
  const p2 = { x: 78, y: 17 }
  const p3 = { x: 112, y: 11 }
  const stemPath = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`

  const count = descriptors.length
  const leaves: MiniSprigLeafLayout[] = descriptors.map((descriptor, idx) => {
    const t = count <= 1 ? 0.5 : 0.1 + (idx / (count - 1)) * 0.8
    const cx = round1(evalCubic1D(p0.x, p1.x, p2.x, p3.x, t))
    const cy = round1(evalCubic1D(p0.y, p1.y, p2.y, p3.y, t))
    const above = idx % 2 === 0
    const angleDeg = above ? -42 : 36
    return {
      descriptor,
      cx,
      cy,
      angleDeg,
      leafPath: MINI_SPRIG_LEAF_PATH,
      veinPath: MINI_SPRIG_VEIN_PATH,
    }
  })

  return {
    width,
    height,
    stemPath,
    leaves,
  }
}
