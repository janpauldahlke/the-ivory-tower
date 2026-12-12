/**
 * dsh-galley — Lean inline Fundus Spotlight Quick-Picker for the "+ Block" popover.
 *
 * Strictly acyclic: zero imports from `dsh-fundus`. Uses fail-open HTTP calls to
 * `/api/fundus/{health,library,item,ingest}` and an optional `onOpenFundus` tab switch.
 * Capped at top 6 results (no infinite scroll or pagination clutter).
 */
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import type { BlockId, PacketId, SheetId } from '../shared/types.ts'

export interface SpotlightMatchedPassage {
  id: string
  locator?: string
  sectionHeading?: string
  snippet: string
}

export interface SpotlightLibraryItem {
  kind: 'source' | 'media'
  id: string
  sourceId: string
  sourceKind: string
  title: string
  snippet?: string
  passageCount?: number
  matchCount?: number
  matchedPassages?: SpotlightMatchedPassage[]
  mimeType?: string
  widthPx?: number | null
  heightPx?: number | null
}

interface LoadedPassage {
  id: string
  ordinal: number
  sectionHeading?: string
  locator?: string
  text: string
}

export interface FundusSpotlightProps {
  isDe: boolean
  cwd?: string | null
  sessionId?: string | null
  packetId?: PacketId | null
  sheetId: SheetId
  beforeBlockId?: BlockId
  afterBlockId?: BlockId
  onBack: () => void
  onClose: () => void
  onOpenFundus?: () => void
  onInserted: (insertedBlockId?: BlockId | null) => Promise<void> | void
}

type SpotlightType = 'all' | 'documents' | 'images'

const SPOTLIGHT_LIMIT = 6

let cachedFundusAvailable = false

export async function probeFundusAvailable(): Promise<boolean> {
  if (cachedFundusAvailable) return true
  try {
    const res = await fetch('/api/fundus/health')
    if (!res.ok) return false
    const json = (await res.json().catch(() => null)) as { ok?: boolean } | null
    if (json?.ok) {
      cachedFundusAvailable = true
      return true
    }
    return false
  } catch {
    return false
  }
}

function shortKindLabel(sourceKind: string, isDe: boolean): string {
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
      return isDe ? 'Bild' : 'Img'
    case 'markdown':
      return 'MD'
    default:
      return isDe ? 'Text' : 'Note'
  }
}

function truncateText(raw: string, max = 115): string {
  const clean = String(raw || '').replace(/\s+/g, ' ').trim()
  if (clean.length <= max) return clean
  const cut = clean.slice(0, max)
  const sp = cut.lastIndexOf(' ')
  return `${(sp > max * 0.55 ? cut.slice(0, sp) : cut).trim()}…`
}

const smallBtn: CSSProperties = {
  border: '1px solid var(--ivory-line, #E3DCD0)',
  background: 'var(--ivory-desk, #EFE9DF)',
  color: 'var(--ivory-ink, #1C1917)',
  borderRadius: 6,
  padding: '3px 7px',
  fontSize: 11,
  fontWeight: 500,
  cursor: 'pointer',
  lineHeight: 1.3,
  whiteSpace: 'nowrap',
}

const insertBtn: CSSProperties = {
  ...smallBtn,
  background: '#3D6B4F',
  borderColor: '#3D6B4F',
  color: '#FAF7F2',
  fontWeight: 600,
}

export function FundusSpotlight(props: FundusSpotlightProps): ReactNode {
  const {
    isDe,
    cwd,
    sessionId,
    packetId,
    sheetId,
    beforeBlockId,
    afterBlockId,
    onBack,
    onClose,
    onOpenFundus,
    onInserted,
  } = props

  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<SpotlightType>('all')
  const [items, setItems] = useState<SpotlightLibraryItem[]>([])
  const [totalMatches, setTotalMatches] = useState<number>(0)
  const [loading, setLoading] = useState(false)
  const [insertingKey, setInsertingKey] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [expandedSourceId, setExpandedSourceId] = useState<string | null>(null)
  const [expandedPassages, setExpandedPassages] = useState<Record<string, LoadedPassage[]>>({})
  const [loadingSourceId, setLoadingSourceId] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    let cancelled = false
    timerRef.current = setTimeout(() => {
      setLoading(true)
      setErrorMsg(null)
      const qs = new URLSearchParams()
      if (query.trim()) qs.set('q', query.trim())
      if (typeFilter !== 'all') qs.set('type', typeFilter)
      qs.set('limit', String(SPOTLIGHT_LIMIT))
      fetch(`/api/fundus/library?${qs.toString()}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((json: { items?: SpotlightLibraryItem[]; totalMatches?: number } | null) => {
          if (cancelled) return
          const next = Array.isArray(json?.items) ? json.items : []
          setItems(next)
          setTotalMatches(typeof json?.totalMatches === 'number' ? json.totalMatches : next.length)
        })
        .catch(() => {
          if (!cancelled) {
            setItems([])
            setTotalMatches(0)
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false)
        })
    }, 120)
    return () => {
      cancelled = true
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [query, typeFilter])

  const toggleExpandSource = async (item: SpotlightLibraryItem) => {
    if (expandedSourceId === item.sourceId) {
      setExpandedSourceId(null)
      return
    }
    setExpandedSourceId(item.sourceId)
    if (expandedPassages[item.sourceId] || (item.matchedPassages && item.matchedPassages.length > 0)) {
      return
    }
    setLoadingSourceId(item.sourceId)
    try {
      const res = await fetch(
        `/api/fundus/item?id=${encodeURIComponent(item.sourceId)}&includePassages=1`,
      )
      if (res.ok) {
        const json = (await res.json()) as { passages?: LoadedPassage[] }
        setExpandedPassages((prev) => ({
          ...prev,
          [item.sourceId]: Array.isArray(json.passages) ? json.passages.slice(0, 6) : [],
        }))
      }
    } catch {
      setExpandedPassages((prev) => ({ ...prev, [item.sourceId]: [] }))
    } finally {
      setLoadingSourceId(null)
    }
  }

  const handleInsertPassage = async (passageId: string) => {
    setInsertingKey(passageId)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'insert_passage',
          passageId,
          sheetId,
          ...(beforeBlockId ? { beforeId: beforeBlockId } : {}),
          ...(afterBlockId ? { afterId: afterBlockId } : {}),
          ...(packetId ? { packetId } : {}),
          ...(cwd ? { cwd } : {}),
          ...(sessionId ? { sessionId } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        blockId?: string
        message?: string
      }
      if (!res.ok || json.ok === false) {
        setErrorMsg(json.message || `HTTP ${res.status}`)
        return
      }
      await onInserted(json.blockId ?? null)
      onClose()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setInsertingKey(null)
    }
  }

  const handleInsertMedia = async (sourceId: string) => {
    setInsertingKey(sourceId)
    setErrorMsg(null)
    try {
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'stage_media',
          sourceId,
          insertBlock: true,
          sheetId,
          ...(beforeBlockId ? { beforeId: beforeBlockId } : {}),
          ...(afterBlockId ? { afterId: afterBlockId } : {}),
          ...(packetId ? { packetId } : {}),
          ...(cwd ? { cwd } : {}),
          ...(sessionId ? { sessionId } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        insertedBlockId?: string | null
        message?: string
      }
      if (!res.ok || json.ok === false) {
        setErrorMsg(json.message || `HTTP ${res.status}`)
        return
      }
      await onInserted(json.insertedBlockId ?? null)
      onClose()
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setInsertingKey(null)
    }
  }

  const pills: Array<[SpotlightType, string]> = [
    ['all', isDe ? 'Alle' : 'All'],
    ['documents', isDe ? 'Dokumente' : 'Docs'],
    ['images', isDe ? 'Bilder' : 'Images'],
  ]

  return (
    <div
      data-testid="galley-fundus-spotlight"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        width: 'min(420px, calc(100vw - 48px))',
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          onClose()
        }
      }}
    >
      {/* Top search bar */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <button
          type="button"
          title={isDe ? 'Zurück zu Blocktypen' : 'Back to block types'}
          onClick={onBack}
          style={{ ...smallBtn, padding: '4px 7px' }}
        >
          ←
        </button>
        <input
          ref={inputRef}
          type="text"
          data-testid="galley-spotlight-search"
          value={query}
          placeholder={isDe ? 'Im Fundus suchen (z. B. Marx, Rhein)…' : 'Search library…'}
          onChange={(e) => setQuery(e.target.value)}
          style={{
            flex: 1,
            minWidth: 0,
            border: '1px solid var(--ivory-line-strong, #CFC6B8)',
            borderRadius: 6,
            padding: '5px 8px',
            fontSize: 12,
            background: 'var(--ivory-surface, #FFFFFF)',
            color: 'var(--ivory-ink, #1C1917)',
            outline: 'none',
          }}
        />
        <button
          type="button"
          onClick={onClose}
          title={isDe ? 'Schließen' : 'Close'}
          style={{ ...smallBtn, padding: '4px 7px' }}
        >
          ✕
        </button>
      </div>

      {/* Tiny filter pills */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
        <div style={{ display: 'inline-flex', gap: 4 }}>
          {pills.map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTypeFilter(id)}
              style={{
                ...smallBtn,
                padding: '2px 7px',
                ...(typeFilter === id
                  ? { background: '#3D6B4F', borderColor: '#3D6B4F', color: '#FAF7F2' }
                  : {}),
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <span style={{ fontSize: 10.5, color: 'var(--ivory-ink-muted, #57534E)' }}>
          {loading
            ? isDe
              ? 'Suche…'
              : 'Searching…'
            : totalMatches > items.length
              ? isDe
                ? `Top ${items.length} von ${totalMatches}`
                : `Top ${items.length} of ${totalMatches}`
              : `${items.length}`}
        </span>
      </div>

      {errorMsg ? (
        <div
          style={{
            fontSize: 11,
            color: '#B3402A',
            background: 'var(--ivory-correction-soft, #F7EAE6)',
            padding: '4px 7px',
            borderRadius: 5,
          }}
        >
          {errorMsg}
        </div>
      ) : null}

      {/* Top 6 results list (compact, zero pagination) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 5,
          maxHeight: 270,
          overflowY: 'auto',
          paddingRight: 2,
        }}
      >
        {!loading && items.length === 0 ? (
          <div
            style={{
              padding: '14px 8px',
              textAlign: 'center',
              fontSize: 11.5,
              color: 'var(--ivory-ink-muted, #57534E)',
            }}
          >
            {isDe ? 'Keine passenden Einträge gefunden.' : 'No matching library items found.'}
          </div>
        ) : null}

        {items.map((item) => {
          const isMedia = item.kind === 'media'
          const isExpanded = expandedSourceId === item.sourceId
          const topMatch = item.matchedPassages?.[0]
          const passagesToShow: Array<{ id: string; label: string; text: string }> =
            item.matchedPassages && item.matchedPassages.length > 0
              ? item.matchedPassages.slice(0, 4).map((p) => ({
                  id: p.id,
                  label: p.sectionHeading || p.locator || '—',
                  text: p.snippet,
                }))
              : (expandedPassages[item.sourceId] ?? []).map((p) => ({
                  id: p.id,
                  label: p.sectionHeading || `#${p.ordinal + 1}`,
                  text: p.text,
                }))

          return (
            <div
              key={item.sourceId}
              style={{
                border: '1px solid var(--ivory-line, #E3DCD0)',
                borderRadius: 7,
                padding: '6px 8px',
                background: 'var(--ivory-surface, #FFFFFF)',
                display: 'flex',
                flexDirection: 'column',
                gap: 5,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 7,
                  cursor: isMedia ? 'default' : 'pointer',
                }}
                onClick={() => {
                  if (!isMedia) void toggleExpandSource(item)
                }}
              >
                {isMedia ? (
                  <img
                    src={`/api/fundus/blob?sourceId=${encodeURIComponent(item.sourceId)}`}
                    alt={item.title}
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 4,
                      objectFit: 'cover',
                      background: 'var(--ivory-desk, #EFE9DF)',
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <span
                    style={{
                      fontSize: 9.5,
                      fontWeight: 700,
                      padding: '1px 5px',
                      borderRadius: 4,
                      background: 'var(--ivory-desk, #EFE9DF)',
                      border: '1px solid var(--ivory-line, #E3DCD0)',
                      color: 'var(--ivory-ink-muted, #57534E)',
                      flexShrink: 0,
                    }}
                  >
                    {shortKindLabel(item.sourceKind, isDe)}
                  </span>
                )}

                <div style={{ minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      fontSize: 12,
                      fontWeight: 600,
                      color: 'var(--ivory-ink, #1C1917)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={item.title}
                  >
                    {item.title}
                  </div>
                  {item.snippet ? (
                    <div
                      style={{
                        fontSize: 11,
                        color: 'var(--ivory-ink-muted, #57534E)',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {truncateText(item.snippet, 90)}
                    </div>
                  ) : null}
                </div>

                {isMedia ? (
                  <button
                    type="button"
                    data-testid={`galley-spotlight-insert-${item.sourceId}`}
                    disabled={insertingKey !== null}
                    onClick={(e) => {
                      e.stopPropagation()
                      void handleInsertMedia(item.sourceId)
                    }}
                    style={insertBtn}
                  >
                    {insertingKey === item.sourceId
                      ? '…'
                      : isDe
                        ? '+ Einfügen'
                        : '+ Insert'}
                  </button>
                ) : topMatch ? (
                  <div style={{ display: 'inline-flex', gap: 4, flexShrink: 0 }}>
                    <button
                      type="button"
                      data-testid={`galley-spotlight-insert-${topMatch.id}`}
                      disabled={insertingKey !== null}
                      onClick={(e) => {
                        e.stopPropagation()
                        void handleInsertPassage(topMatch.id)
                      }}
                      style={insertBtn}
                    >
                      {insertingKey === topMatch.id
                        ? '…'
                        : isDe
                          ? '+ Einfügen'
                          : '+ Insert'}
                    </button>
                    {(item.matchCount ?? 0) > 1 ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation()
                          void toggleExpandSource(item)
                        }}
                        style={smallBtn}
                        title={isDe ? 'Weitere Stellen zeigen' : 'Show more matches'}
                      >
                        {isExpanded ? '▴' : `+${(item.matchCount ?? 1) - 1}`}
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      void toggleExpandSource(item)
                    }}
                    style={smallBtn}
                  >
                    {isExpanded ? '▴' : isDe ? 'Stellen ▾' : 'Quotes ▾'}
                  </button>
                )}
              </div>

              {/* Expanded passages list */}
              {!isMedia && isExpanded ? (
                <div
                  style={{
                    borderTop: '1px solid var(--ivory-line, #E3DCD0)',
                    paddingTop: 5,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                  }}
                >
                  {loadingSourceId === item.sourceId ? (
                    <span style={{ fontSize: 11, color: 'var(--ivory-ink-muted, #57534E)' }}>
                      {isDe ? 'Lädt Abschnitte…' : 'Loading passages…'}
                    </span>
                  ) : passagesToShow.length === 0 ? (
                    <span style={{ fontSize: 11, color: 'var(--ivory-ink-muted, #57534E)' }}>
                      {isDe ? 'Keine Textabschnitte.' : 'No text passages.'}
                    </span>
                  ) : (
                    passagesToShow.map((p) => (
                      <div
                        key={p.id}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 6,
                          padding: '4px 6px',
                          borderRadius: 5,
                          background: 'var(--ivory-desk, #EFE9DF)',
                        }}
                      >
                        <div style={{ flex: 1, minWidth: 0, fontSize: 11, lineHeight: 1.35 }}>
                          <span
                            style={{
                              fontWeight: 600,
                              color: 'var(--ivory-ink-muted, #57534E)',
                              marginRight: 5,
                            }}
                          >
                            {p.label}
                          </span>
                          <span style={{ color: 'var(--ivory-ink, #1C1917)' }}>
                            {truncateText(p.text, 120)}
                          </span>
                        </div>
                        <button
                          type="button"
                          data-testid={`galley-spotlight-insert-${p.id}`}
                          disabled={insertingKey !== null}
                          onClick={() => void handleInsertPassage(p.id)}
                          style={{ ...insertBtn, padding: '2px 6px', fontSize: 10.5 }}
                        >
                          {insertingKey === p.id ? '…' : '+'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              ) : null}
            </div>
          )
        })}
      </div>

      {/* Footer: jump to full Fundus tab ("beides"!) */}
      {onOpenFundus ? (
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            paddingTop: 3,
            borderTop: '1px solid var(--ivory-line, #E3DCD0)',
          }}
        >
          <button
            type="button"
            data-testid="galley-spotlight-open-fundus"
            onClick={() => {
              onClose()
              onOpenFundus()
            }}
            style={{
              ...smallBtn,
              background: 'transparent',
              borderColor: 'transparent',
              color: '#3D6B4F',
              fontWeight: 600,
              padding: '2px 4px',
            }}
          >
            {isDe ? '🏛 Ganzen Fundus öffnen →' : '🏛 Open full Library →'}
          </button>
        </div>
      ) : null}
    </div>
  )
}
