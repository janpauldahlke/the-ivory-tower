/**
 * Bounded Single-File `RegisseurStore` (`<cwd>/.dsh/regisseur/state.json`, `maxSessions = 30` LRU)
 * + Federated `HousekeeperRegistry`.
 */
import { randomBytes } from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'
import type {
  RegisseurConfig,
  RegisseurHousekeeperFn,
  RegisseurLock,
  RegisseurMode,
  ResolvedRegisseurConfig,
  SessionRegisseurRecord,
  StudioBrief,
} from '../shared/types.ts'
import { resolveRegisseurConfig } from './config.ts'

export const EMPTY_BRIEF: StudioBrief = Object.freeze({
  goal: '',
  audience: '',
  constraints: Object.freeze([]),
  decisions: Object.freeze([]),
  pinnedRefs: Object.freeze([]),
  openQuestions: Object.freeze([]),
})

interface PersistedStateFile {
  version: 1
  sessions: Record<string, SessionRegisseurRecord>
}

function atomicWriteFileSync(target: string, content: string): void {
  const dir = path.dirname(target)
  fs.mkdirSync(dir, { recursive: true })
  const tmp = `${target}.tmp-${process.pid}-${randomBytes(4).toString('hex')}`
  fs.writeFileSync(tmp, content, 'utf8')
  const fd = fs.openSync(tmp, 'r+')
  try {
    fs.fsyncSync(fd)
  } finally {
    fs.closeSync(fd)
  }
  fs.renameSync(tmp, target)
}

function normalizeStringArray(raw: unknown): readonly string[] {
  if (!Array.isArray(raw)) return EMPTY_BRIEF.constraints
  const cleaned: string[] = []
  for (const item of raw) {
    if (typeof item === 'string') {
      const trimmed = item.trim()
      if (trimmed.length > 0) cleaned.push(trimmed)
    }
  }
  return Object.freeze(cleaned)
}

function normalizeBrief(raw: unknown): StudioBrief {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return EMPTY_BRIEF
  }
  const obj = raw as Record<string, unknown>
  return Object.freeze({
    goal: typeof obj.goal === 'string' ? obj.goal.trim() : '',
    audience: typeof obj.audience === 'string' ? obj.audience.trim() : '',
    constraints: normalizeStringArray(obj.constraints),
    decisions: normalizeStringArray(obj.decisions),
    pinnedRefs: normalizeStringArray(obj.pinnedRefs),
    openQuestions: normalizeStringArray(obj.openQuestions),
  })
}

function briefsEqual(a: StudioBrief, b: StudioBrief): boolean {
  if (a.goal !== b.goal || a.audience !== b.audience) return false
  const pairs: ReadonlyArray<[readonly string[], readonly string[]]> = [
    [a.constraints, b.constraints],
    [a.decisions, b.decisions],
    [a.pinnedRefs, b.pinnedRefs],
    [a.openQuestions, b.openQuestions],
  ]
  for (const [left, right] of pairs) {
    if (left.length !== right.length) return false
    for (let i = 0; i < left.length; i++) {
      if (left[i] !== right[i]) return false
    }
  }
  return true
}

function normalizeRecord(
  sessionId: string,
  raw: unknown,
  defaultMode: RegisseurMode,
): SessionRegisseurRecord | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null
  const r = raw as Record<string, unknown>
  const mode: RegisseurMode =
    r.mode === 'plan' || r.mode === 'build' || r.mode === 'review' ? r.mode : defaultMode
  const lockedBy: RegisseurLock =
    r.lockedBy === 'human' || r.lockedBy === 'auto'
      ? r.lockedBy
      : mode === 'build'
        ? 'auto'
        : 'human'
  const briefRev =
    typeof r.briefRev === 'number' && Number.isInteger(r.briefRev) && r.briefRev >= 0
      ? r.briefRev
      : 0
  const now = new Date().toISOString()
  const createdAt = typeof r.createdAt === 'string' && r.createdAt ? r.createdAt : now
  const updatedAt = typeof r.updatedAt === 'string' && r.updatedAt ? r.updatedAt : createdAt

  return Object.freeze({
    sessionId,
    mode,
    lockedBy,
    briefRev,
    brief: normalizeBrief(r.brief),
    createdAt,
    updatedAt,
  })
}

export type SetModeResult =
  | {
      readonly ok: true
      readonly mode: RegisseurMode
      readonly lockedBy: RegisseurLock
      readonly session: SessionRegisseurRecord
    }
  | {
      readonly ok: false
      readonly code: 'REGISSEUR_MODE_LOCKED_BY_HUMAN'
      readonly mode: RegisseurMode
      readonly lockedBy: 'human'
      readonly message: string
      readonly session: SessionRegisseurRecord
    }

export interface BriefPatchInput {
  readonly goal?: string
  readonly audience?: string
  readonly constraints?: readonly string[]
  readonly decisions?: readonly string[]
  readonly pinnedRefs?: readonly string[]
  /** Append-only pin merge (preserves existing refs; dedupes). */
  readonly addPinnedRefs?: readonly string[]
  readonly openQuestions?: readonly string[]
}

function mergeAddPinnedRefs(
  existing: readonly string[],
  add: readonly string[],
): readonly string[] {
  const out: string[] = [...existing]
  const seen = new Set(existing)
  for (const item of add) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    out.push(trimmed)
  }
  return Object.freeze(out)
}

export class RegisseurStore {
  readonly cwd: string
  readonly rootDir: string
  readonly statePath: string
  readonly config: ResolvedRegisseurConfig
  private readonly nowFn: () => string
  private readonly ephemeralDefaults = new Map<string, SessionRegisseurRecord>()

  constructor(
    cwd: string,
    rawConfig?: RegisseurConfig | ResolvedRegisseurConfig,
    opts?: { now?: () => string },
  ) {
    this.cwd = path.resolve(cwd)
    this.rootDir = path.join(this.cwd, '.dsh', 'regisseur')
    this.statePath = path.join(this.rootDir, 'state.json')
    this.config = resolveRegisseurConfig(rawConfig)
    this.nowFn = opts?.now ?? (() => new Date().toISOString())
  }

  private readStateFile(): PersistedStateFile {
    if (!fs.existsSync(this.statePath)) {
      return { version: 1, sessions: {} }
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.statePath, 'utf8')) as unknown
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { version: 1, sessions: {} }
      }
      const obj = parsed as { version?: unknown; sessions?: unknown }
      if (obj.version !== 1 || !obj.sessions || typeof obj.sessions !== 'object' || Array.isArray(obj.sessions)) {
        return { version: 1, sessions: {} }
      }
      const sessions: Record<string, SessionRegisseurRecord> = {}
      for (const [sid, rec] of Object.entries(obj.sessions as Record<string, unknown>)) {
        if (!sid.trim()) continue
        const norm = normalizeRecord(sid, rec, this.config.defaultMode)
        if (norm) sessions[sid] = norm
      }
      return { version: 1, sessions }
    } catch {
      return { version: 1, sessions: {} }
    }
  }

  private evictLru(
    sessions: Record<string, SessionRegisseurRecord>,
    protectSessionId?: string,
  ): string[] {
    const keys = Object.keys(sessions)
    if (keys.length <= this.config.maxSessions) return []

    // Sort ascending by updatedAt (then createdAt, then sessionId for deterministic tie-break)
    const candidates = keys
      .filter((id) => id !== protectSessionId)
      .map((id) => sessions[id]!)
      .sort((a, b) => {
        if (a.updatedAt !== b.updatedAt) return a.updatedAt < b.updatedAt ? -1 : 1
        if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1
        return a.sessionId < b.sessionId ? -1 : a.sessionId > b.sessionId ? 1 : 0
      })

    const evicted: string[] = []
    let count = keys.length
    for (const victim of candidates) {
      if (count <= this.config.maxSessions) break
      delete sessions[victim.sessionId]
      this.ephemeralDefaults.delete(victim.sessionId)
      evicted.push(victim.sessionId)
      count -= 1
    }
    return evicted
  }

  private writeStateFile(
    sessions: Record<string, SessionRegisseurRecord>,
    protectSessionId?: string,
  ): string[] {
    const evicted = this.evictLru(sessions, protectSessionId)
    const ordered: Record<string, SessionRegisseurRecord> = {}
    for (const key of Object.keys(sessions)) {
      ordered[key] = sessions[key]!
    }
    const payload: PersistedStateFile = { version: 1, sessions: ordered }
    atomicWriteFileSync(this.statePath, `${JSON.stringify(payload, null, 2)}\n`)
    return evicted
  }

  private buildDefaultRecord(sessionId: string): SessionRegisseurRecord {
    const existing = this.ephemeralDefaults.get(sessionId)
    if (existing) return existing
    const now = this.nowFn()
    const mode = this.config.defaultMode
    const lockedBy: RegisseurLock = 'auto'
    const rec: SessionRegisseurRecord = Object.freeze({
      sessionId,
      mode,
      lockedBy,
      briefRev: 0,
      brief: EMPTY_BRIEF,
      createdAt: now,
      updatedAt: now,
    })
    // Bound ephemeral read cache as well
    if (this.ephemeralDefaults.size >= this.config.maxSessions * 2) {
      const oldestKey = this.ephemeralDefaults.keys().next().value
      if (oldestKey !== undefined) this.ephemeralDefaults.delete(oldestKey)
    }
    this.ephemeralDefaults.set(sessionId, rec)
    return rec
  }

  getSession(sessionId: string): SessionRegisseurRecord {
    const sid = sessionId.trim()
    if (!sid) {
      throw new Error('RegisseurStore: non-empty sessionId required')
    }
    const state = this.readStateFile()
    return state.sessions[sid] ?? this.buildDefaultRecord(sid)
  }

  listSessions(): SessionRegisseurRecord[] {
    const state = this.readStateFile()
    return Object.values(state.sessions).sort((a, b) =>
      a.updatedAt < b.updatedAt ? 1 : a.updatedAt > b.updatedAt ? -1 : 0,
    )
  }

  setMode(
    sessionId: string,
    mode: RegisseurMode,
    actor: 'human' | 'agent',
    explicitLock?: RegisseurLock,
  ): SetModeResult {
    const sid = sessionId.trim()
    if (!sid) {
      throw new Error('RegisseurStore: non-empty sessionId required')
    }
    const state = this.readStateFile()
    const current = state.sessions[sid] ?? this.buildDefaultRecord(sid)

    if (actor === 'agent') {
      if (current.lockedBy === 'human') {
        return {
          ok: false,
          code: 'REGISSEUR_MODE_LOCKED_BY_HUMAN',
          mode: current.mode,
          lockedBy: 'human',
          message: `Mode is pinned to "${current.mode}" by the user; ask the user to switch the Mode Pill when ready.`,
          session: current,
        }
      }
      const now = this.nowFn()
      const next: SessionRegisseurRecord = Object.freeze({
        ...current,
        mode,
        lockedBy: 'auto',
        updatedAt: now,
      })
      state.sessions[sid] = next
      this.ephemeralDefaults.delete(sid)
      this.writeStateFile(state.sessions, sid)
      return {
        ok: true,
        mode: next.mode,
        lockedBy: next.lockedBy,
        session: next,
      }
    }

    // actor === 'human'
    const lockedBy: RegisseurLock =
      explicitLock ?? (mode === 'build' ? 'auto' : 'human')
    const now = this.nowFn()
    const next: SessionRegisseurRecord = Object.freeze({
      ...current,
      mode,
      lockedBy,
      updatedAt: now,
    })
    state.sessions[sid] = next
    this.ephemeralDefaults.delete(sid)
    this.writeStateFile(state.sessions, sid)
    return {
      ok: true,
      mode: next.mode,
      lockedBy: next.lockedBy,
      session: next,
    }
  }

  updateBrief(sessionId: string, patch: BriefPatchInput): {
    readonly changed: boolean
    readonly session: SessionRegisseurRecord
  } {
    const sid = sessionId.trim()
    if (!sid) {
      throw new Error('RegisseurStore: non-empty sessionId required')
    }
    const state = this.readStateFile()
    const current = state.sessions[sid] ?? this.buildDefaultRecord(sid)

    const mergedBrief: StudioBrief = Object.freeze({
      goal: patch.goal !== undefined ? patch.goal.trim() : current.brief.goal,
      audience: patch.audience !== undefined ? patch.audience.trim() : current.brief.audience,
      constraints:
        patch.constraints !== undefined
          ? normalizeStringArray(patch.constraints)
          : current.brief.constraints,
      decisions:
        patch.decisions !== undefined
          ? normalizeStringArray(patch.decisions)
          : current.brief.decisions,
      pinnedRefs:
        patch.pinnedRefs !== undefined
          ? normalizeStringArray(patch.pinnedRefs)
          : patch.addPinnedRefs !== undefined
            ? mergeAddPinnedRefs(current.brief.pinnedRefs, patch.addPinnedRefs)
            : current.brief.pinnedRefs,
      openQuestions:
        patch.openQuestions !== undefined
          ? normalizeStringArray(patch.openQuestions)
          : current.brief.openQuestions,
    })

    const changed = !briefsEqual(current.brief, mergedBrief)
    const now = this.nowFn()
    const next: SessionRegisseurRecord = Object.freeze({
      ...current,
      brief: mergedBrief,
      briefRev: changed ? current.briefRev + 1 : current.briefRev,
      updatedAt: now,
    })
    state.sessions[sid] = next
    this.ephemeralDefaults.delete(sid)
    this.writeStateFile(state.sessions, sid)
    return { changed, session: next }
  }

  clearBrief(sessionId: string): {
    readonly changed: boolean
    readonly session: SessionRegisseurRecord
  } {
    const sid = sessionId.trim()
    if (!sid) {
      throw new Error('RegisseurStore: non-empty sessionId required')
    }
    const state = this.readStateFile()
    const current = state.sessions[sid] ?? this.buildDefaultRecord(sid)
    const changed = !briefsEqual(current.brief, EMPTY_BRIEF)
    const now = this.nowFn()
    const next: SessionRegisseurRecord = Object.freeze({
      ...current,
      brief: EMPTY_BRIEF,
      briefRev: changed ? current.briefRev + 1 : current.briefRev,
      updatedAt: now,
    })
    state.sessions[sid] = next
    this.ephemeralDefaults.delete(sid)
    this.writeStateFile(state.sessions, sid)
    return { changed, session: next }
  }

  runHousekeeping(opts?: { dryRun?: boolean }): {
    readonly evictedSessions: readonly string[]
    readonly retainedSessions: number
    readonly dryRun: boolean
  } {
    const dryRun = opts?.dryRun === true
    if (!fs.existsSync(this.statePath)) {
      return { evictedSessions: [], retainedSessions: 0, dryRun }
    }
    const state = this.readStateFile()
    const copy: Record<string, SessionRegisseurRecord> = { ...state.sessions }
    const evicted = this.evictLru(copy)
    if (!dryRun && evicted.length > 0) {
      const payload: PersistedStateFile = { version: 1, sessions: copy }
      atomicWriteFileSync(this.statePath, `${JSON.stringify(payload, null, 2)}\n`)
    }
    return {
      evictedSessions: evicted,
      retainedSessions: Object.keys(copy).length,
      dryRun,
    }
  }
}

export class HousekeeperRegistry {
  private readonly keepers = new Map<string, RegisseurHousekeeperFn>()

  register(id: string, fn: RegisseurHousekeeperFn): () => void {
    const key = id.trim()
    if (!key) {
      throw new Error('HousekeeperRegistry.register: non-empty housekeeper id required')
    }
    this.keepers.set(key, fn)
    return () => {
      if (this.keepers.get(key) === fn) {
        this.keepers.delete(key)
      }
    }
  }

  async sweep(
    cwd: string,
    opts?: { dryRun?: boolean },
  ): Promise<{ ok: true; results: Record<string, unknown> }> {
    const resolvedCwd = path.resolve(cwd)
    const results: Record<string, unknown> = {}
    for (const [id, fn] of this.keepers.entries()) {
      try {
        results[id] = await fn(resolvedCwd, opts)
      } catch (err) {
        results[id] = {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        }
      }
    }
    return { ok: true, results }
  }
}
