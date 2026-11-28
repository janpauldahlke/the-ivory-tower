import type {
  FundusQuoteVerification,
  GalleyInlineLike,
  SourceProvenanceLike,
} from '../shared/types.ts'
import { sha256Hex } from './blobs.ts'

const FUNDUS_ID_RE = /^(?:pas|src)-[0-9a-f]{12}$/

export function canonicalizeQuote(raw: string): string {
  let s = raw.normalize('NFKC')
  s = s.replace(/\r\n/g, '\n').replace(/\r/g, '\n')
  s = s.replace(/^[ \t]*>[ \t]?/gm, '')
  s = s.replace(/[\u201C\u201D\u201E\u201F\u00AB\u00BB\u2039\u203A]/g, '"')
  s = s.replace(/[\u2018\u2019\u201A\u201B]/g, "'")
  s = s.replace(/[\u2010\u2011\u2012\u2013\u2014\u2212]/g, '-')
  s = s.replace(/\[\u2026\]/g, '[...]')
  s = s.replace(/\u2026/g, '...')
  s = s.replace(/[\s\u00A0]+/g, ' ').trim()
  return s
}

export function computeQuoteSha256(raw: string): string {
  return sha256Hex(Buffer.from(canonicalizeQuote(raw), 'utf8'))
}

export function galleyInlinesToText(nodes: readonly GalleyInlineLike[] | undefined): string {
  if (!nodes?.length) return ''
  let out = ''
  for (const node of nodes) {
    switch (node.t) {
      case 'text':
      case 'code':
      case 'math':
        out += node.v
        break
      case 'strong':
      case 'emph':
        out += galleyInlinesToText(node.c)
        break
      case 'cloze':
        out += '[...]'
        break
      case 'newline':
        out += '\n'
        break
      default:
        break
    }
  }
  return out
}

export interface QuoteLookup {
  lookupPassage(passageId: string): { canonical_body: string; quote_sha256: string } | null
  lookupSourceBodies(sourceId: string): string | null
}

export function verifyQuote(
  input: { text: string; provenance: SourceProvenanceLike },
  lookup: QuoteLookup,
): FundusQuoteVerification {
  const sourceId = String(input.provenance.sourceId ?? '').trim()
  const canon = canonicalizeQuote(input.text)
  const actualHash = computeQuoteSha256(canon)

  if (!FUNDUS_ID_RE.test(sourceId)) {
    return { ok: true, code: 'NON_FUNDUS_ID', sourceId, canonicalSha256: actualHash }
  }

  let expectedBody: string
  let expectedSha: string | undefined

  if (sourceId.startsWith('pas-')) {
    const row = lookup.lookupPassage(sourceId)
    if (!row) {
      return {
        ok: false,
        code: 'FUNDUS_UNKNOWN_SOURCE',
        sourceId,
        canonicalSha256: actualHash,
        message: `Unknown fundus passage ${sourceId}`,
      }
    }
    expectedBody = row.canonical_body
    expectedSha = row.quote_sha256
  } else {
    const joined = lookup.lookupSourceBodies(sourceId)
    if (joined === null) {
      return {
        ok: false,
        code: 'FUNDUS_UNKNOWN_SOURCE',
        sourceId,
        canonicalSha256: actualHash,
        message: `Unknown fundus source ${sourceId}`,
      }
    }
    expectedBody = joined
  }

  const provHash = input.provenance.quoteSha256
  const hashMismatchMessage = `quoteSha256 mismatch for ${sourceId}: computedQuoteSha256="${actualHash}" (either set provenance.quoteSha256 to "${actualHash}" or omit quoteSha256 to verify verbatim text against ${sourceId})`

  if (sourceId.startsWith('pas-') && actualHash === expectedSha) {
    if (provHash === undefined || provHash === expectedSha || provHash === actualHash) {
      return {
        ok: true,
        code: 'VERIFIED_EXACT',
        sourceId,
        canonicalSha256: actualHash,
        expectedSha256: expectedSha,
      }
    }
    return {
      ok: false,
      code: 'FUNDUS_HASH_MISMATCH',
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha,
      message: hashMismatchMessage,
    }
  }

  const checkExcerptSegments = (
    candidate: string,
  ): { ok: true } | { ok: false; message: string } => {
    const parts = candidate.split(/\s*\[\.{3}\]\s*/g).filter((p) => p.length > 0)
    if (parts.length === 0 || parts.some((p) => p.length < 12)) {
      return {
        ok: false,
        message: 'Quoted text diverges from verbatim archive source (segment too short or empty)',
      }
    }
    let searchFrom = 0
    for (const part of parts) {
      const idx = expectedBody.indexOf(part, searchFrom)
      if (idx < 0) {
        const preview = part.length > 48 ? `${part.slice(0, 48)}…` : part
        return {
          ok: false,
          message: `Quoted text diverges from verbatim archive source (segment not found: "${preview}")`,
        }
      }
      searchFrom = idx + part.length
    }
    return { ok: true }
  }

  let segCheck = checkExcerptSegments(canon)
  let strippedHash: string | undefined
  if (!segCheck.ok && canon.length > 14 && canon.startsWith('"') && canon.endsWith('"')) {
    const unwrapped = canon.slice(1, -1).trim()
    const retry = checkExcerptSegments(unwrapped)
    if (retry.ok) {
      segCheck = retry
      strippedHash = computeQuoteSha256(unwrapped)
    }
  }

  if (!segCheck.ok) {
    return {
      ok: false,
      code: 'FUNDUS_QUOTE_DRIFT',
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha,
      message: segCheck.message,
    }
  }

  if (
    provHash === undefined ||
    provHash === actualHash ||
    (strippedHash !== undefined && provHash === strippedHash) ||
    (expectedSha !== undefined && provHash === expectedSha)
  ) {
    return {
      ok: true,
      code: 'VERIFIED_EXCERPT',
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha,
    }
  }

  return {
    ok: false,
    code: 'FUNDUS_HASH_MISMATCH',
    sourceId,
    canonicalSha256: actualHash,
    expectedSha256: expectedSha,
    message: hashMismatchMessage,
  }
}
