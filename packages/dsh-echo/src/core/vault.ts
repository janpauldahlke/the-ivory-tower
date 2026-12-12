/**
 * `dsh-echo` — Real `node:sqlite` FTS5 Derived Cache + Append-Only JSONL Vault.
 *
 * Source of truth on disk (`~/.ivory-tower/echo` by default):
 * - `traces.jsonl`      (immutable affirmative `EchoTrace` records)
 * - `receipts.jsonl`    (`ADMIT | EVICT | STRENGTHEN | FORGET` transitions)
 * - `stethoscope.jsonl` (operator-only friction telemetry — NEVER read by SQLite or LLM)
 * - `echo.sqlite`       (100% derived FTS5 cache; safe to delete & rebuild on boot)
 */
import { createHash } from 'node:crypto'
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import {
  DEFAULT_ECHO_PARAMS,
  PLUGIN,
  VERSION,
  type EchoConfig,
  type EchoFoldedTrace,
  type EchoHotSeat,
  type EchoOperatingMode,
  type EchoReceipt,
  type EchoRememberInput,
  type EchoRememberResult,
  type EchoStepResult,
  type EchoTrace,
  type EchoValencyAct,
  type ResolvedEchoConfig,
} from '../shared/types.ts'
import {
  buildFtsQuery,
  checkZeroPiiAndSecrets,
  extractAnchors,
  isNegativeErrorScar,
  sanitizeCourseSlug,
} from './anchors.ts'
import {
  foldReceipts,
  renderTransientTip,
  stepHotDesk,
  type CorpusBm25Stats,
} from './petri.ts'

const MAX_VERBATIM_CHARS = 360

export function resolveEchoConfig(raw?: EchoConfig): ResolvedEchoConfig {
  const mode: EchoOperatingMode =
    raw?.mode === 'off' || raw?.mode === 'course-only' || raw?.mode === 'full'
      ? raw.mode
      : DEFAULT_ECHO_PARAMS.mode
  const defaultVault = join(homedir(), '.ivory-tower', 'echo')
  const vaultDir =
    typeof raw?.vaultDir === 'string' && raw.vaultDir.trim()
      ? resolve(raw.vaultDir.trim())
      : defaultVault
  return {
    mode,
    vaultDir,
    warmVeteranSeats: clampInt(raw?.warmVeteranSeats, 1, 128, DEFAULT_ECHO_PARAMS.warmVeteranSeats),
    warmRecentSeats: clampInt(raw?.warmRecentSeats, 1, 128, DEFAULT_ECHO_PARAMS.warmRecentSeats),
    maxPerPacket: clampInt(raw?.maxPerPacket, 1, 8, DEFAULT_ECHO_PARAMS.maxPerPacket),
    maxHotSeats: clampInt(raw?.maxHotSeats, 1, 8, DEFAULT_ECHO_PARAMS.maxHotSeats),
    maxHotTokens: clampInt(raw?.maxHotTokens, 80, 1200, DEFAULT_ECHO_PARAMS.maxHotTokens),
    minSameCourseAnchors: clampInt(
      raw?.minSameCourseAnchors,
      1,
      6,
      DEFAULT_ECHO_PARAMS.minSameCourseAnchors,
    ),
    minBridgeAnchors: clampInt(raw?.minBridgeAnchors, 2, 8, DEFAULT_ECHO_PARAMS.minBridgeAnchors),
    probationDays: clampInt(raw?.probationDays, 1, 365, DEFAULT_ECHO_PARAMS.probationDays),
    stickyMissTurns: clampInt(raw?.stickyMissTurns, 1, 10, DEFAULT_ECHO_PARAMS.stickyMissTurns),
    bm25K1: DEFAULT_ECHO_PARAMS.bm25K1,
    bm25B: DEFAULT_ECHO_PARAMS.bm25B,
  }
}

function clampInt(val: unknown, min: number, max: number, fallback: number): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return fallback
  const n = Math.trunc(val)
  return Math.max(min, Math.min(max, n))
}

function readJsonl<T>(filePath: string): T[] {
  if (!existsSync(filePath)) return []
  const raw = readFileSync(filePath, 'utf8')
  const items: T[] = []
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      items.push(JSON.parse(trimmed) as T)
    } catch {
      // Torn-tail resilience: ignore trailing partial JSON line
    }
  }
  return items
}

function appendJsonl(filePath: string, item: unknown): void {
  appendFileSync(filePath, `${JSON.stringify(item)}\n`, 'utf8')
}

function deterministicTraceId(course: string, act: EchoValencyAct, verbatim: string): string {
  const normalized = verbatim.trim().toLowerCase().replace(/\s+/g, ' ')
  const digest = createHash('sha256')
    .update(`${course}|${act}|${normalized}`)
    .digest('hex')
    .slice(0, 12)
  return `echo-${digest}`
}

export class EchoVault {
  private config: ResolvedEchoConfig
  private db: DatabaseSync | null = null
  private tracesById = new Map<string, EchoFoldedTrace>()
  private hotBySession = new Map<string, EchoHotSeat[]>()
  private lastTipBySession = new Map<string, string>()
  private lastSeq = 0

  constructor(rawConfig?: EchoConfig) {
    this.config = resolveEchoConfig(rawConfig)
    mkdirSync(this.config.vaultDir, { recursive: true })
    // Restore user-persisted mode override (from POST /api/echo/mode) when present
    const persistedMode = this.readPersistedMode()
    if (persistedMode) {
      this.config = { ...this.config, mode: persistedMode }
    }
    this.openAndRebuild()
  }

  private get modePath(): string {
    return join(this.config.vaultDir, 'mode.json')
  }

  private readPersistedMode(): EchoOperatingMode | null {
    try {
      if (!existsSync(this.modePath)) return null
      const parsed = JSON.parse(readFileSync(this.modePath, 'utf8')) as { mode?: unknown }
      if (parsed?.mode === 'off' || parsed?.mode === 'course-only' || parsed?.mode === 'full') {
        return parsed.mode
      }
      return null
    } catch {
      return null
    }
  }

  private writePersistedMode(mode: EchoOperatingMode): void {
    try {
      writeFileSync(
        this.modePath,
        `${JSON.stringify({ mode, updatedAt: new Date().toISOString() }, null, 2)}\n`,
        'utf8',
      )
    } catch {
      /* best-effort persistence */
    }
  }

  private get tracesPath(): string {
    return join(this.config.vaultDir, 'traces.jsonl')
  }

  private get receiptsPath(): string {
    return join(this.config.vaultDir, 'receipts.jsonl')
  }

  private get stethoscopePath(): string {
    return join(this.config.vaultDir, 'stethoscope.jsonl')
  }

  private get sqlitePath(): string {
    return join(this.config.vaultDir, 'echo.sqlite')
  }

  getMode(): EchoOperatingMode {
    return this.config.mode
  }

  setMode(mode: EchoOperatingMode): EchoOperatingMode {
    if (mode === 'off' || mode === 'course-only' || mode === 'full') {
      this.writePersistedMode(mode)
      if (mode === this.config.mode) return this.config.mode
      this.config = { ...this.config, mode }
      // Reset lastTip cache so next turn cleanly reflects mode change
      this.lastTipBySession.clear()
    }
    return this.config.mode
  }

  getConfig(): ResolvedEchoConfig {
    return this.config
  }

  getVaultDir(): string {
    return this.config.vaultDir
  }

  private ensureDb(): DatabaseSync {
    if (this.db) return this.db
    const db = new DatabaseSync(this.sqlitePath)
    db.exec(`
      PRAGMA journal_mode = WAL;
      PRAGMA synchronous = NORMAL;

      CREATE TABLE IF NOT EXISTS traces (
        trace_id       TEXT PRIMARY KEY,
        created_at_ms  INTEGER NOT NULL,
        act            TEXT NOT NULL,
        actor          TEXT NOT NULL,
        course         TEXT NOT NULL,
        session_id     TEXT NOT NULL,
        packet_group   TEXT NOT NULL,
        anchors_json   TEXT NOT NULL,
        verbatim       TEXT NOT NULL,
        strength       INTEGER NOT NULL DEFAULT 0,
        forgotten      INTEGER NOT NULL DEFAULT 0
      ) STRICT;

      CREATE INDEX IF NOT EXISTS idx_traces_veteran
        ON traces (forgotten, strength DESC, created_at_ms DESC)
        WHERE forgotten = 0 AND strength >= 1;

      CREATE INDEX IF NOT EXISTS idx_traces_recent
        ON traces (forgotten, created_at_ms DESC)
        WHERE forgotten = 0;

      CREATE VIRTUAL TABLE IF NOT EXISTS traces_fts USING fts5(
        trace_id UNINDEXED,
        anchors_text,
        verbatim,
        tokenize = 'unicode61 remove_diacritics 0'
      );
    `)
    this.db = db
    return db
  }

  openAndRebuild(): { readonly traces: number; readonly receipts: number } {
    const traces = readJsonl<EchoTrace>(this.tracesPath)
    const receipts = readJsonl<EchoReceipt>(this.receiptsPath)
    const folded = foldReceipts(traces, receipts)

    this.tracesById = folded.tracesById
    this.hotBySession = folded.hotBySession
    this.lastSeq = folded.lastSeq

    // Seed lastTipBySession from restored HOT seats so resuming a session after restart
    // never re-injects an identical [dsh-echo] tip message.
    this.lastTipBySession.clear()
    for (const [sid, seats] of this.hotBySession.entries()) {
      const hotTraces: EchoFoldedTrace[] = []
      for (const seat of seats) {
        const t = this.tracesById.get(seat.traceId)
        if (t && !t.forgotten) hotTraces.push(t)
      }
      if (hotTraces.length > 0) {
        const rendered = renderTransientTip(hotTraces, this.config.maxHotTokens)
        if (rendered.text) this.lastTipBySession.set(sid, rendered.text)
      }
    }

    const db = this.ensureDb()
    db.exec('DELETE FROM traces; DELETE FROM traces_fts;')

    const insertTrace = db.prepare(`
      INSERT OR REPLACE INTO traces (
        trace_id, created_at_ms, act, actor, course, session_id,
        packet_group, anchors_json, verbatim, strength, forgotten
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    const insertFts = db.prepare(`
      INSERT INTO traces_fts (trace_id, anchors_text, verbatim) VALUES (?, ?, ?)
    `)

    for (const t of this.tracesById.values()) {
      const packetGroup = t.locus.packetId ?? t.locus.sessionId
      insertTrace.run(
        t.id,
        t.createdAtMs,
        t.act,
        t.actor,
        t.locus.course,
        t.locus.sessionId,
        packetGroup,
        JSON.stringify(t.anchors),
        t.verbatim,
        t.strength,
        t.forgotten ? 1 : 0,
      )
      insertFts.run(t.id, t.anchors.join(' '), t.verbatim)
    }

    return { traces: this.tracesById.size, receipts: receipts.length }
  }

  private upsertTraceIntoSqlite(t: EchoFoldedTrace): void {
    const db = this.ensureDb()
    const packetGroup = t.locus.packetId ?? t.locus.sessionId
    db.prepare(`
      INSERT OR REPLACE INTO traces (
        trace_id, created_at_ms, act, actor, course, session_id,
        packet_group, anchors_json, verbatim, strength, forgotten
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      t.id,
      t.createdAtMs,
      t.act,
      t.actor,
      t.locus.course,
      t.locus.sessionId,
      packetGroup,
      JSON.stringify(t.anchors),
      t.verbatim,
      t.strength,
      t.forgotten ? 1 : 0,
    )
    db.prepare('DELETE FROM traces_fts WHERE trace_id = ?').run(t.id)
    db.prepare('INSERT INTO traces_fts (trace_id, anchors_text, verbatim) VALUES (?, ?, ?)').run(
      t.id,
      t.anchors.join(' '),
      t.verbatim,
    )
  }

  remember(input: EchoRememberInput): EchoRememberResult {
    if (this.config.mode === 'off') {
      return { ok: false, code: 'DISABLED', reason: 'dsh-echo mode is off' }
    }

    const raw = (input.rule ?? '').trim().replace(/\s+/g, ' ')
    if (!raw) {
      return { ok: false, code: 'REJECTED_EMPTY', reason: 'Rule text must be non-empty' }
    }

    const pii = checkZeroPiiAndSecrets(raw)
    if (!pii.ok) {
      return { ok: false, code: 'REJECTED_PII', reason: pii.reason }
    }

    if (isNegativeErrorScar(raw)) {
      return {
        ok: false,
        code: 'REJECTED_NEGATIVE_SCAR',
        reason: 'Rule #1: error logs and stack traces are never stored in Echo',
      }
    }

    const act: EchoValencyAct = input.act ?? 'explicit_preference'
    const course =
      input.scope === 'global' && act === 'explicit_preference'
        ? '__global__'
        : sanitizeCourseSlug(input.course)
    const verbatim = raw.length > MAX_VERBATIM_CHARS ? `${raw.slice(0, MAX_VERBATIM_CHARS - 1)}…` : raw
    const nowMs = typeof input.nowMs === 'number' ? input.nowMs : Date.now()
    const ts = new Date(nowMs).toISOString()

    // Anti-bloat cap for settled_canon: max 1 active canon trace per (course, packetId)
    if (act === 'settled_canon' && input.packetId) {
      for (const existing of this.tracesById.values()) {
        if (
          !existing.forgotten &&
          existing.act === 'settled_canon' &&
          existing.locus.course === course &&
          existing.locus.packetId === input.packetId
        ) {
          const nextStrength = existing.strength + 1
          const receipt: EchoReceipt = {
            seq: ++this.lastSeq,
            ts,
            sessionId: input.sessionId,
            course,
            turn: 0,
            transition: 'STRENGTHEN',
            traceId: existing.id,
            strengthAfter: nextStrength,
            reason: `Strengthened existing packet canon (${input.packetId})`,
          }
          appendJsonl(this.receiptsPath, receipt)
          const updated: EchoFoldedTrace = { ...existing, strength: nextStrength }
          this.tracesById.set(existing.id, updated)
          this.upsertTraceIntoSqlite(updated)
          for (const [sid, seats] of this.hotBySession.entries()) {
            let changed = false
            const nextSeats = seats.map((s) => {
              if (s.traceId !== existing.id) return s
              changed = true
              return { ...s, strength: nextStrength }
            })
            if (changed) this.hotBySession.set(sid, nextSeats)
          }
          return {
            ok: true,
            code: 'DUPLICATE_STRENGTHENED',
            trace: existing,
            strength: nextStrength,
          }
        }
      }
    }

    const id = deterministicTraceId(course, act, verbatim)
    const existing = this.tracesById.get(id)
    if (existing) {
      const nextStrength = existing.forgotten ? 1 : existing.strength + 1
      const receipt: EchoReceipt = {
        seq: ++this.lastSeq,
        ts,
        sessionId: input.sessionId,
        course,
        turn: 0,
        transition: 'STRENGTHEN',
        traceId: id,
        strengthAfter: nextStrength,
        reason: existing.forgotten
          ? 'Re-remembered previously forgotten trace'
          : 'Duplicate affirmative preference reinforced',
      }
      appendJsonl(this.receiptsPath, receipt)
      const updated: EchoFoldedTrace = { ...existing, strength: nextStrength, forgotten: false }
      this.tracesById.set(id, updated)
      this.upsertTraceIntoSqlite(updated)
      for (const [sid, seats] of this.hotBySession.entries()) {
        let changed = false
        const nextSeats = seats.map((s) => {
          if (s.traceId !== id) return s
          changed = true
          return { ...s, strength: nextStrength }
        })
        if (changed) this.hotBySession.set(sid, nextSeats)
      }
      return {
        ok: true,
        code: existing.forgotten ? 'RECORDED' : 'DUPLICATE_STRENGTHENED',
        trace: updated,
        strength: nextStrength,
      }
    }

    const anchors = extractAnchors(verbatim)
    const trace: EchoTrace = {
      id,
      createdAt: ts,
      createdAtMs: nowMs,
      act,
      actor: input.actor ?? 'human',
      locus: {
        course,
        sessionId: input.sessionId || 'unknown',
        ...(input.packetId ? { packetId: input.packetId } : {}),
      },
      anchors,
      verbatim,
      initialStrength: 1,
    }

    appendJsonl(this.tracesPath, trace)
    const folded: EchoFoldedTrace = { ...trace, strength: 1, forgotten: false }
    this.tracesById.set(id, folded)
    this.upsertTraceIntoSqlite(folded)

    return { ok: true, code: 'RECORDED', trace, strength: 1 }
  }

  forget(
    traceId: string,
    ctx?: { readonly sessionId?: string; readonly course?: string; readonly turn?: number },
  ): { readonly ok: boolean; readonly traceId: string; readonly reason?: string } {
    const existing = this.tracesById.get(traceId)
    if (!existing) {
      return { ok: false, traceId, reason: 'Trace not found' }
    }
    if (existing.forgotten) {
      return { ok: true, traceId, reason: 'Already forgotten' }
    }

    const receipt: EchoReceipt = {
      seq: ++this.lastSeq,
      ts: new Date().toISOString(),
      sessionId: ctx?.sessionId ?? 'manual',
      course: sanitizeCourseSlug(ctx?.course ?? existing.locus.course),
      turn: ctx?.turn ?? 0,
      transition: 'FORGET',
      traceId,
      reason: 'User-requested FORGET tombstone',
    }
    appendJsonl(this.receiptsPath, receipt)

    const updated: EchoFoldedTrace = { ...existing, forgotten: true }
    this.tracesById.set(traceId, updated)
    this.upsertTraceIntoSqlite(updated)

    for (const [sid, seats] of this.hotBySession.entries()) {
      const next = seats.filter((s) => s.traceId !== traceId)
      if (next.length !== seats.length) {
        this.hotBySession.set(sid, next)
        this.lastTipBySession.delete(sid)
      }
    }

    return { ok: true, traceId }
  }

  list(options?: {
    readonly course?: string
    readonly includeForgotten?: boolean
  }): readonly EchoFoldedTrace[] {
    const filterCourse = options?.course ? sanitizeCourseSlug(options.course) : undefined
    const includeForgotten = Boolean(options?.includeForgotten)
    const out: EchoFoldedTrace[] = []
    for (const t of this.tracesById.values()) {
      if (!includeForgotten && t.forgotten) continue
      if (filterCourse && t.locus.course !== filterCourse && t.locus.course !== '__global__') {
        continue
      }
      out.push(t)
    }
    out.sort((a, b) => {
      if (a.strength !== b.strength) return b.strength - a.strength
      if (a.createdAtMs !== b.createdAtMs) return b.createdAtMs - a.createdAtMs
      return a.id.localeCompare(b.id)
    })
    return out
  }

  private queryWarmCandidates(
    currentCourse: string,
    queryAnchors: readonly string[],
    nowMs: number,
  ): EchoFoldedTrace[] {
    const db = this.ensureDb()
    const candidateIds = new Set<string>()
    const probationCutoffMs = nowMs - this.config.probationDays * 86_400_000

    // 1. Always include standing explicit_preference traces for currentCourse (and __global__ in 'full' mode)
    const standingStmt = db.prepare(`
      SELECT trace_id FROM traces
      WHERE forgotten = 0
        AND act = 'explicit_preference'
        AND (course = ? OR (? = 'full' AND course = '__global__'))
      ORDER BY strength DESC, created_at_ms DESC, trace_id ASC
      LIMIT ?
    `)
    const standingRows = standingStmt.all(
      currentCourse,
      this.config.mode,
      this.config.warmVeteranSeats,
    ) as Array<{ trace_id: string }>
    for (const r of standingRows) candidateIds.add(r.trace_id)

    // 2. Two-lane FTS5 WARM sweep (32 Veterans + 32 Recent with <= maxPerPacket diversity window)
    const ftsQuery = buildFtsQuery(queryAnchors)
    if (ftsQuery) {
      try {
        const warmSql = `
          WITH matched AS (
            SELECT
              t.trace_id,
              t.created_at_ms,
              t.act,
              t.course,
              t.packet_group,
              t.strength,
              (t.course = ?) AS same_course,
              bm25(traces_fts, 0.0, 2.0, 1.0) AS raw_fts_rank
            FROM traces_fts
            JOIN traces t ON t.trace_id = traces_fts.trace_id
            WHERE traces_fts MATCH ?
              AND t.forgotten = 0
              AND (
                t.course = ?
                OR (? = 'full' AND t.act != 'settled_canon')
              )
          ),
          diversified AS (
            SELECT
              *,
              ROW_NUMBER() OVER (
                PARTITION BY packet_group
                ORDER BY same_course DESC, strength DESC, raw_fts_rank ASC, trace_id ASC
              ) AS pkt_rk
            FROM matched
          ),
          veterans AS (
            SELECT trace_id FROM diversified
            WHERE pkt_rk <= ? AND strength >= 1
            ORDER BY same_course DESC, strength DESC, raw_fts_rank ASC, trace_id ASC
            LIMIT ?
          ),
          recent AS (
            SELECT trace_id FROM diversified
            WHERE pkt_rk <= ?
              AND created_at_ms >= ?
              AND trace_id NOT IN (SELECT trace_id FROM veterans)
            ORDER BY same_course DESC, created_at_ms DESC, raw_fts_rank ASC, trace_id ASC
            LIMIT ?
          )
          SELECT trace_id FROM veterans
          UNION ALL
          SELECT trace_id FROM recent
        `
        const rows = db
          .prepare(warmSql)
          .all(
            currentCourse,
            ftsQuery,
            currentCourse,
            this.config.mode,
            this.config.maxPerPacket,
            this.config.warmVeteranSeats,
            this.config.maxPerPacket,
            probationCutoffMs,
            this.config.warmRecentSeats,
          ) as Array<{ trace_id: string }>
        for (const r of rows) candidateIds.add(r.trace_id)
      } catch {
        // Fallback safely if FTS query syntax encounters unusual punctuation
      }
    }

    const out: EchoFoldedTrace[] = []
    for (const id of candidateIds) {
      const t = this.tracesById.get(id)
      if (t && !t.forgotten) out.push(t)
    }
    return out
  }

  private computeCorpusStats(): CorpusBm25Stats {
    let totalDocs = 0
    let totalLen = 0
    const docFreq = new Map<string, number>()

    for (const t of this.tracesById.values()) {
      if (t.forgotten) continue
      totalDocs += 1
      totalLen += t.anchors.length
      const unique = new Set(t.anchors)
      for (const a of unique) {
        docFreq.set(a, (docFreq.get(a) ?? 0) + 1)
      }
    }

    return {
      totalDocs: Math.max(1, totalDocs),
      avgDocLen: totalDocs > 0 ? totalLen / totalDocs : 1,
      docFreq,
    }
  }

  evaluateTurn(input: {
    readonly sessionId: string
    readonly course: string
    readonly queryText: string
    readonly turn: number
    readonly nowMs?: number
  }): EchoStepResult {
    const course = sanitizeCourseSlug(input.course)
    if (this.config.mode === 'off') {
      return {
        mode: 'off',
        course,
        hotSeats: [],
        hotTraces: [],
        receipts: [],
        tipText: '',
        tipChanged: false,
        estimatedTokens: 0,
      }
    }

    const nowMs = typeof input.nowMs === 'number' ? input.nowMs : Date.now()
    const queryAnchors = extractAnchors(input.queryText)
    const candidates = this.queryWarmCandidates(course, queryAnchors, nowMs)
    const currentSeats = this.hotBySession.get(input.sessionId) ?? []
    const corpusStats = this.computeCorpusStats()

    const stepped = stepHotDesk({
      sessionId: input.sessionId,
      currentCourse: course,
      queryText: input.queryText,
      queryAnchors,
      candidates,
      tracesById: this.tracesById,
      currentSeats,
      corpusStats,
      turn: input.turn,
      nowMs,
      nextSeqStart: this.lastSeq,
      config: this.config,
    })

    this.lastSeq = stepped.nextSeq
    this.hotBySession.set(input.sessionId, [...stepped.nextSeats])
    for (const r of stepped.newReceipts) {
      appendJsonl(this.receiptsPath, r)
    }

    const hotTraces: EchoFoldedTrace[] = []
    for (const seat of stepped.nextSeats) {
      const t = this.tracesById.get(seat.traceId)
      if (t && !t.forgotten) hotTraces.push(t)
    }

    const rendered = renderTransientTip(hotTraces, this.config.maxHotTokens)
    const prevTip = this.lastTipBySession.get(input.sessionId) ?? ''
    const tipChanged = rendered.text !== prevTip
    this.lastTipBySession.set(input.sessionId, rendered.text)

    return {
      mode: this.config.mode,
      course,
      hotSeats: stepped.nextSeats,
      hotTraces,
      receipts: stepped.newReceipts,
      tipText: rendered.text,
      tipChanged,
      estimatedTokens: rendered.estimatedTokens,
    }
  }

  getSessionHotSeats(sessionId: string): readonly EchoHotSeat[] {
    return this.hotBySession.get(sessionId) ?? []
  }

  recordStethoscope(event: Record<string, unknown>): void {
    try {
      appendJsonl(this.stethoscopePath, {
        ts: new Date().toISOString(),
        plugin: PLUGIN,
        version: VERSION,
        ...event,
      })
    } catch {
      /* stethoscope telemetry must never throw */
    }
  }

  close(): void {
    if (this.db) {
      try {
        this.db.close()
      } catch {
        /* ignore */
      }
      this.db = null
    }
  }
}
