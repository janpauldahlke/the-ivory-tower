/**
 * `dsh-regisseur` Lifecycle Hooks:
 * 1. `ctx.tools.guard` — synchronous `.dsh/*` path shield + 3-posture tool gate (`0 ms`).
 * 2. `agent/pre-step` — KV-cache-safe Turn-1 Desk Card + `0`-message steady state + resume scan.
 * 3. `tools/result` + `agent/turn-stopping` — `touchedInTurn` preflight exit gate (`maxRepairsPerTurn = 1`).
 */
import { randomUUID } from 'node:crypto'
import type { Context, GuardExecLike, ToolsServiceLike } from '@deepseek-ai/cordis'
import {
  REGISSEUR_PLAN_MODE_DENIED,
  REGISSEUR_PROTECTED_DSH_PATH,
  REGISSEUR_REVIEW_MODE_DENIED,
  buildStructuredGuardDenial,
  checkFilesystemGuard,
  checkModeGuard,
  flattenGalleyInlines,
  formatRepairSteerPrompt,
  formatStudioCompass,
  type Bm25ToolCatalog,
  type FundusServiceLike,
  type GalleyPacketLike,
  type GalleyPreflightWarningLike,
  type GalleyServiceLike,
  type PlatesServiceLike,
  type RegisseurLiveActivity,
  type RegisseurMode,
  type RegisseurOrgan,
  type RegisseurStore,
  type RepairIssue,
  type ResolvedRegisseurConfig,
} from '../core/index.ts'

export interface AgentSessionLike {
  readonly id?: string
  readonly header?: {
    readonly id?: string
    readonly cwd?: string
  }
  readonly surface?: {
    readonly nodes?: Iterable<unknown>
  }
  readonly eventAt?: (seq: number) => {
    readonly type?: string
    readonly data?: Record<string, unknown>
  } | undefined
}

export interface AgentLike {
  readonly sessionId?: string
  readonly session?: AgentSessionLike
  readonly steer?: (msg: unknown) => void
}

export function deepFreeze<T>(obj: T): Readonly<T> {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj)
    for (const value of Object.values(obj as Record<string, unknown>)) {
      if (value && typeof value === 'object' && !Object.isFrozen(value)) {
        deepFreeze(value)
      }
    }
  }
  return obj
}

export function buildRegisseurUserMessage(
  text: string,
  meta: {
    readonly form: 'compass' | 'repair-steer'
    readonly mode: RegisseurMode
    readonly briefRev: number
    readonly turn?: number
  },
) {
  return deepFreeze({
    id: randomUUID(),
    role: 'user' as const,
    timestamp: Date.now(),
    content: [{ type: 'text' as const, text }],
    source: {
      kind: 'dsh-regisseur' as const,
      version: 1 as const,
      ...meta,
    },
  })
}

export function extractAgentSessionContext(agent: AgentLike | undefined): {
  readonly sessionId: string | undefined
  readonly cwd: string | undefined
  readonly session: AgentSessionLike | undefined
} {
  const session = agent?.session
  const rawSid = agent?.sessionId ?? session?.id ?? session?.header?.id
  const sessionId = typeof rawSid === 'string' && rawSid.trim() ? rawSid.trim() : undefined
  const rawCwd = session?.header?.cwd
  const cwd = typeof rawCwd === 'string' && rawCwd.trim() ? rawCwd.trim() : undefined
  return { sessionId, cwd, session }
}

interface CompassSessionTracker {
  ritualDone: boolean
  lastMode: RegisseurMode
  lastBriefRev: number
}

interface RegisseurSourceMeta {
  readonly kind?: unknown
  readonly form?: unknown
  readonly mode?: unknown
  readonly briefRev?: unknown
}

function extractSourceFromNode(
  session: AgentSessionLike,
  node: unknown,
): RegisseurSourceMeta | undefined {
  if (typeof node === 'number' && typeof session.eventAt === 'function') {
    const ev = session.eventAt(node)
    if (ev?.type !== 'user/message') return undefined
    return (ev.data as { source?: RegisseurSourceMeta } | undefined)?.source
  }
  if (node && typeof node === 'object') {
    const obj = node as {
      source?: RegisseurSourceMeta
      data?: { source?: RegisseurSourceMeta }
      message?: { source?: RegisseurSourceMeta }
    }
    return obj.source ?? obj.data?.source ?? obj.message?.source
  }
  return undefined
}

export function scanResumedRegisseurState(
  session: AgentSessionLike | undefined,
): CompassSessionTracker | null {
  const nodes = session?.surface?.nodes
  if (!session || !nodes) return null

  const list = [...nodes]
  for (let i = list.length - 1; i >= 0; i--) {
    const src = extractSourceFromNode(session, list[i])
    if (src?.kind !== 'dsh-regisseur') continue
    if (src.form && src.form !== 'compass') continue
    const mode: RegisseurMode =
      src.mode === 'plan' || src.mode === 'build' || src.mode === 'review' ? src.mode : 'build'
    const briefRev =
      typeof src.briefRev === 'number' && Number.isInteger(src.briefRev) && src.briefRev >= 0
        ? src.briefRev
        : 0
    return {
      ritualDone: true,
      lastMode: mode,
      lastBriefRev: briefRev,
    }
  }
  return null
}

interface CachedPacketReceipt {
  rev: number
  proofs: Record<string, { readonly overflowLinesOnLastPage?: number } | null>
  preflightWarnings: readonly GalleyPreflightWarningLike[]
}

function registerGlobalEvent(
  ctx: Context,
  event: string,
  listener: (...args: any[]) => unknown,
): () => void {
  if (typeof ctx.on !== 'function') return () => {}
  try {
    return ctx.on(event, listener, { global: true })
  } catch {
    return ctx.on(event, listener)
  }
}

function asObj(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined
}

function cleanStr(v: unknown, maxLen = 48): string | undefined {
  if (typeof v !== 'string') return undefined
  const s = v.trim()
  if (!s) return undefined
  return s.length <= maxLen ? s : `${s.slice(0, maxLen - 1)}…`
}

export function resolveOrganActivity(
  rawToolName: string,
  rawArgs: unknown,
  rawResult?: unknown,
): { organ: RegisseurOrgan; tool: string; label: string; targetId?: string } | null {
  let tool = rawToolName.trim()
  let args = asObj(rawArgs)
  const res = asObj(rawResult)

  if (tool === 'studio_call_tool') {
    const innerName = typeof args?.name === 'string' ? args.name.trim() : ''
    if (!innerName) return null
    let innerArgs = asObj(args?.args)
    if (!innerArgs && typeof args?.argsJson === 'string') {
      try {
        innerArgs = asObj(JSON.parse(args.argsJson))
      } catch {
        innerArgs = undefined
      }
    }
    tool = innerName
    args = innerArgs
  }

  if (tool.startsWith('mission_') || tool === 'discovery_search') {
    const targetId =
      cleanStr(res?.mission_id, 40) ??
      cleanStr(res?.missionId, 40) ??
      cleanStr(args?.mission_id, 40) ??
      cleanStr(args?.missionId, 40)
    const label = cleanStr(args?.note) ?? cleanStr(args?.query) ?? 'Web Mission'
    return { organ: 'web-missions', tool, label, ...(targetId ? { targetId } : {}) }
  }

  if (tool.startsWith('fundus_')) {
    const targetId =
      cleanStr(res?.sourceId, 40) ??
      cleanStr(res?.id, 40) ??
      cleanStr(args?.sourceId, 40) ??
      cleanStr(args?.id, 40)
    const label = cleanStr(args?.title) ?? cleanStr(args?.query) ?? 'Fundus Archive'
    return { organ: 'fundus', tool, label, ...(targetId ? { targetId } : {}) }
  }

  if (tool.startsWith('plates_')) {
    const targetId = cleanStr(res?.plateId, 40) ?? cleanStr(args?.plateId, 40)
    const label = cleanStr(res?.title) ?? cleanStr(args?.title) ?? tool
    return { organ: 'plates', tool, label, ...(targetId ? { targetId } : {}) }
  }

  if (tool.startsWith('galley_')) {
    const targetId =
      cleanStr(res?.packetId, 40) ?? cleanStr(args?.packetId, 40) ?? cleanStr(args?.id, 40)
    const label =
      cleanStr(res?.title) ??
      cleanStr(args?.title) ??
      cleanStr(res?.sheetId) ??
      cleanStr(args?.sheetId) ??
      tool
    return { organ: 'galley', tool, label, ...(targetId ? { targetId } : {}) }
  }

  return null
}

export class LiveActivityTracker {
  private readonly bySession = new Map<
    string,
    { activity: RegisseurLiveActivity; inFlightTool: string | null }
  >()
  private readonly maxSessions: number

  constructor(maxSessions = 60) {
    this.maxSessions = maxSessions
  }

  recordStart(sessionId: string, toolName: string, rawArgs: unknown): RegisseurLiveActivity | null {
    const sid = sessionId.trim()
    if (!sid) return null
    const mapped = resolveOrganActivity(toolName, rawArgs)
    if (!mapped) return null

    const prev = this.bySession.get(sid)
    const stepCount =
      prev?.inFlightTool === mapped.tool
        ? prev.activity.stepCount
        : (prev?.activity.stepCount ?? 0) + 1
    const targetId = mapped.targetId ?? (prev?.activity.organ === mapped.organ ? prev.activity.targetId : undefined)
    const activity: RegisseurLiveActivity = {
      organ: mapped.organ,
      tool: mapped.tool,
      label: mapped.label,
      ...(targetId ? { targetId } : {}),
      stepCount,
      updatedAt: new Date().toISOString(),
    }
    this.setEntry(sid, { activity, inFlightTool: mapped.tool })
    return activity
  }

  recordResult(
    sessionId: string,
    toolName: string,
    rawArgs: unknown,
    rawResult: unknown,
  ): RegisseurLiveActivity | null {
    const sid = sessionId.trim()
    if (!sid) return null
    const mapped = resolveOrganActivity(toolName, rawArgs, rawResult)
    if (!mapped) return null

    const prev = this.bySession.get(sid)
    const stepCount =
      prev?.inFlightTool === mapped.tool
        ? prev.activity.stepCount
        : (prev?.activity.stepCount ?? 0) + 1
    const targetId = mapped.targetId ?? (prev?.activity.organ === mapped.organ ? prev.activity.targetId : undefined)
    const activity: RegisseurLiveActivity = {
      organ: mapped.organ,
      tool: mapped.tool,
      label: mapped.label,
      ...(targetId ? { targetId } : {}),
      stepCount,
      updatedAt: new Date().toISOString(),
    }
    this.setEntry(sid, { activity, inFlightTool: null })
    return activity
  }

  clear(sessionId: string): void {
    this.bySession.delete(sessionId.trim())
  }

  get(sessionId: string): RegisseurLiveActivity | null {
    return this.bySession.get(sessionId.trim())?.activity ?? null
  }

  private setEntry(
    sid: string,
    entry: { activity: RegisseurLiveActivity; inFlightTool: string | null },
  ): void {
    this.bySession.delete(sid)
    if (this.bySession.size >= this.maxSessions) {
      const oldest = this.bySession.keys().next().value
      if (oldest !== undefined) this.bySession.delete(oldest)
    }
    this.bySession.set(sid, entry)
  }
}

export interface RegisseurHooksDeps {
  readonly config: ResolvedRegisseurConfig
  readonly catalog: Bm25ToolCatalog
  readonly activityTracker: LiveActivityTracker
  readonly getStore: (cwd?: string) => RegisseurStore
  readonly getGalley: () => GalleyServiceLike | undefined
  readonly getFundus: () => FundusServiceLike | undefined
  readonly getPlates: () => PlatesServiceLike | undefined
  readonly onGuardDenial: () => void
  readonly onRepairSteer: () => void
}

export function installToolsGuard(
  innerCtx: Context,
  tools: ToolsServiceLike,
  deps: RegisseurHooksDeps,
): void {
  if (typeof tools.guard !== 'function') return
  const dispose = tools.guard((exec: GuardExecLike) => {
    const { sessionId, cwd } = extractAgentSessionContext(exec.agent)

    // 1. Unconditional `.dsh/{galley,plates,regisseur}` internal store shield across ALL modes
    const fsDenial = checkFilesystemGuard(exec.name, exec.arguments, cwd)
    if (fsDenial) {
      deps.onGuardDenial()
      return buildStructuredGuardDenial(REGISSEUR_PROTECTED_DSH_PATH, fsDenial)
    }

    // 2. Session posture permission matrix (`lockedBy`-aware structured denial)
    if (sessionId) {
      const record = deps.getStore(cwd).getSession(sessionId)
      const modeDenial = checkModeGuard(record.mode, exec.name, {
        lockedBy: record.lockedBy,
        briefRev: record.briefRev,
      })
      if (modeDenial) {
        deps.onGuardDenial()
        const code =
          record.mode === 'plan' ? REGISSEUR_PLAN_MODE_DENIED : REGISSEUR_REVIEW_MODE_DENIED
        return buildStructuredGuardDenial(code, modeDenial)
      }
    }

    return undefined
  })
  innerCtx.effect(() => dispose, 'regisseur: tools.guard')
}

function collectPacketRepairIssues(
  packet: GalleyPacketLike,
  cwd: string | undefined,
  cached: CachedPacketReceipt | undefined,
  deps: RegisseurHooksDeps,
): RepairIssue[] {
  const issues: RepairIssue[] = []
  const seenKeys = new Set<string>()
  const pushIssue = (issue: RepairIssue): void => {
    const key = `${issue.code}:${issue.sheetId ?? ''}:${issue.blockId ?? ''}`
    if (seenKeys.has(key)) return
    seenKeys.add(key)
    issues.push(issue)
  }

  const matchingReceipt = cached && cached.rev === packet.rev ? cached : undefined

  // 1. Sheet page overflow from cached proofs matching packet.rev (0 Typst compiles)
  if (matchingReceipt?.proofs) {
    for (const sid of packet.sheetOrder) {
      const pr = matchingReceipt.proofs[sid]
      const overflow = pr?.overflowLinesOnLastPage ?? 0
      if (overflow > 0) {
        const target = packet.sheets[sid]?.geometry?.targetPages
        pushIssue({
          kind: 'overflow',
          code: 'GALLEY_PAGE_OVERFLOW',
          sheetId: sid,
          message: `Sheet "${packet.sheets[sid]?.title ?? sid}" overflows${target !== undefined ? ` targetPages=${target}` : ''} by ${overflow} line${overflow === 1 ? '' : 's'}.`,
        })
      }
    }
  }

  // 2. Unresolved stale `dependsOn` blocks on packet
  for (const sid of packet.sheetOrder) {
    const sheet = packet.sheets[sid]
    if (!sheet) continue
    for (const block of sheet.blocks) {
      if (block.stale) {
        pushIssue({
          kind: 'stale',
          code: 'GALLEY_STALE_BLOCK',
          sheetId: sid,
          blockId: block.id,
          message: `Block ${block.id} is stale relative to upstream dependency "${block.stale.origin}".`,
        })
      }
    }
  }

  // 3. Error-severity preflight warnings (`galley.runPreflight` when exposed, plus cached + live peers)
  const galley = deps.getGalley()
  const resolvedCwd = cwd ?? process.cwd()

  if (galley && typeof galley.runPreflight === 'function') {
    try {
      const liveWarnings = galley.runPreflight(packet, matchingReceipt?.proofs, resolvedCwd)
      for (const w of liveWarnings ?? []) {
        if (w.severity === 'error') {
          pushIssue({
            kind: 'preflight-error',
            code: w.code,
            sheetId: w.sheetId,
            blockId: w.blockId,
            message: w.message,
          })
        }
      }
    } catch {
      /* isolate unexpected peer preflight throw */
    }
  } else {
    // Fallback when peer `galley` mock/version does not expose `runPreflight`:
    const plates = deps.getPlates()
    if (plates && typeof plates.checkPlatesLayout === 'function') {
      try {
        for (const w of plates.checkPlatesLayout(packet, resolvedCwd) ?? []) {
          if (w.severity === 'error') {
            pushIssue({
              kind: 'preflight-error',
              code: w.code,
              sheetId: w.sheetId,
              blockId: w.blockId,
              message: w.message,
            })
          }
        }
      } catch {
        /* ignore */
      }
    }

    const fundus = deps.getFundus()
    if (fundus && typeof fundus.verifyQuote === 'function') {
      const blockSheet = new Map<string, string>()
      for (const sid of packet.sheetOrder) {
        const sheet = packet.sheets[sid]
        if (!sheet) continue
        for (const block of sheet.blocks) {
          blockSheet.set(block.id, sid)
          if (!block.provenance) continue
          try {
            const text = flattenGalleyInlines(block.body)
            const res = fundus.verifyQuote({ text, provenance: block.provenance })
            if (!res.ok) {
              pushIssue({
                kind: 'preflight-error',
                code: res.code,
                sheetId: sid,
                blockId: block.id,
                message: `Block ${block.id} provenance ${block.provenance.sourceId}: ${res.message ?? res.code}`,
              })
            }
          } catch {
            /* ignore */
          }
        }
      }

      try {
        const annotations = galley?.getStore?.(resolvedCwd)?.listAnnotations?.(packet.id)
        for (const ann of annotations ?? []) {
          if (ann.resolved || !ann.provenance) continue
          const text = flattenGalleyInlines(ann.body)
          const res = fundus.verifyQuote({ text, provenance: ann.provenance })
          if (!res.ok) {
            pushIssue({
              kind: 'preflight-error',
              code: res.code,
              sheetId: blockSheet.get(ann.blockId),
              blockId: ann.blockId,
              message: `Annotation ${ann.id} (block ${ann.blockId}) provenance ${ann.provenance.sourceId}: ${res.message ?? res.code}`,
            })
          }
        }
      } catch {
        /* ignore */
      }
    }
  }

  if (matchingReceipt?.preflightWarnings) {
    for (const w of matchingReceipt.preflightWarnings) {
      if (w.severity === 'error') {
        pushIssue({
          kind: 'preflight-error',
          code: w.code,
          sheetId: w.sheetId,
          blockId: w.blockId,
          message: w.message,
        })
      }
    }
  }

  return issues
}

export function installAgentLifecycleHooks(ctx: Context, deps: RegisseurHooksDeps): () => void {
  if (typeof ctx.on !== 'function') return () => {}

  const compassBySessionObj = new WeakMap<object, CompassSessionTracker>()
  const compassBySessionId = new Map<string, CompassSessionTracker>()

  const latestReceiptByPacket = new Map<string, CachedPacketReceipt>()
  const dirtyPacketBySession = new Map<string, string>()
  const pendingRepairPacketByTurn = new Map<string, string>()
  const repairsByTurn = new Map<string, number>()

  // 1. KV-Cache-Safe `agent/pre-step` Compass
  const disposePreStep = registerGlobalEvent(
    ctx,
    'agent/pre-step',
    async (
      payload: {
        agent?: AgentLike
        messages?: unknown[]
        turn: number
        step: number
      },
      next: () => Promise<{ kind: string; messages?: unknown[] }>,
    ) => {
      const decision = await next()
      if (decision.kind !== 'enter') return decision

      const { sessionId, cwd, session } = extractAgentSessionContext(payload?.agent)
      if (!sessionId) return decision

      let tracker =
        (session && typeof session === 'object' ? compassBySessionObj.get(session) : undefined) ??
        compassBySessionId.get(sessionId)

      if (!tracker) {
        const resumed = scanResumedRegisseurState(session)
        if (resumed) {
          tracker = resumed
        } else {
          tracker = {
            ritualDone: !deps.config.deskRitual,
            lastMode: deps.config.defaultMode,
            lastBriefRev: 0,
          }
        }
        if (session && typeof session === 'object') {
          compassBySessionObj.set(session, tracker)
        }
        compassBySessionId.set(sessionId, tracker)
        if (compassBySessionId.size > deps.config.maxSessions * 2) {
          const oldest = compassBySessionId.keys().next().value
          if (oldest !== undefined) compassBySessionId.delete(oldest)
        }
      }

      const record = deps.getStore(cwd).getSession(sessionId)
      const isInitialRitual = !tracker.ritualDone
      const stateChanged =
        record.mode !== tracker.lastMode || record.briefRev !== tracker.lastBriefRev

      // KV-Cache Law: splice 0 messages when ritual is done and (mode, briefRev) is unchanged!
      if (!isInitialRitual && !stateChanged) {
        return decision
      }

      let fundusSources = 0
      try {
        fundusSources = deps.getFundus()?.getStats?.()?.sources ?? 0
      } catch {
        fundusSources = 0
      }

      let platesCount = 0
      try {
        platesCount = cwd ? (deps.getPlates()?.getStore?.(cwd)?.list?.()?.length ?? 0) : 0
      } catch {
        platesCount = 0
      }

      const text = formatStudioCompass({
        record,
        cwd,
        fundusSources,
        platesCount,
        tailToolCount: deps.catalog.countTools(),
        isInitialRitual,
      })

      const msg = buildRegisseurUserMessage(text, {
        form: 'compass',
        mode: record.mode,
        briefRev: record.briefRev,
        turn: payload?.turn,
      })

      tracker.ritualDone = true
      tracker.lastMode = record.mode
      tracker.lastBriefRev = record.briefRev

      return {
        ...decision,
        messages: [...(decision.messages ?? []), msg],
      }
    },
  )

  // 2a. `tools/execute` Live Organ Activity Tracker (around-dispatch waterfall: MUST delegate via `next()`)
  const disposeToolsExecute = registerGlobalEvent(
    ctx,
    'tools/execute',
    (exec: GuardExecLike, next?: () => Promise<unknown>) => {
      try {
        if (exec) {
          const { sessionId } = extractAgentSessionContext(exec.agent)
          if (sessionId) {
            deps.activityTracker.recordStart(sessionId, exec.name, exec.arguments)
          }
        }
      } catch {
        /* observer must never disrupt tool execution */
      }
      return typeof next === 'function' ? next() : undefined
    },
  )

  // 2b. `tools/result` Live Activity Enrichment + Galley Mutation & Receipt Observer
  const disposeToolsResult = registerGlobalEvent(
    ctx,
    'tools/result',
    (
      exec: GuardExecLike,
      result: { readonly isError?: boolean; readonly value?: unknown },
    ) => {
      if (!exec) return
      const { sessionId, cwd } = extractAgentSessionContext(exec.agent)
      if (sessionId && !result?.isError) {
        deps.activityTracker.recordResult(sessionId, exec.name, exec.arguments, result?.value)
      }
      if (result?.isError) return
      const name = exec.name
      if (
        name !== 'galley_open' &&
        name !== 'galley_edit_block' &&
        name !== 'galley_status' &&
        name !== 'galley_export'
      ) {
        return
      }

      const val = result?.value
      if (!val || typeof val !== 'object' || Array.isArray(val)) return
      const obj = val as Record<string, unknown>
      if (obj.ok !== true) return

      const packetId =
        typeof obj.packetId === 'string' && obj.packetId
          ? obj.packetId
          : sessionId
            ? (deps.getGalley()?.getSessionPacketId?.(cwd, sessionId) ?? undefined)
            : undefined
      if (!packetId) return

      const prev = latestReceiptByPacket.get(packetId)
      const rev =
        typeof obj.rev === 'number' && Number.isInteger(obj.rev)
          ? obj.rev
          : (prev?.rev ?? 0)

      const mergedProofs: Record<string, { readonly overflowLinesOnLastPage?: number } | null> = {
        ...(prev ? prev.proofs : {}),
      }
      if (obj.proofs && typeof obj.proofs === 'object' && !Array.isArray(obj.proofs)) {
        for (const [sid, pr] of Object.entries(obj.proofs as Record<string, unknown>)) {
          mergedProofs[sid] =
            pr && typeof pr === 'object'
              ? (pr as { readonly overflowLinesOnLastPage?: number })
              : null
        }
      }
      if (typeof obj.sheetId === 'string' && obj.sheetId && 'proof' in obj) {
        const singleProof = obj.proof
        mergedProofs[obj.sheetId] =
          singleProof && typeof singleProof === 'object'
            ? (singleProof as { readonly overflowLinesOnLastPage?: number })
            : null
      }

      const incomingWarnings = Array.isArray(obj.preflightWarnings)
        ? (obj.preflightWarnings as GalleyPreflightWarningLike[])
        : Array.isArray(obj.preflight)
          ? (obj.preflight as GalleyPreflightWarningLike[])
          : prev && prev.rev === rev
            ? prev.preflightWarnings
            : []

      latestReceiptByPacket.set(packetId, {
        rev,
        proofs: mergedProofs,
        preflightWarnings: incomingWarnings,
      })

      if (
        sessionId &&
        (name === 'galley_open' || (name === 'galley_edit_block' && obj.applied !== false))
      ) {
        dirtyPacketBySession.set(sessionId, packetId)
      }
    },
  )

  // 3. Bounded `agent/turn-stopping` Self-Repair Gate (`maxRepairsPerTurn = 1`)
  const disposeTurnStopping = registerGlobalEvent(
    ctx,
    'agent/turn-stopping',
    async (payload: { agent?: AgentLike; turn: number; signal?: AbortSignal }) => {
      const agent = payload?.agent
      const { sessionId, cwd } = extractAgentSessionContext(agent)
      if (!sessionId) return
      if (typeof agent?.steer !== 'function') {
        deps.activityTracker.clear(sessionId)
        return
      }

      const turnKey = `${sessionId}:${payload.turn}`
      const record = deps.getStore(cwd).getSession(sessionId)
      if (record.mode !== 'build') {
        dirtyPacketBySession.delete(sessionId)
        pendingRepairPacketByTurn.delete(turnKey)
        deps.activityTracker.clear(sessionId)
        return
      }

      const dirtyPacketId =
        dirtyPacketBySession.get(sessionId) ?? pendingRepairPacketByTurn.get(turnKey) ?? null
      // Never hijack pure Q&A turns where no Galley mutation occurred!
      if (!dirtyPacketId) {
        deps.activityTracker.clear(sessionId)
        return
      }

      const galley = deps.getGalley()
      if (!galley) {
        dirtyPacketBySession.delete(sessionId)
        pendingRepairPacketByTurn.delete(turnKey)
        deps.activityTracker.clear(sessionId)
        return
      }

      const pinnedPacketId =
        typeof galley.getSessionPacketId === 'function'
          ? galley.getSessionPacketId(cwd, sessionId)
          : dirtyPacketId
      if (!pinnedPacketId) {
        dirtyPacketBySession.delete(sessionId)
        pendingRepairPacketByTurn.delete(turnKey)
        deps.activityTracker.clear(sessionId)
        return
      }

      const store = galley.getStore(cwd)
      const packet = store?.load?.(pinnedPacketId) ?? null
      if (!packet) {
        dirtyPacketBySession.delete(sessionId)
        pendingRepairPacketByTurn.delete(turnKey)
        deps.activityTracker.clear(sessionId)
        return
      }

      const cached = latestReceiptByPacket.get(pinnedPacketId)
      const issues = collectPacketRepairIssues(packet, cwd, cached, deps)
      if (issues.length === 0) {
        dirtyPacketBySession.delete(sessionId)
        pendingRepairPacketByTurn.delete(turnKey)
        deps.activityTracker.clear(sessionId)
        return
      }

      const used = repairsByTurn.get(turnKey) ?? 0
      if (used < deps.config.maxRepairsPerTurn) {
        repairsByTurn.set(turnKey, used + 1)
        if (repairsByTurn.size > deps.config.maxSessions * 4) {
          const oldest = repairsByTurn.keys().next().value
          if (oldest !== undefined) repairsByTurn.delete(oldest)
        }
        // Clear session-wide dirty marker for future turns, while retaining turn-scoped repair tracking
        // so if the model fails to fix (or skips editing) in the steered step, the 2nd turn-stopping
        // deterministically places the packet into Review Hold.
        dirtyPacketBySession.delete(sessionId)
        pendingRepairPacketByTurn.set(turnKey, pinnedPacketId)

        const prompt = formatRepairSteerPrompt({
          packetId: pinnedPacketId,
          rev: packet.rev,
          issues,
        })
        deps.onRepairSteer()
        agent.steer(
          buildRegisseurUserMessage(prompt, {
            form: 'repair-steer',
            mode: record.mode,
            briefRev: record.briefRev,
            turn: payload.turn,
          }),
        )
        return
      }

      // Hard cap reached (`used >= maxRepairsPerTurn`): hold packet in `🔒 Review` and close turn cleanly
      dirtyPacketBySession.delete(sessionId)
      pendingRepairPacketByTurn.delete(turnKey)
      deps.activityTracker.clear(sessionId)
      try {
        store.setReviewMode?.(pinnedPacketId, 'review', 'agent')
      } catch {
        /* non-fatal if store lacks setReviewMode */
      }
    },
  )

  return () => {
    disposeTurnStopping()
    disposeToolsResult()
    disposeToolsExecute()
    disposePreStep()
  }
}
