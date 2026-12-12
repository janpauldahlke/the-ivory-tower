/**
 * `dsh-echo` — Deterministic 4-Brass-Pin Petri Net, Query-Ceiling Normalized BM25,
 * Pure Receipt Folding & Transient-Tip Renderer.
 *
 * 100% pure TypeScript — zero I/O, zero randomness, zero wall-clock reads.
 */
import {
  DEFAULT_ECHO_PARAMS,
  type EchoFoldedTrace,
  type EchoHotSeat,
  type EchoPinEvaluation,
  type EchoReceipt,
  type EchoTrace,
  type ResolvedEchoConfig,
} from '../shared/types.ts'
import { extractExactStudioIds } from './anchors.ts'

export interface CorpusBm25Stats {
  readonly totalDocs: number
  readonly avgDocLen: number
  readonly docFreq: ReadonlyMap<string, number>
}

/**
 * Query-ceiling normalized Okapi BM25 tie-breaker r(d, q) in [0, 1] (`SPEC.md §2.2`).
 * Never overrides the 4 Brass Pins — only orders candidates within equal (tier, strength).
 */
export function computeNormalizedBm25(
  queryAnchors: readonly string[],
  docAnchors: readonly string[],
  stats: CorpusBm25Stats,
  k1: number = DEFAULT_ECHO_PARAMS.bm25K1,
  b: number = DEFAULT_ECHO_PARAMS.bm25B,
): number {
  if (queryAnchors.length === 0 || docAnchors.length === 0) return 0
  const N = Math.max(1, stats.totalDocs)
  const avgdl = Math.max(1, stats.avgDocLen)

  const tf = new Map<string, number>()
  for (const a of docAnchors) {
    tf.set(a, (tf.get(a) ?? 0) + 1)
  }
  const docLen = docAnchors.length

  let numerator = 0
  let ceiling = 0
  const seenQuery = new Set<string>()
  for (const q of queryAnchors) {
    if (seenQuery.has(q)) continue
    seenQuery.add(q)
    const df = stats.docFreq.get(q) ?? 0
    const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5))
    ceiling += idf * (k1 + 1)
    const f = tf.get(q) ?? 0
    if (f > 0) {
      numerator += (idf * f * (k1 + 1)) / (f + k1 * (1 - b + (b * docLen) / avgdl))
    }
  }

  if (ceiling <= 0) return 0
  const ratio = numerator / ceiling
  return Math.max(0, Math.min(1, Number(ratio.toFixed(6))))
}

/**
 * Pure Redux-style fold over `traces.jsonl` + `receipts.jsonl`.
 * Reconstructs exact strength, forgotten tombstones, and per-session HOT seats deterministically.
 */
export function foldReceipts(
  traces: readonly EchoTrace[],
  receipts: readonly EchoReceipt[],
): {
  readonly tracesById: Map<string, EchoFoldedTrace>
  readonly hotBySession: Map<string, EchoHotSeat[]>
  readonly lastSeq: number
} {
  const tracesById = new Map<string, EchoFoldedTrace>()
  for (const t of traces) {
    tracesById.set(t.id, {
      ...t,
      strength: t.initialStrength,
      forgotten: false,
    })
  }

  const hotBySession = new Map<string, EchoHotSeat[]>()
  let lastSeq = 0

  for (const r of receipts) {
    if (r.seq > lastSeq) lastSeq = r.seq
    const existing = tracesById.get(r.traceId)

    if (r.transition === 'FORGET') {
      if (existing) {
        tracesById.set(r.traceId, { ...existing, forgotten: true })
      }
      // Remove forgotten trace from every session's HOT desk
      for (const [sid, seats] of hotBySession.entries()) {
        const filtered = seats.filter((s) => s.traceId !== r.traceId)
        if (filtered.length !== seats.length) hotBySession.set(sid, filtered)
      }
      continue
    }

    if (r.transition === 'STRENGTHEN') {
      if (existing) {
        const nextStrength =
          typeof r.strengthAfter === 'number' ? r.strengthAfter : existing.strength + 1
        tracesById.set(r.traceId, { ...existing, strength: nextStrength, forgotten: false })
        for (const [sid, seats] of hotBySession.entries()) {
          let changed = false
          const updatedSeats = seats.map((s) => {
            if (s.traceId !== r.traceId) return s
            changed = true
            return { ...s, strength: nextStrength }
          })
          if (changed) hotBySession.set(sid, updatedSeats)
        }
      }
      continue
    }

    if (r.transition === 'ADMIT') {
      const seats = [...(hotBySession.get(r.sessionId) ?? [])]
      const idx = seats.findIndex((s) => s.traceId === r.traceId)
      const trace = tracesById.get(r.traceId)
      if (trace && !trace.forgotten) {
        const seat: EchoHotSeat = {
          traceId: trace.id,
          course: trace.locus.course,
          act: trace.act,
          strength: trace.strength,
          admittedAtTurn: r.turn,
          missStreak: 0,
        }
        if (idx >= 0) seats[idx] = seat
        else seats.push(seat)
        hotBySession.set(r.sessionId, seats)
      }
      continue
    }

    if (r.transition === 'EVICT') {
      const seats = hotBySession.get(r.sessionId)
      if (seats) {
        hotBySession.set(
          r.sessionId,
          seats.filter((s) => s.traceId !== r.traceId),
        )
      }
    }
  }

  for (const seats of hotBySession.values()) {
    seats.sort((a, b) => a.traceId.localeCompare(b.traceId))
  }

  return { tracesById, hotBySession, lastSeq }
}

export function evaluatePins(input: {
  readonly candidate: EchoFoldedTrace
  readonly queryAnchors: readonly string[]
  readonly queryExactIds: readonly string[]
  readonly currentCourse: string
  readonly nowMs: number
  readonly currentSeats: readonly EchoHotSeat[]
  readonly normalizedBm25: number
  readonly config: ResolvedEchoConfig
}): EchoPinEvaluation {
  const {
    candidate,
    queryAnchors,
    queryExactIds,
    currentCourse,
    nowMs,
    currentSeats,
    normalizedBm25,
    config,
  } = input

  const querySet = new Set(queryAnchors)
  const matchedAnchors = candidate.anchors.filter((a) => querySet.has(a))
  const exactIdHit =
    queryExactIds.length > 0 &&
    extractExactStudioIds(candidate.verbatim).some((id) => queryExactIds.includes(id))

  const sameCourse = candidate.locus.course === currentCourse
  const isGlobalStandingPref =
    config.mode === 'full' &&
    candidate.act === 'explicit_preference' &&
    candidate.locus.course === '__global__'
  const isStandingCoursePref =
    (candidate.act === 'explicit_preference' && sameCourse) || isGlobalStandingPref

  // Pin 1: Standing course/global preference wakes up on Turn 1 automatically; otherwise >= minSameCourseAnchors or exact ID
  const pin1Anchors =
    isStandingCoursePref ||
    exactIdHit ||
    matchedAnchors.length >= config.minSameCourseAnchors

  // Pin 2: Strict course fence in 'course-only'; cross-course craft bridge in 'full' requires >= minBridgeAnchors & never settled_canon
  const pin2Scope =
    sameCourse ||
    isGlobalStandingPref ||
    (config.mode === 'full' &&
      candidate.act !== 'settled_canon' &&
      matchedAnchors.length >= config.minBridgeAnchors)

  // Pin 3: Validated veterans (strength >= 1) have infinite horizon; unvalidated traces expire after probationDays
  const probationMs = config.probationDays * 86_400_000
  const pin3Vitality =
    candidate.strength >= 1 || Math.max(0, nowMs - candidate.createdAtMs) <= probationMs

  // Pin 4: Free seat, already seated, or can displace a decaying (missStreak > 0) incumbent with strictly lower priority
  const alreadySeated = currentSeats.some((s) => s.traceId === candidate.id)
  const hasFreeSeat = currentSeats.length < config.maxHotSeats
  const canDisplace = currentSeats.some(
    (seat) =>
      seat.missStreak > 0 &&
      (sameCourse && seat.course !== currentCourse
        ? true
        : sameCourse === (seat.course === currentCourse) && candidate.strength > seat.strength),
  )
  const pin4StickyOrFree = alreadySeated || hasFreeSeat || canDisplace

  return {
    pin1Anchors,
    pin2Scope,
    pin3Vitality,
    pin4StickyOrFree,
    matchedAnchors,
    exactIdHit,
    normalizedBm25,
  }
}

export interface StepHotDeskInput {
  readonly sessionId: string
  readonly currentCourse: string
  readonly queryText: string
  readonly queryAnchors: readonly string[]
  readonly candidates: readonly EchoFoldedTrace[]
  readonly tracesById: ReadonlyMap<string, EchoFoldedTrace>
  readonly currentSeats: readonly EchoHotSeat[]
  readonly corpusStats: CorpusBm25Stats
  readonly turn: number
  readonly nowMs: number
  readonly nextSeqStart: number
  readonly config: ResolvedEchoConfig
}

export interface StepHotDeskOutput {
  readonly nextSeats: readonly EchoHotSeat[]
  readonly newReceipts: readonly EchoReceipt[]
  readonly nextSeq: number
}

function compareCandidates(
  a: { trace: EchoFoldedTrace; pins: EchoPinEvaluation },
  b: { trace: EchoFoldedTrace; pins: EchoPinEvaluation },
  currentCourse: string,
): number {
  const aPref = a.trace.act === 'explicit_preference' && a.trace.locus.course === currentCourse ? 1 : 0
  const bPref = b.trace.act === 'explicit_preference' && b.trace.locus.course === currentCourse ? 1 : 0
  if (aPref !== bPref) return bPref - aPref

  const aSame = a.trace.locus.course === currentCourse ? 1 : 0
  const bSame = b.trace.locus.course === currentCourse ? 1 : 0
  if (aSame !== bSame) return bSame - aSame

  if (a.trace.strength !== b.trace.strength) return b.trace.strength - a.trace.strength
  if (a.pins.normalizedBm25 !== b.pins.normalizedBm25) {
    return b.pins.normalizedBm25 - a.pins.normalizedBm25
  }
  return a.trace.id.localeCompare(b.trace.id)
}

export function stepHotDesk(input: StepHotDeskInput): StepHotDeskOutput {
  const {
    sessionId,
    currentCourse,
    queryText,
    queryAnchors,
    candidates,
    tracesById,
    currentSeats,
    corpusStats,
    turn,
    nowMs,
    config,
  } = input

  let seq = input.nextSeqStart
  const ts = new Date(nowMs).toISOString()
  const newReceipts: EchoReceipt[] = []
  const querySet = new Set(queryAnchors)
  const queryExactIds = extractExactStudioIds(queryText)

  // 1. Update sticky missStreak on existing HOT seats & evict expired / forgotten / out-of-scope seats
  let seats: EchoHotSeat[] = []
  for (const seat of currentSeats) {
    const trace = tracesById.get(seat.traceId)
    if (!trace || trace.forgotten) {
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: 'EVICT',
        traceId: seat.traceId,
        reason: 'Trace forgotten or missing',
      })
      continue
    }
    // Enforce strict course fence if mode switched to 'course-only'
    if (config.mode === 'course-only' && trace.locus.course !== currentCourse) {
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: 'EVICT',
        traceId: seat.traceId,
        reason: 'Evicted by course-only fence',
      })
      continue
    }

    const standingCoursePref =
      trace.act === 'explicit_preference' &&
      (trace.locus.course === currentCourse ||
        (config.mode === 'full' && trace.locus.course === '__global__'))
    const hit = standingCoursePref || trace.anchors.some((a) => querySet.has(a))
    const nextMiss = hit ? 0 : seat.missStreak + 1

    if (nextMiss >= config.stickyMissTurns) {
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: 'EVICT',
        traceId: seat.traceId,
        reason: `Sticky missStreak reached ${nextMiss} >= ${config.stickyMissTurns}`,
      })
      continue
    }

    seats.push({
      ...seat,
      strength: trace.strength,
      missStreak: nextMiss,
    })
  }

  // 2. Score and filter eligible candidates through Pins 1..3
  const evaluated: Array<{ trace: EchoFoldedTrace; pins: EchoPinEvaluation }> = []
  for (const candidate of candidates) {
    if (candidate.forgotten) continue
    const bm25 = computeNormalizedBm25(
      queryAnchors,
      candidate.anchors,
      corpusStats,
      config.bm25K1,
      config.bm25B,
    )
    const pins = evaluatePins({
      candidate,
      queryAnchors,
      queryExactIds,
      currentCourse,
      nowMs,
      currentSeats: seats,
      normalizedBm25: bm25,
      config,
    })
    if (pins.pin1Anchors && pins.pin2Scope && pins.pin3Vitality) {
      evaluated.push({ trace: candidate, pins })
    }
  }

  evaluated.sort((a, b) => compareCandidates(a, b, currentCourse))

  // 3. Admit top candidates into free HOT seats (respecting maxPerPacket diversity & maxHotSeats)
  const packetCounts = new Map<string, number>()
  for (const s of seats) {
    const t = tracesById.get(s.traceId)
    const grp = t?.locus.packetId ?? t?.locus.sessionId ?? s.traceId
    packetCounts.set(grp, (packetCounts.get(grp) ?? 0) + 1)
  }

  for (const { trace, pins } of evaluated) {
    if (seats.some((s) => s.traceId === trace.id)) continue
    const isExplicitPref = trace.act === 'explicit_preference'
    const grp = trace.locus.packetId ?? trace.locus.sessionId ?? trace.id
    if (!isExplicitPref && (packetCounts.get(grp) ?? 0) >= config.maxPerPacket) continue

    if (seats.length < config.maxHotSeats) {
      seats.push({
        traceId: trace.id,
        course: trace.locus.course,
        act: trace.act,
        strength: trace.strength,
        admittedAtTurn: turn,
        missStreak: 0,
      })
      packetCounts.set(grp, (packetCounts.get(grp) ?? 0) + 1)
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: 'ADMIT',
        traceId: trace.id,
        pins,
        reason:
          trace.act === 'explicit_preference' && trace.locus.course === currentCourse
            ? 'Standing course preference admitted'
            : `Admitted (${pins.matchedAnchors.length} anchors, r=${pins.normalizedBm25})`,
      })
      continue
    }

    // Displace the weakest / most-decayed eligible incumbent (missStreak > 0) fairly
    let victimIdx = -1
    for (let i = 0; i < seats.length; i++) {
      const s = seats[i]!
      const eligible =
        s.missStreak > 0 &&
        ((trace.locus.course === currentCourse && s.course !== currentCourse) ||
          ((trace.locus.course === currentCourse) === (s.course === currentCourse) &&
            trace.strength > s.strength))
      if (!eligible) continue
      if (victimIdx < 0) {
        victimIdx = i
        continue
      }
      const cur = seats[victimIdx]!
      const sCross = s.course !== currentCourse ? 1 : 0
      const curCross = cur.course !== currentCourse ? 1 : 0
      if (sCross !== curCross) {
        if (sCross > curCross) victimIdx = i
        continue
      }
      if (s.strength !== cur.strength) {
        if (s.strength < cur.strength) victimIdx = i
        continue
      }
      if (s.missStreak !== cur.missStreak) {
        if (s.missStreak > cur.missStreak) victimIdx = i
        continue
      }
      if (s.traceId.localeCompare(cur.traceId) < 0) {
        victimIdx = i
      }
    }
    if (victimIdx >= 0) {
      const victim = seats[victimIdx]!
      seats.splice(victimIdx, 1)
      const victimTrace = tracesById.get(victim.traceId)
      const victimGrp = victimTrace?.locus.packetId ?? victimTrace?.locus.sessionId ?? victim.traceId
      packetCounts.set(victimGrp, Math.max(0, (packetCounts.get(victimGrp) ?? 1) - 1))
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: 'EVICT',
        traceId: victim.traceId,
        reason: `Displaced by stronger candidate ${trace.id}`,
      })
      seats.push({
        traceId: trace.id,
        course: trace.locus.course,
        act: trace.act,
        strength: trace.strength,
        admittedAtTurn: turn,
        missStreak: 0,
      })
      packetCounts.set(grp, (packetCounts.get(grp) ?? 0) + 1)
      newReceipts.push({
        seq: ++seq,
        ts,
        sessionId,
        course: currentCourse,
        turn,
        transition: 'ADMIT',
        traceId: trace.id,
        pins,
        reason: `Displaced decaying seat ${victim.traceId}`,
      })
    }
  }

  // Canonical sort by traceId ASC for byte-stable rendering
  seats.sort((a, b) => a.traceId.localeCompare(b.traceId))

  return { nextSeats: seats, newReceipts, nextSeq: seq }
}

/**
 * Render the compact `[dsh-echo]` transient tip block (`<= maxHotTokens`, zero floats/timestamps).
 * Traces are sorted ascending by `traceId` for byte-stable KV-cache behavior.
 */
export function renderTransientTip(
  hotTraces: readonly EchoFoldedTrace[],
  maxHotTokens: number = DEFAULT_ECHO_PARAMS.maxHotTokens,
): { readonly text: string; readonly estimatedTokens: number } {
  if (hotTraces.length === 0) return { text: '', estimatedTokens: 0 }

  const sorted = [...hotTraces].sort((a, b) => a.id.localeCompare(b.id))
  const maxChars = Math.max(200, Math.floor(maxHotTokens * 3.5))
  const header = '[dsh-echo | course craft preferences]'
  const lines: string[] = [header]
  let charCount = header.length

  for (const t of sorted) {
    const tag =
      t.act === 'explicit_preference'
        ? 'pref'
        : t.act === 'approved_principle'
          ? 'review'
          : 'canon'
    const line = `- (${tag} · ${t.id}) ${t.verbatim}`
    if (charCount + 1 + line.length > maxChars) break
    lines.push(line)
    charCount += 1 + line.length
  }

  if (lines.length === 1) return { text: '', estimatedTokens: 0 }
  const text = lines.join('\n')
  return {
    text,
    estimatedTokens: Math.ceil(text.length / 3.5),
  }
}
