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
  // Strip leading Markdown blockquote `>` and MediaWiki `: ` indent markers per line
  // (including already whitespace-collapsed legacy `canonical_body` tokens like `' :Männer'`)
  s = s.replace(/^[ \t]*[:>]+[ \t]?/gm, '')
  s = s.replace(/(^|\s):+(?=[A-Za-zÄÖÜäöüß0-9"„'([«‹*])/g, '$1')
  // Strip Markdown ATX headings & MediaWiki `==` wrappers
  s = s.replace(/^[ \t]*#{1,6}[ \t]+/gm, '').replace(/={2,}/g, ' ')
  // Unwrap MediaWiki `[[target|label]]` and Markdown `[label](url)` links (leaves `[...]` intact)
  s = s.replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
  s = s.replace(/\[([^\]]+)\]\([^)\n]+\)/g, '$1')
  // Strip MediaWiki `'''`/`''` and Markdown `**`/`*`/`_` emphasis symmetrically with `galleyInlinesToText()`
  s = s.replace(/'{2,5}|\*\*/g, '')
  s = s.replace(/(^|[\s([{>"'])__(?=\S)([^_\n]+?\S)__(?=[\s)\]}.,;:!?"']|$)/g, '$1$2')
  s = s.replace(/(^|[\s([{>"'])(\*|_)(?=\S)([^*\n]+?\S)\2(?=[\s)\]}.,;:!?"']|$)/g, '$1$3')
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
  lookupPassage(passageId: string): {
    source_id?: string
    canonical_body: string
    quote_sha256: string
  } | null
  lookupSourceBodies(sourceId: string): string | null
}

const MULTI_PASSAGE_TIP =
  ' Tip: when quoting across multiple consecutive passages, you may reference the parent src-... ID and omit quoteSha256.'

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
  let parentSourceId: string | undefined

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
    expectedBody = canonicalizeQuote(row.canonical_body)
    expectedSha = row.quote_sha256
    parentSourceId = row.source_id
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
    expectedBody = canonicalizeQuote(joined)
  }

  // Didactic adaptation: confirm the Fundus source/passage exists, skip verbatim indexOf.
  if (input.provenance.mode === 'adapted') {
    return {
      ok: true,
      code: 'VERIFIED_ADAPTED',
      sourceId,
      canonicalSha256: actualHash,
      expectedSha256: expectedSha,
    }
  }

  const reCanonExpectedSha = sourceId.startsWith('pas-') ? computeQuoteSha256(expectedBody) : undefined
  const provHash = input.provenance.quoteSha256
  const hashMismatchMessage =
    `quoteSha256 mismatch for ${sourceId}: computedQuoteSha256="${actualHash}" does not match stored passage hash (pass provenance: { passageId: "${sourceId}" } to hydrate the exact verbatim passage from Fundus, or omit quoteSha256 to verify verbatim text against ${sourceId}).` +
    MULTI_PASSAGE_TIP

  if (
    sourceId.startsWith('pas-') &&
    (actualHash === expectedSha || (reCanonExpectedSha !== undefined && actualHash === reCanonExpectedSha))
  ) {
    if (
      provHash === undefined ||
      provHash === expectedSha ||
      provHash === reCanonExpectedSha ||
      provHash === actualHash
    ) {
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

  const checkExcerptSegmentsAgainst = (
    candidate: string,
    haystack: string,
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
      const idx = haystack.indexOf(part, searchFrom)
      if (idx < 0) {
        const preview = part.length > 48 ? `${part.slice(0, 48)}…` : part
        return {
          ok: false,
          message: `Quoted text diverges from verbatim archive source (segment not found: "${preview}").${MULTI_PASSAGE_TIP}`,
        }
      }
      searchFrom = idx + part.length
    }
    return { ok: true }
  }

  let segCheck = checkExcerptSegmentsAgainst(canon, expectedBody)
  let strippedHash: string | undefined
  if (!segCheck.ok && canon.length > 14 && canon.startsWith('"') && canon.endsWith('"')) {
    const unwrapped = canon.slice(1, -1).trim()
    const retry = checkExcerptSegmentsAgainst(unwrapped, expectedBody)
    if (retry.ok) {
      segCheck = retry
      strippedHash = computeQuoteSha256(unwrapped)
    }
  }

  // Multi-passage fallback (CR-003 §1.2): when `sourceId` is `pas-*` and the quote spans
  // consecutive passages under the same parent `src-*`, verify against the parent source body.
  if (!segCheck.ok && sourceId.startsWith('pas-') && parentSourceId) {
    const parentJoined = lookup.lookupSourceBodies(parentSourceId)
    if (parentJoined !== null) {
      const canonParent = canonicalizeQuote(parentJoined)
      let parentCheck = checkExcerptSegmentsAgainst(canon, canonParent)
      if (!parentCheck.ok && canon.length > 14 && canon.startsWith('"') && canon.endsWith('"')) {
        const unwrapped = canon.slice(1, -1).trim()
        const retryParent = checkExcerptSegmentsAgainst(unwrapped, canonParent)
        if (retryParent.ok) {
          parentCheck = retryParent
          strippedHash = computeQuoteSha256(unwrapped)
        }
      }
      if (parentCheck.ok) {
        segCheck = parentCheck
      }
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
    (expectedSha !== undefined && provHash === expectedSha) ||
    (reCanonExpectedSha !== undefined && provHash === reCanonExpectedSha)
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
