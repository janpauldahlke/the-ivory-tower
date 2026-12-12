/**
 * dsh-fundus — pure, hermetic Human Library view-model helpers.
 * Zero Node or browser globals; safe to import in both core.mjs tests and client.js.
 */
import type { FundusSourceKind } from '../shared/types.ts'

export type LibraryTypeFilter = 'all' | 'documents' | 'web' | 'images'
export type LibrarySortKey = 'newest' | 'relevance' | 'title' | 'type' | 'length'
export type LibraryTagMode = 'and' | 'or'

export interface LibraryMatchedPassage {
  readonly id: string
  readonly locator: string
  readonly sectionHeading?: string
  readonly snippet: string
  readonly quoteSha256?: string
}

export interface LibraryItem {
  readonly kind: 'source' | 'media'
  readonly id: string
  readonly sourceId: string
  readonly sourceKind: FundusSourceKind
  readonly title: string
  readonly citation: string
  readonly author: string
  readonly publishedDate: string
  readonly license: string
  readonly originUrl: string
  readonly tags: readonly string[]
  readonly passageCount: number
  readonly byteLength: number
  readonly updatedAt: string
  readonly snippet: string
  readonly matchCount?: number
  readonly matchedPassages?: readonly LibraryMatchedPassage[]
  readonly mimeType?: string
  readonly widthPx?: number | null
  readonly heightPx?: number | null
  readonly caption?: string
  readonly attribution?: string
}

export interface TagFacet {
  readonly tag: string
  readonly count: number
}

export interface RawSearchHitForGrouping {
  readonly entryId: string
  readonly entryKind: string
  readonly sourceId: string
  readonly locator?: string
  readonly sectionHeading?: string
  readonly quoteSha256?: string
  readonly bodyOrSnippet?: string
  readonly rank?: number
}

export interface GroupedSourceMatches {
  readonly sourceId: string
  readonly matchCount: number
  readonly bestRank: number
  readonly topSnippet: string
  readonly matchedPassages: readonly LibraryMatchedPassage[]
}

const INTERNAL_HIDDEN_TAGS = new Set(['chat-attachment'])

export function classifySourceType(sourceKind: string): Exclude<LibraryTypeFilter, 'all'> {
  const k = String(sourceKind || '').toLowerCase()
  if (k === 'media') return 'images'
  if (k === 'web-mission') return 'web'
  return 'documents'
}

export function matchesTypeFilter(sourceKind: string, typeFilter: LibraryTypeFilter): boolean {
  if (typeFilter === 'all') return true
  return classifySourceType(sourceKind) === typeFilter
}

export function formatKindBadge(sourceKind: string, locale: 'en' | 'de' = 'en'): string {
  switch (String(sourceKind || '').toLowerCase()) {
    case 'pdf':
      return 'PDF'
    case 'docx':
      return 'DOCX'
    case 'odt':
      return 'ODT'
    case 'web-mission':
      return 'Web'
    case 'media':
      return locale === 'de' ? 'Bild' : 'Image'
    case 'markdown':
      return 'MD'
    case 'json-pack':
      return 'Pack'
    default:
      return locale === 'de' ? 'Text' : 'Note'
  }
}

/**
 * Clean markdown/wiki link noise and truncate cleanly at a word boundary
 * strictly for display previews (never mutates verbatim passage text or hashes).
 */
export function cleanDisplaySnippet(raw: string, maxChars = 200): string {
  if (!raw) return ''
  let text = String(raw)
    // Strip markdown images: ![alt](url)
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    // Strip wikipedia-style [img](/wiki/...) placeholders
    .replace(/\[img\]\([^)]*\)/gi, ' ')
    // Unwrap markdown links: [label](url) -> label
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    // Unwrap wiki links: [[target|label]] -> label, [[target]] -> target
    .replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1')
    .replace(/\[\[([^\]]+)\]\]/g, '$1')
    // Strip heading hashes & emphasis markers
    .replace(/(^|\s)#+\s+/g, '$1')
    .replace(/[*_`~]+/g, '')
    .replace(/\s+/g, ' ')
    .trim()

  if (text.length <= maxChars) return text
  const cut = text.slice(0, maxChars)
  const lastSpace = cut.lastIndexOf(' ')
  const trimmed = lastSpace >= Math.floor(maxChars * 0.55) ? cut.slice(0, lastSpace) : cut
  return `${trimmed.replace(/[,;:.\-–—]+$/, '').trim()}…`
}

export function formatHumanSize(bytes: number): string {
  const n = Number(bytes) || 0
  if (n <= 0) return ''
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`
  return `${(n / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * Strip legacy `course:` namespace prefix for clean domain-neutral display
 * while preserving the underlying tag string for filtering.
 */
export function formatTagLabel(tag: string): string {
  const clean = String(tag || '').trim()
  if (clean.toLowerCase().startsWith('course:')) {
    return clean.slice('course:'.length) || clean
  }
  return clean
}

export function isWorkspaceMatchingTag(tag: string, activeWorkspaceTag?: string | null): boolean {
  if (!activeWorkspaceTag) return false
  const normTag = tag.trim().toLowerCase()
  const normWs = activeWorkspaceTag.trim().toLowerCase()
  if (!normWs) return false
  return normTag === normWs || normTag === `course:${normWs}`
}

export function matchesTagFilter(
  itemTags: readonly string[],
  selectedTags: readonly string[],
  mode: LibraryTagMode = 'and',
): boolean {
  const wanted = selectedTags
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
  if (wanted.length === 0) return true
  const have = new Set(itemTags.map((t) => t.trim().toLowerCase()))
  if (mode === 'or') {
    return wanted.some((t) => have.has(t))
  }
  return wanted.every((t) => have.has(t))
}

export function groupSearchRowsBySource(
  rows: readonly RawSearchHitForGrouping[],
  maxInlinePassages = 5,
): Map<string, GroupedSourceMatches> {
  const acc = new Map<
    string,
    {
      sourceId: string
      matchCount: number
      bestRank: number
      topSnippet: string
      seenPassages: Set<string>
      matchedPassages: LibraryMatchedPassage[]
    }
  >()

  for (const row of rows) {
    const sid = row.sourceId
    if (!sid) continue
    const rank = typeof row.rank === 'number' && Number.isFinite(row.rank) ? row.rank : 0
    const cleaned = cleanDisplaySnippet(row.bodyOrSnippet ?? '', 200)
    let group = acc.get(sid)
    if (!group) {
      group = {
        sourceId: sid,
        matchCount: 0,
        bestRank: rank,
        topSnippet: cleaned,
        seenPassages: new Set<string>(),
        matchedPassages: [],
      }
      acc.set(sid, group)
    } else if (rank < group.bestRank) {
      group.bestRank = rank
      if (cleaned) group.topSnippet = cleaned
    } else if (!group.topSnippet && cleaned) {
      group.topSnippet = cleaned
    }

    if (row.entryKind === 'passage' && row.entryId && !group.seenPassages.has(row.entryId)) {
      group.seenPassages.add(row.entryId)
      group.matchCount += 1
      if (group.matchedPassages.length < maxInlinePassages) {
        group.matchedPassages.push({
          id: row.entryId,
          locator: row.locator ?? '',
          ...(row.sectionHeading ? { sectionHeading: row.sectionHeading } : {}),
          snippet: cleaned,
          ...(row.quoteSha256 ? { quoteSha256: row.quoteSha256 } : {}),
        })
      }
    }
  }

  const out = new Map<string, GroupedSourceMatches>()
  for (const [sid, g] of acc) {
    out.set(sid, {
      sourceId: g.sourceId,
      matchCount: g.matchCount,
      bestRank: g.bestRank,
      topSnippet: g.topSnippet,
      matchedPassages: g.matchedPassages,
    })
  }
  return out
}

export function sortLibraryItems(
  items: readonly LibraryItem[],
  sortBy: LibrarySortKey,
): LibraryItem[] {
  const copy = [...items]
  if (sortBy === 'relevance') {
    return copy
  }
  copy.sort((a, b) => {
    if (sortBy === 'title') {
      const cmp = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
      return cmp !== 0 ? cmp : a.sourceId.localeCompare(b.sourceId)
    }
    if (sortBy === 'type') {
      const cmp = String(a.sourceKind).localeCompare(String(b.sourceKind))
      if (cmp !== 0) return cmp
      const titleCmp = a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
      return titleCmp !== 0 ? titleCmp : a.sourceId.localeCompare(b.sourceId)
    }
    if (sortBy === 'length') {
      const pDiff = (b.passageCount || 0) - (a.passageCount || 0)
      if (pDiff !== 0) return pDiff
      const bDiff = (b.byteLength || 0) - (a.byteLength || 0)
      if (bDiff !== 0) return bDiff
      return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
    }
    // Default: 'newest'
    const tCmp = String(b.updatedAt || '').localeCompare(String(a.updatedAt || ''))
    if (tCmp !== 0) return tCmp
    return a.title.localeCompare(b.title, undefined, { sensitivity: 'base' })
  })
  return copy
}

export function orderTagFacets(
  facets: readonly TagFacet[],
  opts?: {
    activeWorkspaceTag?: string | null
    selectedTags?: readonly string[]
  },
): TagFacet[] {
  const selectedSet = new Set(
    (opts?.selectedTags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean),
  )
  const filtered = facets.filter((f) => {
    const lower = f.tag.trim().toLowerCase()
    if (!lower) return false
    if (INTERNAL_HIDDEN_TAGS.has(lower) && !selectedSet.has(lower)) return false
    return true
  })

  // Ensure any selected tag not present in facets still appears as a chip
  const seen = new Set(filtered.map((f) => f.tag.toLowerCase()))
  for (const sel of selectedSet) {
    if (!seen.has(sel)) {
      filtered.push({ tag: sel, count: 0 })
      seen.add(sel)
    }
  }

  return filtered.sort((a, b) => {
    const aWs = isWorkspaceMatchingTag(a.tag, opts?.activeWorkspaceTag) ? 1 : 0
    const bWs = isWorkspaceMatchingTag(b.tag, opts?.activeWorkspaceTag) ? 1 : 0
    if (bWs !== aWs) return bWs - aWs
    const aSel = selectedSet.has(a.tag.toLowerCase()) ? 1 : 0
    const bSel = selectedSet.has(b.tag.toLowerCase()) ? 1 : 0
    if (bSel !== aSel) return bSel - aSel
    if (b.count !== a.count) return b.count - a.count
    return a.tag.localeCompare(b.tag)
  })
}

export function formatHealthSummary(stats: { sources: number; media: number }): string {
  const s = Math.max(0, Number(stats.sources) || 0)
  const m = Math.max(0, Number(stats.media) || 0)
  const sLabel = s === 1 ? 'source' : 'sources'
  const mLabel = m === 1 ? 'image' : 'images'
  return `${s} ${sLabel} · ${m} ${mLabel}`
}
