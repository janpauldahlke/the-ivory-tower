/**
 * dsh-regisseur — shared constants & public type authority.
 * Mirrors Studio cross-organ duck-types directly (never import from gitignored `agent/`).
 */

export const PLUGIN = 'dsh-regisseur'
export const VERSION = '0.1.4'

export const API_ROUTES = Object.freeze({
  HEALTH: '/api/regisseur/health',
  STATE: '/api/regisseur/state',
  MODE: '/api/regisseur/mode',
  SWEEP: '/api/regisseur/sweep',
  METRICS: '/api/regisseur/metrics',
})

export interface HealthProbe {
  readonly ok: true
  readonly plugin: typeof PLUGIN
  readonly version: string
}

// ═══════════════════════════════════════════════════════════════════════════
// 1. Regisseur Modes, Config, Brief & Store Records
// ═══════════════════════════════════════════════════════════════════════════

export type RegisseurMode = 'plan' | 'build' | 'review'
export type RegisseurLock = 'auto' | 'human'

export interface RegisseurConfig {
  /** Enable orchestrator hooks & tools. Default: `true`. */
  readonly enabled?: boolean
  /** Default mode for new uninitialized sessions. Default: `'build'`. */
  readonly defaultMode?: RegisseurMode
  /** Max session records retained per Course `state.json` (`5..200`). Default: `30`. */
  readonly maxSessions?: number
  /** Max automatic `agent/turn-stopping` repair steers per `(sessionId, turn)` (`0..2`). Default: `1`. */
  readonly maxRepairsPerTurn?: number
  /** Inject Turn-1 orientation Desk Card on session start. Default: `true`. */
  readonly deskRitual?: boolean
}

export interface ResolvedRegisseurConfig {
  readonly enabled: boolean
  readonly defaultMode: RegisseurMode
  readonly maxSessions: number
  readonly maxRepairsPerTurn: number
  readonly deskRitual: boolean
}

export interface StudioBrief {
  readonly goal: string
  readonly audience: string
  readonly constraints: readonly string[]
  readonly decisions: readonly string[]
  readonly pinnedRefs: readonly string[]
  readonly openQuestions: readonly string[]
}

export interface SessionRegisseurRecord {
  readonly sessionId: string
  readonly mode: RegisseurMode
  readonly lockedBy: RegisseurLock
  readonly briefRev: number
  readonly brief: StudioBrief
  readonly createdAt: string
  readonly updatedAt: string
}

export type RegisseurGuardErrorCode =
  | 'REGISSEUR_PROTECTED_DSH_PATH'
  | 'REGISSEUR_PLAN_MODE_DENIED'
  | 'REGISSEUR_REVIEW_MODE_DENIED'

export type RegisseurErrorCode =
  | RegisseurGuardErrorCode
  | 'REGISSEUR_INVALID_ARGS_JSON'
  | 'REGISSEUR_INVALID_TOOL_ARGS'
  | 'REGISSEUR_UNKNOWN_TAIL_TOOL'
  | 'REGISSEUR_MODE_DENIED'
  | 'REGISSEUR_MODE_LOCKED_BY_HUMAN'
  | 'REGISSEUR_INVALID_BRIEF_OP'
  | 'REGISSEUR_INVALID_MODE'
  | 'REGISSEUR_INVALID_SESSION_ID'
  | 'REGISSEUR_INVALID_JSON'
  | 'REGISSEUR_PAYLOAD_TOO_LARGE'
  | 'REGISSEUR_METHOD_NOT_ALLOWED'
  | 'REGISSEUR_INTERNAL_ERROR'

export type RegisseurOrgan = 'web-missions' | 'fundus' | 'plates' | 'galley'

export interface RegisseurLiveActivity {
  readonly organ: RegisseurOrgan
  readonly tool: string
  readonly label: string
  readonly targetId?: string
  readonly stepCount: number
  readonly updatedAt: string
}

export interface RegisseurMetrics {
  readonly findCalls: number
  readonly callDispatches: number
  readonly schemaRejections: number
  readonly guardDenials: number
  readonly repairSteers: number
  readonly avgFindMs: number
}

// ═══════════════════════════════════════════════════════════════════════════
// 2. Universal Long-Tail Tool Seam (`StudioTailToolProvider`)
// ═══════════════════════════════════════════════════════════════════════════

export type StudioToolCategory =
  | 'archive-intake'
  | 'archive-admin'
  | 'planning'
  | 'plates'
  | 'review'

export interface StudioTailToolPropertySchema {
  readonly type: 'string' | 'number' | 'integer' | 'boolean' | 'array'
  readonly description: string
  readonly enum?: readonly string[]
  readonly items?: {
    readonly type: 'string' | 'number' | 'integer' | 'boolean'
    readonly enum?: readonly string[]
  }
  readonly minimum?: number
  readonly maximum?: number
}

export interface StudioTailToolSchema {
  readonly type: 'object'
  readonly properties: Readonly<Record<string, StudioTailToolPropertySchema>>
  readonly required: readonly string[]
  readonly additionalProperties: false
}

export interface StudioTailToolExecContext {
  readonly cwd?: string
  readonly sessionId?: string
  readonly signal?: AbortSignal
}

export interface StudioTailToolDescriptor {
  readonly name: string
  readonly owner: string
  readonly category: StudioToolCategory
  readonly description: string
  readonly searchTerms: readonly string[]
  readonly parametersSchema: StudioTailToolSchema
  execute(
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>> | Record<string, unknown>
}

export interface StudioTailToolProvider {
  listTailTools(): readonly StudioTailToolDescriptor[]
  executeTailTool(
    name: string,
    args: Record<string, unknown>,
    exec?: StudioTailToolExecContext,
  ): Promise<Record<string, unknown>>
}

// ═══════════════════════════════════════════════════════════════════════════
// 3. Peer Organ Duck-Types (`galley`, `fundus`, `plates`, `almanac`)
// ═══════════════════════════════════════════════════════════════════════════

export interface SourceProvenanceLike {
  readonly sourceId: string
  readonly quoteSha256?: string
  readonly citation?: string
  readonly locator?: string
}

export type GalleyInlineLike =
  | { readonly t: 'text'; readonly v: string }
  | { readonly t: 'strong'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'emph'; readonly c: readonly GalleyInlineLike[] }
  | { readonly t: 'code'; readonly v: string }
  | { readonly t: 'cloze'; readonly hint?: string }
  | { readonly t: 'math'; readonly v: string }
  | { readonly t: 'newline' }

export interface GalleyBlockSlotLike {
  readonly mode: 'full' | 'media-right' | 'media-left' | 'media-below' | 'two-column' | 'card-grid'
  readonly asset?: {
    readonly id: string
    readonly path: string
    readonly alt: string
    readonly widthCm?: number
  }
  readonly columns?: 2 | 3 | 4
  readonly cardHeightCm?: number
}

export interface GalleyBlockLike {
  readonly id: string
  readonly type: 'header' | 'heading' | 'prose' | 'source_text' | 'task' | 'table' | 'callout' | 'answer'
  readonly hash: string
  readonly origin: 'human' | 'agent'
  readonly body?: readonly GalleyInlineLike[]
  readonly title?: string
  readonly slot?: GalleyBlockSlotLike
  readonly provenance?: SourceProvenanceLike
  readonly stale?: { readonly state: string; readonly origin: string; readonly sinceHash: string } | null
}

export interface GalleyAnnotationLike {
  readonly id: string
  readonly blockId: string
  readonly author: 'human' | 'agent'
  readonly body: readonly GalleyInlineLike[]
  readonly provenance?: SourceProvenanceLike
  readonly resolved: boolean
  readonly createdAtRev: number
}

export interface GalleyAssetMetaLike {
  readonly id: string
  readonly path: string
  readonly bytesSha256: string
  readonly mimeType: string
  readonly widthPx?: number
  readonly heightPx?: number
}

export interface GalleySheetLike {
  readonly id: string
  readonly title: string
  readonly geometry: {
    readonly paper: 'a4' | 'letter'
    readonly orientation?: 'portrait' | 'landscape'
    readonly targetPages?: number
  }
  readonly blocks: readonly GalleyBlockLike[]
}

export interface GalleyPacketLike {
  readonly id: string
  readonly template: string
  readonly title: string
  readonly locale?: 'en' | 'de'
  readonly reviewMode?: 'auto' | 'review'
  readonly rev: number
  readonly sheetOrder: readonly string[]
  readonly sheets: Readonly<Record<string, GalleySheetLike>>
  readonly assets: Readonly<Record<string, GalleyAssetMetaLike>>
  readonly nextAssetSeq?: number
}

export interface GalleyPreflightWarningLike {
  readonly code: string
  readonly severity: 'info' | 'warn' | 'error'
  readonly sheetId?: string
  readonly blockId?: string
  readonly message: string
}

export type GalleyPreflightCheckFn = (
  packet: GalleyPacketLike,
  cwd: string,
) => GalleyPreflightWarningLike[]

export interface GalleyStoreLike {
  list(): ReadonlyArray<{
    readonly id: string
    readonly title: string
    readonly rev: number
    readonly updatedAt: string
  }>
  load(packetId: string): GalleyPacketLike | null
  listAnnotations?(packetId: string, blockId?: string): readonly GalleyAnnotationLike[]
  listProposals?(packetId: string): ReadonlyArray<{ readonly id: string; readonly status: string }>
  setReviewMode?(packetId: string, mode: 'auto' | 'review', actor?: 'human' | 'agent'): GalleyPacketLike
}

export interface GalleyServiceLike {
  listTemplates(cwd?: string): ReadonlyArray<{
    readonly id: string
    readonly title: string
    readonly description?: string
    readonly locale?: 'en' | 'de'
    readonly source?: 'builtin' | 'plugin' | 'workspace'
  }>
  registerPreflight(id: string, check: GalleyPreflightCheckFn): () => void
  runPreflight?(
    packet: GalleyPacketLike,
    proofs?: Readonly<Record<string, { readonly overflowLinesOnLastPage?: number } | null>>,
    cwd?: string,
  ): GalleyPreflightWarningLike[]
  getStore(cwd?: string): GalleyStoreLike
  getSessionPacketId(cwd: string | undefined, sessionId: string): string | null
  setSessionPacketId(cwd: string | undefined, sessionId: string, packetId: string): void
}

export type FundusSourceKind =
  | 'markdown'
  | 'text'
  | 'json-pack'
  | 'web-mission'
  | 'media'
  | 'docx'
  | 'odt'
  | 'pdf'

export interface FundusQuoteVerification {
  readonly ok: boolean
  readonly code:
    | 'VERIFIED_EXACT'
    | 'VERIFIED_EXCERPT'
    | 'NON_FUNDUS_ID'
    | 'FUNDUS_UNKNOWN_SOURCE'
    | 'FUNDUS_QUOTE_DRIFT'
    | 'FUNDUS_HASH_MISMATCH'
  readonly sourceId: string
  readonly canonicalSha256: string
  readonly expectedSha256?: string
  readonly message?: string
}

export interface FundusAttachmentAdmissionInput {
  readonly cwd?: string
  readonly sessionId?: string
  readonly attachmentId: string
  readonly kind: 'file' | 'image'
  readonly filename: string
  readonly hostPath: string
  readonly mediaType?: string
  readonly bytes?: number
}

export interface FundusAttachmentAdmissionReceipt {
  readonly ok: boolean
  readonly code?: string
  readonly message?: string
  readonly attachmentId: string
  readonly filename: string
  readonly sourceId?: string
  readonly sourceKind?: FundusSourceKind
  readonly sha256?: string
  readonly passageCount?: number
  readonly deduplicated?: boolean
}

export interface IvoryAttachmentAdmittedEvent {
  readonly timestamp: string
  readonly cwd: string
  readonly sessionId?: string
  readonly actor: 'human'
  readonly attachmentId: string
  readonly filename: string
  readonly kind: 'file' | 'image'
  readonly ok: boolean
  readonly sourceId?: string
  readonly sourceKind?: FundusSourceKind
  readonly sha256?: string
  readonly passageCount?: number
  readonly deduplicated?: boolean
  readonly errorCode?: string
  readonly errorMessage?: string
}

export interface FundusServiceLike extends StudioTailToolProvider {
  getVaultDir(): string
  getStats(): {
    readonly sources: number
    readonly passages: number
    readonly media: number
    readonly blobs: number
  }
  verifyQuote(input: {
    readonly text: string
    readonly provenance: SourceProvenanceLike
  }): FundusQuoteVerification
  admitAttachment?(input: FundusAttachmentAdmissionInput): FundusAttachmentAdmissionReceipt
}

export interface PlateRecordLike {
  readonly id: string
  readonly kind: 'timeline' | 'chart' | 'flow' | 'exercise'
  readonly title: string
  readonly size: 'full' | 'side'
  readonly widthPx: number
  readonly heightPx: number
  readonly bytesSha256: string
  readonly createdAt: string
  readonly updatedAt: string
}

export interface PlatesServiceLike extends StudioTailToolProvider {
  readonly category?: 'plates'
  getStore(cwd?: string): {
    readonly cwd: string
    list(): readonly PlateRecordLike[]
    runHousekeeping(opts?: {
      nowMs?: number
      galley?: GalleyServiceLike
      protectId?: string
      dryRun?: boolean
    }): {
      readonly removedPlates: readonly string[]
      readonly removedOrphanFiles: number
      readonly prunedMountLinks: number
      readonly dryRun?: boolean
    }
  }
  checkPlatesLayout(packet: GalleyPacketLike, cwd: string): GalleyPreflightWarningLike[]
}

export type AlmanacServiceLike = StudioTailToolProvider

// ═══════════════════════════════════════════════════════════════════════════
// 4. `ctx.regisseur` Service & HTTP Route Payloads
// ═══════════════════════════════════════════════════════════════════════════

export type RegisseurHousekeeperFn = (
  cwd: string,
  opts?: { dryRun?: boolean },
) => Promise<Record<string, unknown>> | Record<string, unknown>

export interface RegisseurService {
  registerTailProvider(id: string, provider: StudioTailToolProvider): () => void
  registerHousekeeper(id: string, fn: RegisseurHousekeeperFn): () => void
  getSessionState(cwd: string | undefined, sessionId: string): SessionRegisseurRecord
  getLiveActivity(sessionId: string): RegisseurLiveActivity | null
  setSessionMode(
    cwd: string | undefined,
    sessionId: string,
    mode: RegisseurMode,
    lock?: RegisseurLock,
  ): SessionRegisseurRecord
  sweep(cwd: string, opts?: { dryRun?: boolean }): Promise<{ ok: true; results: Record<string, unknown> }>
  getMetrics(): RegisseurMetrics
}

export interface ApiErrorPayload {
  readonly ok: false
  readonly code: string
  readonly message: string
}

export interface HealthPayload {
  readonly ok: true
  readonly plugin: typeof PLUGIN
  readonly version: string
  readonly tailToolCount: number
  readonly providers: readonly string[]
  readonly observerErrors?: number
  readonly lastObserverError?: {
    readonly at: string
    readonly site: string
    readonly message: string
  } | null
}

export interface StatePayload {
  readonly ok: true
  readonly cwd: string | null
  readonly session: SessionRegisseurRecord
  readonly tailToolCount: number
  readonly liveActivity: RegisseurLiveActivity | null
}

export interface ModeUpdatePayload {
  readonly ok: true
  readonly session: SessionRegisseurRecord
}

export interface SweepPayload {
  readonly ok: true
  readonly results: Record<string, unknown>
}
