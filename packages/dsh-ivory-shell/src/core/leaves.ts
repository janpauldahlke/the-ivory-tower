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

export interface BotanicalLeaflet {
  readonly cx: number
  readonly cy: number
  readonly angleDeg: number
  readonly scale: number
  readonly opacityMul: number
  readonly leafPath: string
  readonly veinPath: string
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
  readonly subTwigPaths: readonly string[]
  readonly leafPath: string
  readonly veinPath: string
  readonly leaflets: readonly BotanicalLeaflet[]
  readonly labelX: number
  readonly labelY: number
  readonly labelAnchor: 'start' | 'end'
}

export interface BotanicalTreeLayout {
  readonly width: number
  readonly height: number
  readonly towerCenterX: number
  readonly towerBaseY: number
  readonly trunkPath: string
  readonly rootTrunkPath: string
  readonly upperTrunkPath: string
  readonly rootPaths: readonly string[]
  readonly ambientLeaves: readonly BotanicalLeaflet[]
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

export const BOTANICAL_LEAF_PATH = 'M 0 0 C 4.2 -4.8, 11.5 -4.8, 16.5 0 C 11.5 4.8, 4.2 4.8, 0 0 Z'
export const BOTANICAL_VEIN_PATH = 'M 1.8 0 L 13.8 0'
export const MINI_SPRIG_LEAF_PATH = 'M 0 0 C 3 -3.4, 7.5 -3.4, 11 0 C 7.5 3.4, 3 3.4, 0 0 Z'
export const MINI_SPRIG_VEIN_PATH = 'M 1.5 0 L 9 0'

function round1(n: number): number {
  return Math.round(n * 10) / 10
}

function evalCubic1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const mt = 1 - t
  return mt * mt * mt * p0 + 3 * mt * mt * t * p1 + 3 * mt * t * t * p2 + t * t * t * p3
}

function evalQuad1D(p0: number, p1: number, p2: number, t: number): number {
  const mt = 1 - t
  return mt * mt * p0 + 2 * mt * t * p1 + t * t * p2
}

/**
 * Pure deterministic 19th-century herbarium Ivory Tower & Spiraling Vine geometry
 * (`300×840` soaring ~3H:1W vertical scroll viewBox). Dynamically partitions canopy
 * zones for any descriptor count (`N = 1..16+`) with upward-sweeping 9-leaf boughs.
 */
export function buildBotanicalTreeLayout(
  descriptors: readonly StudioLeafDescriptor[],
): BotanicalTreeLayout {
  const spineItems = descriptors.filter((d) => d.group === 'spine')
  const leafItems = descriptors.filter((d) => d.group !== 'spine')

  const width = 300
  const extraLeaves = Math.max(0, leafItems.length - 6)
  const height = 840 + extraLeaves * 40
  const towerCenterX = 150
  const towerBaseY = height - 72
  const yBottom = towerBaseY
  const yTop = 44
  const span = yBottom - yTop
  const yMid = round1(yBottom - span * 0.48)

  // Spiraling botanical vine wrapping gracefully around the tall slender Ivory Tower shaft
  const p0 = { x: 136, y: yBottom + 2 }
  const p1 = { x: 116, y: round1(yBottom - span * 0.16) }
  const p2 = { x: 184, y: round1(yBottom - span * 0.31) }
  const p3 = { x: 140, y: yMid }

  const q1 = { x: 116, y: round1(yMid - span * 0.18) }
  const q2 = { x: 174, y: round1(yTop + span * 0.16) }
  const q3 = { x: 152, y: yTop }

  const rootTrunkPath = `M ${p0.x} ${p0.y} C ${p1.x} ${p1.y}, ${p2.x} ${p2.y}, ${p3.x} ${p3.y}`
  const upperTrunkPath = `M ${p3.x} ${p3.y} C ${q1.x} ${q1.y}, ${q2.x} ${q2.y}, ${q3.x} ${q3.y}`
  const trunkPath = `${rootTrunkPath} C ${q1.x} ${q1.y}, ${q2.x} ${q2.y}, ${q3.x} ${q3.y}`

  // Delicate engraved roots draping across the stacked scholar's tomes at the base
  const rootPaths: readonly string[] = Object.freeze([
    `M 132 ${yBottom - 1} C 118 ${yBottom + 7}, 104 ${yBottom + 16}, 82 ${yBottom + 24}`,
    `M 138 ${yBottom} C 128 ${yBottom + 12}, 118 ${yBottom + 24}, 106 ${yBottom + 36}`,
    `M 168 ${yBottom - 1} C 182 ${yBottom + 8}, 196 ${yBottom + 16}, 218 ${yBottom + 24}`,
    `M 162 ${yBottom} C 172 ${yBottom + 12}, 182 ${yBottom + 24}, 196 ${yBottom + 35}`,
    `M 147 ${yBottom + 2} C 142 ${yBottom + 14}, 136 ${yBottom + 26}, 128 ${yBottom + 38}`,
    `M 155 ${yBottom + 2} C 160 ${yBottom + 14}, 166 ${yBottom + 26}, 174 ${yBottom + 37}`,
  ])

  const sampleVine = (u: number): { x: number; y: number } => {
    const clamped = Math.max(0, Math.min(1, u))
    if (clamped <= 0.48) {
      const t = clamped / 0.48
      return {
        x: round1(evalCubic1D(p0.x, p1.x, p2.x, p3.x, t)),
        y: round1(evalCubic1D(p0.y, p1.y, p2.y, p3.y, t)),
      }
    }
    const t = (clamped - 0.48) / 0.52
    return {
      x: round1(evalCubic1D(p3.x, q1.x, q2.x, q3.x, t)),
      y: round1(evalCubic1D(p3.y, q1.y, q2.y, q3.y, t)),
    }
  }

  // Core Spine nodes anchored to the tall Ivory Tower architectural tiers (Books/Base -> Shaft -> Balcony)
  const spineNodes: BotanicalSpineNodeLayout[] = spineItems.map((descriptor, idx) => {
    const frac = spineItems.length === 1 ? 0.5 : idx / (spineItems.length - 1)
    const cy = round1(yBottom - 30 - frac * 356)
    const isRight = idx % 2 === 0
    const towerHalfW = round1(19 - frac * 4)
    const cx = round1(towerCenterX + (isRight ? towerHalfW : -towerHalfW))
    const tickEndX = isRight ? round1(cx + 20) : round1(cx - 20)
    const labelX = isRight ? round1(cx + 25) : round1(cx - 25)
    return {
      descriptor,
      cx,
      cy,
      ringRadius: 5.0,
      tickPath: `M ${round1(cx + (isRight ? 5.0 : -5.0))} ${cy} L ${tickEndX} ${cy}`,
      labelX,
      labelY: round1(cy + 4),
      labelAnchor: isRight ? 'start' : 'end',
    }
  })

  // Dynamic Canopy Zones: upward-sweeping forked botanical boughs with 9 pointed leaves each
  const leafNodes: BotanicalLeafNodeLayout[] = leafItems.map((descriptor, idx) => {
    const frac = leafItems.length === 1 ? 0.5 : idx / (leafItems.length - 1)
    const u = 0.22 + frac * 0.7
    const origin = sampleVine(u)
    const side: 'left' | 'right' = idx % 2 === 0 ? 'left' : 'right'
    const dir = side === 'left' ? -1 : 1

    // Slender, soaring botanical silhouette (~3H:1W)
    const envelope = Math.sin((0.18 + frac * 0.72) * Math.PI)
    const reach = round1(52 + envelope * 46)
    const lift = round1(48 + frac * 44)
    const cx = round1(Math.max(34, Math.min(width - 34, origin.x + dir * reach)))
    const cy = round1(Math.max(44, origin.y - lift))

    const ctrlX = round1(origin.x + dir * (reach * 0.46))
    const ctrlY = round1(origin.y - lift * 0.24)
    const twigPath = `M ${origin.x} ${origin.y} Q ${ctrlX} ${ctrlY} ${cx} ${cy}`

    // Sub-twig 1 (inner-upper soaring arch)
    const f1X = round1(evalQuad1D(origin.x, ctrlX, cx, 0.34))
    const f1Y = round1(evalQuad1D(origin.y, ctrlY, cy, 0.34))
    const s1TipX = round1(Math.max(26, Math.min(width - 26, f1X + dir * (reach * 0.34))))
    const s1TipY = round1(Math.max(28, f1Y - 46))
    const s1CtrlX = round1(f1X + dir * (reach * 0.14))
    const s1CtrlY = round1(f1Y - 14)
    const subTwig1 = `M ${f1X} ${f1Y} Q ${s1CtrlX} ${s1CtrlY} ${s1TipX} ${s1TipY}`

    // Sub-twig 2 (mid-upper outer spray)
    const f2X = round1(evalQuad1D(origin.x, ctrlX, cx, 0.58))
    const f2Y = round1(evalQuad1D(origin.y, ctrlY, cy, 0.58))
    const s2TipX = round1(Math.max(24, Math.min(width - 24, f2X + dir * (reach * 0.38))))
    const s2TipY = round1(Math.max(26, f2Y - 34))
    const s2CtrlX = round1(f2X + dir * (reach * 0.18))
    const s2CtrlY = round1(f2Y - 12)
    const subTwig2 = `M ${f2X} ${f2Y} Q ${s2CtrlX} ${s2CtrlY} ${s2TipX} ${s2TipY}`

    // Sub-twig 3 (outer-lower accent sprig)
    const f3X = round1(evalQuad1D(origin.x, ctrlX, cx, 0.74))
    const f3Y = round1(evalQuad1D(origin.y, ctrlY, cy, 0.74))
    const s3TipX = round1(Math.max(28, Math.min(width - 28, f3X + dir * (reach * 0.24))))
    const s3TipY = round1(f3Y + 14)
    const s3CtrlX = round1(f3X + dir * (reach * 0.12))
    const s3CtrlY = round1(f3Y + 11)
    const subTwig3 = `M ${f3X} ${f3Y} Q ${s3CtrlX} ${s3CtrlY} ${s3TipX} ${s3TipY}`

    const baseTilt = 30 + Math.round(frac * 12)
    const angleDeg = side === 'right' ? -baseTilt : -(180 - baseTilt)

    const s1MidX = round1(evalQuad1D(f1X, s1CtrlX, s1TipX, 0.55))
    const s1MidY = round1(evalQuad1D(f1Y, s1CtrlY, s1TipY, 0.55))
    const s2MidX = round1(evalQuad1D(f2X, s2CtrlX, s2TipX, 0.54))
    const s2MidY = round1(evalQuad1D(f2Y, s2CtrlY, s2TipY, 0.54))
    const mainMidX = round1(evalQuad1D(origin.x, ctrlX, cx, 0.46))
    const mainMidY = round1(evalQuad1D(origin.y, ctrlY, cy, 0.46))
    const mainPreTipX = round1(evalQuad1D(origin.x, ctrlX, cx, 0.84))
    const mainPreTipY = round1(evalQuad1D(origin.y, ctrlY, cy, 0.84))

    const leaflets: readonly BotanicalLeaflet[] = Object.freeze([
      Object.freeze({ cx, cy, angleDeg, scale: 1.0, opacityMul: 1.05, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: mainPreTipX, cy: mainPreTipY, angleDeg: side === 'right' ? -62 : -118, scale: 0.78, opacityMul: 0.88, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: mainMidX, cy: mainMidY, angleDeg: side === 'right' ? 22 : 158, scale: 0.74, opacityMul: 0.75, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: s1TipX, cy: s1TipY, angleDeg: side === 'right' ? -68 : -112, scale: 0.86, opacityMul: 0.95, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: s1MidX, cy: s1MidY, angleDeg: side === 'right' ? -24 : -156, scale: 0.7, opacityMul: 0.7, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: s2TipX, cy: s2TipY, angleDeg: side === 'right' ? -46 : -134, scale: 0.9, opacityMul: 1.0, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: s2MidX, cy: s2MidY, angleDeg: side === 'right' ? -80 : -100, scale: 0.72, opacityMul: 0.8, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: s3TipX, cy: s3TipY, angleDeg: side === 'right' ? 14 : 166, scale: 0.8, opacityMul: 0.92, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
      Object.freeze({ cx: s3CtrlX, cy: s3CtrlY, angleDeg: side === 'right' ? 48 : 132, scale: 0.66, opacityMul: 0.72, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
    ])

    const rawLabelX = side === 'left' ? round1(cx - 4) : round1(cx + 4)
    const labelX = Math.max(10, Math.min(width - 10, rawLabelX))
    const labelY = round1(cy + 26)

    return {
      descriptor,
      side,
      originX: origin.x,
      originY: origin.y,
      cx,
      cy,
      angleDeg,
      twigPath,
      subTwigPaths: Object.freeze([subTwig1, subTwig2, subTwig3]),
      leafPath: BOTANICAL_LEAF_PATH,
      veinPath: BOTANICAL_VEIN_PATH,
      leaflets,
      labelX,
      labelY,
      labelAnchor: side === 'left' ? 'end' : 'start',
    }
  })

  // Delicate ambient crown-top & book-base shoots
  const crownPt = sampleVine(0.98)
  const ambientLeaves: readonly BotanicalLeaflet[] = Object.freeze([
    Object.freeze({ cx: crownPt.x, cy: crownPt.y, angleDeg: -84, scale: 0.86, opacityMul: 0.95, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
    Object.freeze({ cx: round1(crownPt.x - 9), cy: round1(crownPt.y + 16), angleDeg: -132, scale: 0.76, opacityMul: 0.8, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
    Object.freeze({ cx: round1(crownPt.x + 10), cy: round1(crownPt.y + 14), angleDeg: -42, scale: 0.76, opacityMul: 0.85, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
    Object.freeze({ cx: round1(crownPt.x - 14), cy: round1(crownPt.y + 34), angleDeg: -146, scale: 0.68, opacityMul: 0.68, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
    Object.freeze({ cx: round1(crownPt.x + 15), cy: round1(crownPt.y + 32), angleDeg: -34, scale: 0.68, opacityMul: 0.72, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
    Object.freeze({ cx: 120, cy: round1(yBottom - 10), angleDeg: -136, scale: 0.62, opacityMul: 0.75, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
    Object.freeze({ cx: 180, cy: round1(yBottom - 12), angleDeg: -44, scale: 0.62, opacityMul: 0.75, leafPath: BOTANICAL_LEAF_PATH, veinPath: BOTANICAL_VEIN_PATH }),
  ])

  return {
    width,
    height,
    towerCenterX,
    towerBaseY,
    trunkPath,
    rootTrunkPath,
    upperTrunkPath,
    rootPaths,
    ambientLeaves,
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
