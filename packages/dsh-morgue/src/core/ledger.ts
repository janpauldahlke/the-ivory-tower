/**
 * Tamper-evident append-only `ledger.jsonl` store & SHA-256 chain verifier.
 *
 * Security invariants:
 * - Strict path containment on `cwd` (rejects NUL bytes, root `/`, system/SSH dirs).
 * - Rejects symlinks on `.dsh`, `.dsh/morgue`, and `ledger.jsonl` via `lstatSync`.
 * - Append-only UTF-8 JSONL (`0o600` file, `0o700` vault dir) — iCloud/Dropbox safe,
 *   zero SQLite `.wal`/`.shm` lockfile hazards inside `~/Documents/IvoryTower/Courses/`.
 */
import {
  appendFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  statSync,
} from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import {
  GENESIS_HASH,
  MORGUE_ACTION_TYPES,
  type LedgerChainVerification,
  type MorgueAction,
  type MorgueActionDraft,
  type MorgueActionType,
  type MorgueActor,
  type MorgueEnvelope,
} from '../shared/types.ts'
import {
  canonicalJson,
  computeEntrySha256,
  sanitizeCausalRef,
  sanitizeScalarPayload,
} from './canonical.ts'

const VALID_ACTION_TYPES = new Set<string>(MORGUE_ACTION_TYPES)
const VALID_ACTORS = new Set<string>(['human', 'agent', 'system'])
const SHA256_HEX_RE = /^[0-9a-f]{64}$/

const FORBIDDEN_SYSTEM_PREFIXES = [
  '/etc',
  '/proc',
  '/sys',
  '/dev',
  '/boot',
  '/root',
  '/sbin',
  '/bin',
  '/usr',
  '/lib',
  '/lib64',
]

export type SafeMorguePathResult =
  | {
      readonly ok: true
      readonly cwd: string
      readonly morgueDir: string
      readonly ledgerPath: string
    }
  | {
      readonly ok: false
      readonly code: string
      readonly message: string
    }

function isWithinDir(candidate: string, parent: string): boolean {
  const normParent = resolve(parent)
  const normCandidate = resolve(candidate)
  return normCandidate === normParent || normCandidate.startsWith(normParent + sep)
}

function checkNoSymlink(targetPath: string): string | null {
  if (!existsSync(targetPath)) return null
  try {
    const st = lstatSync(targetPath)
    if (st.isSymbolicLink()) {
      return `Refusing symbolic link in compliance vault path: ${targetPath}`
    }
    return null
  } catch (err) {
    return err instanceof Error ? err.message : String(err)
  }
}

export function resolveSafeMorgueCwd(
  rawCwd: string | undefined | null,
  opts?: {
    readonly mustExistDir?: boolean
    readonly allowedRoots?: readonly string[]
  },
): SafeMorguePathResult {
  if (typeof rawCwd !== 'string' || !rawCwd.trim()) {
    return {
      ok: false,
      code: 'MORGUE_INVALID_CWD',
      message: 'Course working directory (cwd) is required.',
    }
  }
  if (rawCwd.includes('\0')) {
    return {
      ok: false,
      code: 'MORGUE_INVALID_CWD',
      message: 'Invalid NUL byte in cwd.',
    }
  }

  const cwd = resolve(rawCwd.trim())
  if (cwd === '/' || /^[A-Za-z]:\\?$/.test(cwd)) {
    return {
      ok: false,
      code: 'MORGUE_FORBIDDEN_CWD',
      message: 'Filesystem root is not a valid Course directory.',
    }
  }

  for (const sysPrefix of FORBIDDEN_SYSTEM_PREFIXES) {
    if (cwd === sysPrefix || cwd.startsWith(`${sysPrefix}/`)) {
      return {
        ok: false,
        code: 'MORGUE_FORBIDDEN_CWD',
        message: `System directory is forbidden for compliance vault: ${sysPrefix}`,
      }
    }
  }

  try {
    const home = homedir()
    if (home) {
      for (const dotSecret of ['.ssh', '.gnupg', '.aws', '.kube']) {
        const secretDir = join(home, dotSecret)
        if (isWithinDir(cwd, secretDir)) {
          return {
            ok: false,
            code: 'MORGUE_FORBIDDEN_CWD',
            message: `Sensitive user directory is forbidden: ~/${dotSecret}`,
          }
        }
      }
    }
  } catch {
    /* ignore missing homedir in hermetic sandboxes */
  }

  if (opts?.allowedRoots && opts.allowedRoots.length > 0) {
    const allowed = opts.allowedRoots.some((root) => root && isWithinDir(cwd, root))
    if (!allowed) {
      return {
        ok: false,
        code: 'MORGUE_CWD_OUTSIDE_ALLOWED_ROOTS',
        message: 'Requested cwd is outside allowed Studio workspace roots.',
      }
    }
  }

  if (opts?.mustExistDir) {
    if (!existsSync(cwd)) {
      return {
        ok: false,
        code: 'MORGUE_CWD_NOT_FOUND',
        message: 'Requested Course directory does not exist.',
      }
    }
    try {
      const st = statSync(cwd)
      if (!st.isDirectory()) {
        return {
          ok: false,
          code: 'MORGUE_INVALID_CWD',
          message: 'Requested cwd is not a directory.',
        }
      }
    } catch {
      return {
        ok: false,
        code: 'MORGUE_INVALID_CWD',
        message: 'Unable to stat requested Course directory.',
      }
    }
  }

  const dshDir = join(cwd, '.dsh')
  const morgueDir = join(dshDir, 'morgue')
  const ledgerPath = join(morgueDir, 'ledger.jsonl')

  for (const p of [cwd, dshDir, morgueDir, ledgerPath]) {
    const symErr = checkNoSymlink(p)
    if (symErr) {
      return {
        ok: false,
        code: 'MORGUE_SYMLINK_REJECTED',
        message: symErr,
      }
    }
  }

  return { ok: true, cwd, morgueDir, ledgerPath }
}

function isPlainRecord(v: unknown): v is Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return false
  const proto = Object.getPrototypeOf(v)
  return proto === Object.prototype || proto === null
}

function validateEnvelopeShape(raw: unknown): { ok: true; envelope: MorgueEnvelope } | { ok: false; reason: string } {
  if (!isPlainRecord(raw)) {
    return { ok: false, reason: 'Envelope is not a JSON object.' }
  }
  const { action, prevSha256, entrySha256 } = raw
  if (typeof prevSha256 !== 'string' || (prevSha256 !== GENESIS_HASH && !SHA256_HEX_RE.test(prevSha256))) {
    return { ok: false, reason: 'Invalid prevSha256 digest format.' }
  }
  if (typeof entrySha256 !== 'string' || !SHA256_HEX_RE.test(entrySha256)) {
    return { ok: false, reason: 'Invalid entrySha256 digest format.' }
  }
  if (!isPlainRecord(action)) {
    return { ok: false, reason: 'Envelope action is missing or not an object.' }
  }
  if (typeof action.seq !== 'number' || !Number.isInteger(action.seq) || action.seq < 1) {
    return { ok: false, reason: `Invalid action.seq: ${String(action.seq)}` }
  }
  if (typeof action.ts !== 'string' || !action.ts.trim()) {
    return { ok: false, reason: 'Invalid action.ts timestamp.' }
  }
  if (typeof action.type !== 'string' || !VALID_ACTION_TYPES.has(action.type)) {
    return { ok: false, reason: `Unknown action.type: ${String(action.type)}` }
  }
  if (typeof action.actor !== 'string' || !VALID_ACTORS.has(action.actor)) {
    return { ok: false, reason: `Invalid action.actor: ${String(action.actor)}` }
  }
  if (!isPlainRecord(action.ref) || typeof action.ref.course !== 'string' || !action.ref.course.trim()) {
    return { ok: false, reason: 'Invalid action.ref (course string required).' }
  }
  if (!isPlainRecord(action.payload)) {
    return { ok: false, reason: 'Invalid action.payload (object required).' }
  }
  for (const [k, v] of Object.entries(action.payload)) {
    if (k === '__proto__' || k === 'constructor' || k === 'prototype') {
      return { ok: false, reason: `Forbidden payload key: ${k}` }
    }
    if (v !== null && typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean') {
      return { ok: false, reason: `Non-scalar payload value at key "${k}".` }
    }
    if (typeof v === 'number' && !Number.isFinite(v)) {
      return { ok: false, reason: `Non-finite number at key "${k}".` }
    }
  }

  return {
    ok: true,
    envelope: raw as unknown as MorgueEnvelope,
  }
}

export function verifyLedgerChain(envelopes: readonly MorgueEnvelope[]): LedgerChainVerification {
  let expectedSeq = 1
  let expectedPrev = GENESIS_HASH

  for (let i = 0; i < envelopes.length; i += 1) {
    const candidate = envelopes[i]
    const shape = validateEnvelopeShape(candidate)
    if (!shape.ok) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: shape.reason,
      }
    }

    const env = shape.envelope
    if (env.action.seq !== expectedSeq) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: `Sequence gap or reorder: expected seq=${expectedSeq}, got seq=${env.action.seq}.`,
      }
    }

    if (env.prevSha256 !== expectedPrev) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: `prevSha256 mismatch at seq=${expectedSeq}: expected ${expectedPrev}, got ${env.prevSha256}.`,
      }
    }

    const recomputed = computeEntrySha256(env.prevSha256, env.action)
    if (recomputed !== env.entrySha256) {
      return {
        ok: false,
        entryCount: envelopes.length,
        brokenAtSeq: expectedSeq,
        reason: `entrySha256 mismatch at seq=${expectedSeq}: action or hash was modified.`,
      }
    }

    expectedPrev = env.entrySha256
    expectedSeq += 1
  }

  return {
    ok: true,
    entryCount: envelopes.length,
    headSha256: expectedPrev,
  }
}

export type ReadLedgerDiskResult =
  | {
      readonly ok: true
      readonly ledgerPath: string
      readonly envelopes: MorgueEnvelope[]
    }
  | {
      readonly ok: false
      readonly ledgerPath: string
      readonly entryCount: number
      readonly brokenAtSeq: number
      readonly reason: string
    }

export function readLedgerFromDisk(
  rawCwd: string,
  opts?: { readonly mustExistDir?: boolean; readonly allowedRoots?: readonly string[] },
): ReadLedgerDiskResult {
  const safe = resolveSafeMorgueCwd(rawCwd, opts)
  if (!safe.ok) {
    return {
      ok: false,
      ledgerPath: '',
      entryCount: 0,
      brokenAtSeq: 1,
      reason: `[${safe.code}] ${safe.message}`,
    }
  }

  if (!existsSync(safe.ledgerPath)) {
    return {
      ok: true,
      ledgerPath: safe.ledgerPath,
      envelopes: [],
    }
  }

  const rawText = readFileSync(safe.ledgerPath, 'utf8')
  if (!rawText.trim()) {
    return {
      ok: true,
      ledgerPath: safe.ledgerPath,
      envelopes: [],
    }
  }

  const rawLines = rawText.split('\n')
  // Drop single trailing empty string after final '\n'
  if (rawLines.length > 0 && rawLines[rawLines.length - 1] === '') {
    rawLines.pop()
  }

  const envelopes: MorgueEnvelope[] = []
  for (let idx = 0; idx < rawLines.length; idx += 1) {
    const line = rawLines[idx]!.replace(/\r$/, '')
    if (!line.trim()) {
      return {
        ok: false,
        ledgerPath: safe.ledgerPath,
        entryCount: rawLines.length,
        brokenAtSeq: idx + 1,
        reason: `Unexpected blank line in ledger.jsonl at line ${idx + 1}.`,
      }
    }
    let parsed: unknown
    try {
      parsed = JSON.parse(line)
    } catch {
      return {
        ok: false,
        ledgerPath: safe.ledgerPath,
        entryCount: rawLines.length,
        brokenAtSeq: idx + 1,
        reason: `Corrupted JSON in ledger.jsonl at line ${idx + 1}.`,
      }
    }
    const shape = validateEnvelopeShape(parsed)
    if (!shape.ok) {
      return {
        ok: false,
        ledgerPath: safe.ledgerPath,
        entryCount: rawLines.length,
        brokenAtSeq: idx + 1,
        reason: `Malformed ledger envelope at line ${idx + 1}: ${shape.reason}`,
      }
    }
    envelopes.push(shape.envelope)
  }

  return {
    ok: true,
    ledgerPath: safe.ledgerPath,
    envelopes,
  }
}

export function verifyCourseLedger(
  rawCwd: string,
  opts?: { readonly mustExistDir?: boolean; readonly allowedRoots?: readonly string[] },
): LedgerChainVerification {
  const loaded = readLedgerFromDisk(rawCwd, opts)
  if (!loaded.ok) {
    return {
      ok: false,
      entryCount: loaded.entryCount,
      brokenAtSeq: loaded.brokenAtSeq,
      reason: loaded.reason,
    }
  }
  return verifyLedgerChain(loaded.envelopes)
}

interface TailCacheEntry {
  size: number
  ino: number
  seq: number
  headSha256: string
}

const tailCacheByLedger = new Map<string, TailCacheEntry>()

export function appendAction(rawCwd: string, draft: MorgueActionDraft): MorgueEnvelope {
  const safe = resolveSafeMorgueCwd(rawCwd)
  if (!safe.ok) {
    throw new Error(`[${safe.code}] ${safe.message}`)
  }

  if (!VALID_ACTION_TYPES.has(draft.type)) {
    throw new Error(`[MORGUE_INVALID_ACTION] Unknown action type: ${String(draft.type)}`)
  }
  if (!VALID_ACTORS.has(draft.actor)) {
    throw new Error(`[MORGUE_INVALID_ACTOR] Invalid actor: ${String(draft.actor)}`)
  }

  mkdirSync(safe.morgueDir, { recursive: true, mode: 0o700 })

  // Re-verify no symlink was planted after mkdir
  const postSymErr =
    checkNoSymlink(join(safe.cwd, '.dsh')) ??
    checkNoSymlink(safe.morgueDir) ??
    checkNoSymlink(safe.ledgerPath)
  if (postSymErr) {
    throw new Error(`[MORGUE_SYMLINK_REJECTED] ${postSymErr}`)
  }

  let nextSeq = 1
  let prevSha256 = GENESIS_HASH

  if (existsSync(safe.ledgerPath)) {
    const st = statSync(safe.ledgerPath)
    const cached = tailCacheByLedger.get(safe.ledgerPath)
    if (cached && cached.size === st.size && cached.ino === st.ino && st.size > 0) {
      nextSeq = cached.seq + 1
      prevSha256 = cached.headSha256
    } else if (st.size > 0) {
      const loaded = readLedgerFromDisk(safe.cwd)
      if (!loaded.ok) {
        throw new Error(`[MORGUE_CHAIN_CORRUPT] Cannot append to corrupted ledger: ${loaded.reason}`)
      }
      const verified = verifyLedgerChain(loaded.envelopes)
      if (!verified.ok) {
        throw new Error(
          `[MORGUE_CHAIN_CORRUPT] Cannot append to tampered ledger at seq=${verified.brokenAtSeq}: ${verified.reason}`,
        )
      }
      nextSeq = verified.entryCount + 1
      prevSha256 = verified.headSha256
    }
  }

  const ts =
    typeof draft.ts === 'string' && draft.ts.trim() ? draft.ts.trim() : new Date().toISOString()

  const action: MorgueAction = Object.freeze({
    seq: nextSeq,
    ts,
    type: draft.type as MorgueActionType,
    actor: draft.actor as MorgueActor,
    ref: sanitizeCausalRef(safe.cwd, draft.ref),
    payload: sanitizeScalarPayload(draft.payload),
  })

  const entrySha256 = computeEntrySha256(prevSha256, action)
  const envelope: MorgueEnvelope = Object.freeze({
    action,
    prevSha256,
    entrySha256,
  })

  const line = `${canonicalJson(envelope)}\n`
  appendFileSync(safe.ledgerPath, line, { encoding: 'utf8', mode: 0o600 })

  const afterStat = statSync(safe.ledgerPath)
  if (tailCacheByLedger.size >= 128) {
    const firstKey = tailCacheByLedger.keys().next().value
    if (firstKey !== undefined) tailCacheByLedger.delete(firstKey)
  }
  tailCacheByLedger.set(safe.ledgerPath, {
    size: afterStat.size,
    ino: afterStat.ino,
    seq: nextSeq,
    headSha256: entrySha256,
  })

  return envelope
}
