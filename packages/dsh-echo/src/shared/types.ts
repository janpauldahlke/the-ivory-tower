/**
 * `dsh-echo` — Canonical M1 Shared Types, Petri-Net Constants & Service Seams (`v0.1.0`).
 *
 * Four-Owner Boundary (`ADR-001`):
 * - `dsh-fundus`: User-owned reference library & media vault
 * - `dsh-morgue`: Compliance-owned immutable audit ledger (`0` prompt tokens)
 * - `dsh-regisseur`: Single-session posture & StudioBrief conductor
 * - `dsh-echo`: Opt-in affirmative cross-session craft & preference intuition (`COLD -> WARM -> HOT`)
 */

export const PLUGIN = 'dsh-echo' as const
export const VERSION = '0.1.0' as const

export const API_ROUTES = Object.freeze({
  health: '/api/echo/health',
  state: '/api/echo/state',
  mode: '/api/echo/mode',
  forget: '/api/echo/forget',
})

export type EchoOperatingMode = 'off' | 'course-only' | 'full'

/**
 * Rule #1 Affirmative Valency Acts (strict 3-act anti-bloat M1 set).
 * Zero negative/scar verbs permitted; every trace is human-earned.
 */
export type EchoValencyAct =
  | 'explicit_preference' // User explicitly pinned a course/studio habit (`echo_remember`)
  | 'approved_principle'  // Human-resolved/approved (`✓`) constructive review annotation
  | 'settled_canon'       // Exported packet/brief canon (`course-only`, max 1 per packet)

export interface HealthProbe {
  readonly ok: true
  readonly plugin: typeof PLUGIN
  readonly version: string
  readonly mode: EchoOperatingMode
  readonly vaultDir: string
}

export interface EchoLocus {
  readonly course: string
  readonly sessionId: string
  readonly packetId?: string
  readonly blockType?: string
  readonly slotMode?: string
}

export interface EchoTrace {
  readonly id: string                  // Deterministic `echo-<12hex>`
  readonly createdAt: string           // ISO-8601 UTC
  readonly createdAtMs: number
  readonly act: EchoValencyAct
  readonly actor: 'human' | 'joint'
  readonly locus: EchoLocus
  readonly anchors: readonly string[]  // Normalized high-IDF non-chrome lexemes
  readonly verbatim: string            // Immutable affirmative text (<= 360 chars, 0 PII)
  readonly initialStrength: 0 | 1
}

export interface EchoFoldedTrace extends EchoTrace {
  readonly strength: number
  readonly forgotten: boolean
}

export interface EchoPinEvaluation {
  readonly pin1Anchors: boolean
  readonly pin2Scope: boolean
  readonly pin3Vitality: boolean
  readonly pin4StickyOrFree: boolean
  readonly matchedAnchors: readonly string[]
  readonly exactIdHit: boolean
  readonly normalizedBm25: number      // Tie-breaker r(d, q) in [0, 1]
}

export type EchoReceiptTransition = 'ADMIT' | 'EVICT' | 'STRENGTHEN' | 'FORGET'

export interface EchoReceipt {
  readonly seq: number
  readonly ts: string
  readonly sessionId: string
  readonly course: string
  readonly turn: number
  readonly transition: EchoReceiptTransition
  readonly traceId: string
  readonly pins?: EchoPinEvaluation
  readonly strengthAfter?: number
  readonly reason: string
}

export interface EchoHotSeat {
  readonly traceId: string
  readonly course: string
  readonly act: EchoValencyAct
  readonly strength: number
  readonly admittedAtTurn: number
  readonly missStreak: number
}

export interface EchoConfig {
  readonly mode?: EchoOperatingMode
  readonly vaultDir?: string
  readonly warmVeteranSeats?: number
  readonly warmRecentSeats?: number
  readonly maxPerPacket?: number
  readonly maxHotSeats?: number
  readonly maxHotTokens?: number
  readonly minSameCourseAnchors?: number
  readonly minBridgeAnchors?: number
  readonly probationDays?: number
  readonly stickyMissTurns?: number
}

export interface ResolvedEchoConfig {
  readonly mode: EchoOperatingMode
  readonly vaultDir: string
  readonly warmVeteranSeats: number
  readonly warmRecentSeats: number
  readonly maxPerPacket: number
  readonly maxHotSeats: number
  readonly maxHotTokens: number
  readonly minSameCourseAnchors: number
  readonly minBridgeAnchors: number
  readonly probationDays: number
  readonly stickyMissTurns: number
  readonly bm25K1: number
  readonly bm25B: number
}

export const DEFAULT_ECHO_PARAMS = Object.freeze({
  mode: 'course-only' as EchoOperatingMode,
  warmVeteranSeats: 32,
  warmRecentSeats: 32,
  maxPerPacket: 2,
  maxHotSeats: 4,
  maxHotTokens: 400,
  minSameCourseAnchors: 2,
  minBridgeAnchors: 3,
  probationDays: 30,
  stickyMissTurns: 3,
  bm25K1: 1.2,
  bm25B: 0.75,
})

export interface EchoRememberInput {
  readonly rule: string
  readonly course: string
  readonly sessionId: string
  readonly act?: EchoValencyAct
  readonly actor?: 'human' | 'joint'
  readonly packetId?: string
  readonly scope?: 'course' | 'global'
  readonly nowMs?: number
}

export interface EchoRememberResult {
  readonly ok: boolean
  readonly code:
    | 'RECORDED'
    | 'DUPLICATE_STRENGTHENED'
    | 'DISABLED'
    | 'REJECTED_EMPTY'
    | 'REJECTED_PII'
    | 'REJECTED_NEGATIVE_SCAR'
  readonly trace?: EchoTrace
  readonly strength?: number
  readonly reason?: string
}

export interface EchoStepResult {
  readonly mode: EchoOperatingMode
  readonly course: string
  readonly hotSeats: readonly EchoHotSeat[]
  readonly hotTraces: readonly EchoFoldedTrace[]
  readonly receipts: readonly EchoReceipt[]
  readonly tipText: string
  readonly tipChanged: boolean
  readonly estimatedTokens: number
}

export interface StudioTailToolSchema {
  readonly type: 'object'
  readonly additionalProperties: false
  readonly properties: Readonly<Record<string, Readonly<Record<string, unknown>>>>
  readonly required?: readonly string[]
}

export interface StudioTailToolExecContext {
  readonly cwd?: string
  readonly sessionId?: string
  readonly turn?: number
}

export interface StudioTailToolDescriptor {
  readonly name: string
  readonly category: 'plates' | 'archive-intake' | 'archive-admin' | 'planning' | 'review'
  readonly description: string
  readonly keywords: readonly string[]
  readonly schema: StudioTailToolSchema
  readonly execute: (
    args: Record<string, unknown>,
    execCtx: StudioTailToolExecContext,
  ) => Promise<unknown> | unknown
}

export interface StudioTailToolProvider {
  getStudioTailTools(): readonly StudioTailToolDescriptor[]
}

export interface EchoServiceLike extends StudioTailToolProvider {
  getMode(): EchoOperatingMode
  setMode(mode: EchoOperatingMode): EchoOperatingMode
  getVaultDir(): string
  remember(input: EchoRememberInput): EchoRememberResult
  list(options?: { readonly course?: string; readonly includeForgotten?: boolean }): readonly EchoFoldedTrace[]
  forget(traceId: string, ctx?: { readonly sessionId?: string; readonly course?: string; readonly turn?: number }): {
    readonly ok: boolean
    readonly traceId: string
    readonly reason?: string
  }
  evaluateTurn(input: {
    readonly sessionId: string
    readonly course: string
    readonly queryText: string
    readonly turn: number
    readonly nowMs?: number
  }): EchoStepResult
  getSessionHotSeats(sessionId: string): readonly EchoHotSeat[]
  recordStethoscope(event: Record<string, unknown>): void
  rebuildIndex(): { readonly traces: number; readonly receipts: number }
  close(): void
}
