export interface SanitizedFtsQuery {
  readonly andExpr: string
  readonly orExpr: string
  readonly tokens: string[]
}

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
