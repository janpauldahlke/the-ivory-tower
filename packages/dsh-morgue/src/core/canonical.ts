/**
 * Deterministic canonical JSON serialization, SHA-256 hashing, and PII-safe
 * scalar sanitization for `dsh-morgue` (`ledger.jsonl`).
 */
import { createHash } from 'node:crypto'
import { basename, resolve } from 'node:path'
import type {
  ColophonPolicy,
  MorgueAction,
  MorgueCausalRef,
  MorgueScalar,
} from '../shared/types.ts'

const SECRET_PATTERNS: readonly RegExp[] = [
  /\bsk-[A-Za-z0-9_-]{12,}\b/g,
  /\bBearer\s+[A-Za-z0-9._~+/=-]{8,}/gi,
  /\b(?:api[_-]?key|token|secret|password)\s*[:=]\s*["']?[^\s"',;]{6,}/gi,
]

const MAX_SCALAR_STR_LEN = 240
/** CSV block/proposal ID lists need room for packets with >60 blocks (P2-6). */
const MAX_CSV_ID_LIST_LEN = 4096
const CSV_ID_LIST_KEYS = new Set([
  'humanBlockIds',
  'agentBlockIds',
  'committedBlockIds',
  'removedBlockIds',
  'acceptedProposalIds',
])
const MAX_PAYLOAD_KEYS = 32

function escapeJsonlSeparators(jsonStr: string): string {
  return jsonStr.replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
}

/**
 * Deterministic canonical JSON serializer:
 * - Object keys sorted lexicographically by UTF-16 code units.
 * - `undefined` object properties omitted prior to comma emission.
 * - Non-finite numbers (`NaN`, `±Infinity`) normalized to `null`.
 * - Escapes U+2028 / U+2029 so every JSON output is guaranteed single-line JSONL safe.
 */
export function canonicalJson(value: unknown): string {
  if (value === null || value === undefined) {
    return 'null'
  }
  if (typeof value === 'boolean') {
    return value ? 'true' : 'false'
  }
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return 'null'
    // Normalize -0 to 0
    return Object.is(value, -0) ? '0' : JSON.stringify(value)
  }
  if (typeof value === 'string') {
    return escapeJsonlSeparators(JSON.stringify(value))
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => canonicalJson(item === undefined ? null : item))
    return `[${items.join(',')}]`
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>
    const keys = Object.keys(obj)
      .filter((k) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype' && obj[k] !== undefined)
      .sort()
    const pairs: string[] = []
    for (const k of keys) {
      pairs.push(`${escapeJsonlSeparators(JSON.stringify(k))}:${canonicalJson(obj[k])}`)
    }
    return `{${pairs.join(',')}}`
  }
  return 'null'
}

export function sha256Hex(input: string | Uint8Array): string {
  return createHash('sha256').update(input).digest('hex')
}

export function computeEntrySha256(prevSha256: string, action: MorgueAction): string {
  return sha256Hex(`${prevSha256}\n${canonicalJson(action)}`)
}

export function sanitizeStringToken(raw: string, maxLen = MAX_SCALAR_STR_LEN): string {
  let clean = raw.replace(/[\x00-\x1F\x7F]/g, ' ').trim()
  for (const re of SECRET_PATTERNS) {
    clean = clean.replace(re, '[REDACTED]')
  }
  if (clean.length > maxLen) {
    clean = `${clean.slice(0, maxLen - 1)}…`
  }
  return clean
}

/**
 * Extracts a clean course folder identifier (`basename(cwd)`) so OS home paths
 * (e.g. `/Users/<real-name>/...`) never leak into compliance certificates.
 */
export function sanitizeCourseSlug(cwd: string | undefined | null): string {
  if (!cwd || typeof cwd !== 'string' || !cwd.trim()) return 'course'
  const resolved = resolve(cwd.trim())
  const leaf = basename(resolved).replace(/[\x00-\x1F\x7F]/g, '').trim()
  return leaf ? leaf.slice(0, 80) : 'course'
}

export function sanitizeFilenameOnly(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return 'attachment'
  const leaf = raw.replace(/^.*[/\\]/, '').trim()
  const clean = sanitizeStringToken(leaf, 120)
  return clean || 'attachment'
}

export function sanitizeCausalRef(
  cwd: string,
  raw?: Partial<MorgueCausalRef>,
): MorgueCausalRef {
  const course =
    typeof raw?.course === 'string' && raw.course.trim()
      ? sanitizeStringToken(raw.course.replace(/^.*[/\\]/, ''), 80) || sanitizeCourseSlug(cwd)
      : sanitizeCourseSlug(cwd)

  const out: Record<string, string | number> = { course }

  const strFields = [
    'sessionId',
    'packetId',
    'sheetId',
    'blockId',
    'proposalId',
    'annotationId',
    'sourceId',
    'missionId',
  ] as const

  for (const key of strFields) {
    const val = raw?.[key]
    if (typeof val === 'string' && val.trim()) {
      out[key] = sanitizeStringToken(val, 96)
    }
  }

  if (typeof raw?.turn === 'number' && Number.isInteger(raw.turn) && raw.turn >= 0) {
    out.turn = raw.turn
  }
  if (typeof raw?.rev === 'number' && Number.isInteger(raw.rev) && raw.rev >= 0) {
    out.rev = raw.rev
  }

  return Object.freeze(out) as unknown as MorgueCausalRef
}

export function sanitizeScalarPayload(
  raw: Readonly<Record<string, unknown>> | undefined,
): Readonly<Record<string, MorgueScalar>> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return Object.freeze({})
  }
  const out: Record<string, MorgueScalar> = {}
  const keys = Object.keys(raw)
    .filter((k) => k !== '__proto__' && k !== 'constructor' && k !== 'prototype')
    .sort()
    .slice(0, MAX_PAYLOAD_KEYS)

  for (const k of keys) {
    const safeKey = k.replace(/[\x00-\x1F\x7F]/g, '').trim().slice(0, 64)
    if (!safeKey) continue
    const v = raw[k]
    if (v === undefined) continue
    if (v === null || typeof v === 'boolean') {
      out[safeKey] = v
    } else if (typeof v === 'number') {
      out[safeKey] = Number.isFinite(v) ? (Object.is(v, -0) ? 0 : v) : null
    } else if (typeof v === 'string') {
      out[safeKey] =
        safeKey === 'filename'
          ? sanitizeFilenameOnly(v)
          : sanitizeStringToken(
              v,
              CSV_ID_LIST_KEYS.has(safeKey) ? MAX_CSV_ID_LIST_LEN : MAX_SCALAR_STR_LEN,
            )
    }
  }
  return Object.freeze(out)
}

export function normalizeColophonPolicy(raw: unknown): ColophonPolicy {
  if (raw === 'eu-ai-reviewed') return 'eu-ai-reviewed'
  if (raw === 'eu-ai-draft') return 'eu-ai-draft'
  if (raw === false || raw === null || raw === undefined || raw === '' || raw === 'off') {
    return 'off'
  }
  return 'custom'
}
