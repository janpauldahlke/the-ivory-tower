/**
 * dsh-morgue — shared constants & public type authority (`v0.1.0`).
 *
 * Strictly Compliance-Owned (ADR-001): zero LLM prompt injection, canonical
 * SHA-256 hash-chained `ledger.jsonl`, pure Redux `(state, action) => nextState`
 * replay, and EU AI Act / source-provenance audit certificates.
 */
export const PLUGIN = 'dsh-morgue'
export const VERSION = '0.1.0'
export const GENESIS_HASH = 'GENESIS'

export const API_ROUTES = Object.freeze({
  HEALTH: '/api/morgue/health',
  REPLAY: '/api/morgue/replay',
  CERTIFICATE: '/api/morgue/certificate',
  MODE: '/api/morgue/mode',
})

export const MORGUE_ACTION_TYPES = Object.freeze([
  'PACKET_OPENED',
  'PACKET_UPDATED',
  'BLOCK_COMMITTED',
  'PROPOSAL_STAGED',
  'PROPOSAL_ACCEPTED',
  'PROPOSAL_REJECTED',
  'ANNOTATION_ADDED',
  'ANNOTATION_EDITED',
  'ANNOTATION_REMOVED',
  'ANNOTATION_APPROVED',
  'ANNOTATION_REOPENED',
  'QUOTE_VERIFIED',
  'QUOTE_DRIFT_FLAGGED',
  'MISSION_VERIFIED',
  'GUARD_BLOCKED',
  'COLOPHON_UPDATED',
  'SHEET_UPDATED',
  'HISTORY_STEPPED',
  'ASSET_STAGED',
  'DOCUMENT_EXPORTED',
  'ATTACHMENT_ADMITTED',
] as const)

export type MorgueActionType = (typeof MORGUE_ACTION_TYPES)[number]

export type MorgueActor = 'human' | 'agent' | 'system'

export type MorgueScalar = string | number | boolean | null

export interface MorgueCausalRef {
  readonly course: string
  readonly sessionId?: string
  readonly turn?: number
  readonly packetId?: string
  readonly rev?: number
  readonly sheetId?: string
  readonly blockId?: string
  readonly proposalId?: string
  readonly annotationId?: string
  readonly sourceId?: string
  readonly missionId?: string
}

export interface MorgueAction {
  readonly seq: number
  readonly ts: string
  readonly type: MorgueActionType
  readonly actor: MorgueActor
  readonly ref: MorgueCausalRef
  readonly payload: Readonly<Record<string, MorgueScalar>>
}

export interface MorgueActionDraft {
  readonly ts?: string
  readonly type: MorgueActionType
  readonly actor: MorgueActor
  readonly ref?: Partial<MorgueCausalRef>
  readonly payload?: Readonly<Record<string, unknown>>
}

export interface MorgueEnvelope {
  readonly action: MorgueAction
  readonly prevSha256: string
  readonly entrySha256: string
}

export type LedgerChainVerification =
  | {
      readonly ok: true
      readonly entryCount: number
      readonly headSha256: string
    }
  | {
      readonly ok: false
      readonly entryCount: number
      readonly brokenAtSeq: number
      readonly reason: string
    }

export type ColophonPolicy = 'eu-ai-reviewed' | 'eu-ai-draft' | 'off' | 'custom'

export interface ExportAuditRecord {
  readonly seq: number
  readonly ts: string
  readonly format: string
  readonly path: string
  readonly fileSha256: string
  readonly revAtExport: number
  readonly colophonAtExport: ColophonPolicy
  readonly cleanReviewGate: boolean
}

export interface AdmittedAttachmentRecord {
  readonly seq: number
  readonly ts: string
  readonly attachmentId: string
  readonly filename: string
  readonly kind: 'file' | 'image'
  readonly ok: boolean
  readonly sourceId: string | null
  readonly sha256: string | null
}

export interface PacketComplianceProjection {
  readonly packetId: string | null
  readonly title: string
  readonly latestRev: number
  readonly colophonPolicy: ColophonPolicy
  readonly replayedThroughSeq: number
  readonly actionCount: number
  readonly authorship: {
    /** Blocks whose last direct edit was by a human (not merely accepted AI proposals). */
    readonly humanBlocks: readonly string[]
    /** Alias of humanBlocks — last-edited-by-human. */
    readonly humanEditedBlocks: readonly string[]
    /** AI-written blocks later accepted via human proposal gate (honest, not disguised as human prose). */
    readonly humanAcceptedProposalBlocks: readonly string[]
    readonly agentBlocks: readonly string[]
    readonly humanAuthoredRatio: number
  }
  readonly proposalGate: {
    readonly staged: number
    readonly acceptedByHuman: number
    readonly rejectedByHuman: number
    readonly pending: number
  }
  readonly editorialReview: {
    readonly added: number
    readonly approvedByHuman: number
    readonly open: number
  }
  readonly sourceProvenance: {
    /** Exact/excerpt SHA-256 matches (`VERIFIED_EXACT` / `VERIFIED_EXCERPT`). */
    readonly verifiedQuotes: number
    /** Adapted/paraphrase matches (`VERIFIED_ADAPTED`). */
    readonly adaptedQuotes?: number
    readonly driftFlags: number
    readonly verifiedMissions: readonly string[]
    readonly admittedAttachments: readonly AdmittedAttachmentRecord[]
  }
  readonly safetyShield: {
    readonly guardDenials: number
    readonly codes: readonly string[]
  }
  readonly exports: readonly ExportAuditRecord[]
}

export interface ReplayOptions {
  readonly packetId?: string
  readonly upToSeq?: number
  readonly upToRev?: number
}

export interface MorgueAuditCertificate {
  readonly schemaVersion: 'morgue-certificate/v1'
  readonly generatedAt: string
  readonly course: string
  readonly ledgerPath: string
  readonly chain: LedgerChainVerification
  readonly projection: PacketComplianceProjection
  readonly markdown: string
}

export interface HealthProbe {
  readonly ok: true
  readonly plugin: typeof PLUGIN
  readonly version: string
  /** Count of torn final JSONL lines recovered since process start (P2-4). */
  readonly recoveredTornCount: number
}

// ── Studio Cross-Organ Seam Contracts ───────────────────────────────────────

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

export interface MorgueServiceLike extends StudioTailToolProvider {
  isEnabled?(): boolean
  setEnabled?(enabled: boolean): boolean
  record(cwd: string, draft: MorgueActionDraft): MorgueEnvelope | null
  verifyChain(cwd: string): LedgerChainVerification
  replay(cwd: string, opts?: ReplayOptions): PacketComplianceProjection
  issueCertificate(
    cwd: string,
    opts?: ReplayOptions & { readonly locale?: 'de' | 'en'; readonly now?: string },
  ): MorgueAuditCertificate
}
