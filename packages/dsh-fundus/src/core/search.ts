export interface SanitizedFtsQuery {
  readonly andExpr: string
  readonly orExpr: string
  readonly tokens: string[]
}

/** Minimum token length for compound / mid-word substring fallback (LIKE). */
export const MIN_SUBSTRING_TOKEN_LEN = 4

export function sanitizeFts5Query(raw: string): SanitizedFtsQuery {
  const tokens: string[] = []
  const re = /[\p{L}\p{N}]{2,}|[0-9]/gu
  let m: RegExpExecArray | null
  while ((m = re.exec(raw)) !== null) {
    const tok = m[0]
    if (tok.length === 1 && !/[0-9]/.test(tok)) continue
    tokens.push(tok)
    if (tokens.length >= 12) break
  }

  const quoted = tokens.map((t) => `"${t.replace(/"/g, '""')}"*`)
  return {
    tokens,
    andExpr: quoted.join(' AND '),
    orExpr: quoted.join(' OR '),
  }
}

export function isBrowseQuery(query: string): boolean {
  const q = query.trim()
  return q === '' || q === '*'
}

/** Tokens long enough to justify a mid-compound substring (LIKE) pass. */
export function substringFallbackTokens(tokens: readonly string[]): string[] {
  return tokens.filter((t) => t.length >= MIN_SUBSTRING_TOKEN_LEN)
}

/** Escape `%`, `_`, and `\` for use inside `LIKE … ESCAPE '\'`. */
export function escapeLikePattern(raw: string): string {
  return raw.replace(/[\\%_]/g, (ch) => `\\${ch}`)
}

/** Build a case-insensitive contains pattern: `%token%` (escaped). */
export function likeContainsPattern(token: string): string {
  return `%${escapeLikePattern(token.toLowerCase())}%`
}
