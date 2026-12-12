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
