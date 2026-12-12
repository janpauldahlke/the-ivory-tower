/**
 * dsh-fundus — SourceCard for documents & web sources.
 * Zero raw src-* / pas-* / sha256 clutter on the card face;
 * lazy-expands passages in reading order with 1-click Cite & Copy Quote.
 */
import { useEffect, useState } from 'react'
import {
  formatHumanSize,
  formatKindBadge,
  formatTagLabel,
  type LibraryItem,
} from '../core/libraryViewModel.ts'
import { t, type LocaleCode } from '../shared/i18n.ts'
import { insertFundusRefInComposer } from './composerRef.ts'

export interface ExpandedPassage {
  id: string
  ordinal: number
  sectionHeading: string
  locator: string
  text: string
  quoteSha256: string
}

export interface SourceCardProps {
  item: LibraryItem
  locale: LocaleCode
  isSearch: boolean
  expanded: boolean
  selectedTags: readonly string[]
  canInsert?: boolean
  busy?: boolean
  onToggleExpand: (sourceId: string) => void
  onToggleTag: (tag: string) => void
  onInsertPassage?: (passageId: string) => void
}

function formatShortDate(iso: string): string {
  if (!iso || iso.length < 10) return ''
  return iso.slice(0, 10)
}

export function SourceCard({
  item,
  locale,
  isSearch,
  expanded,
  selectedTags,
  canInsert = false,
  busy = false,
  onToggleExpand,
  onToggleTag,
  onInsertPassage,
}: SourceCardProps) {
  const [passages, setPassages] = useState<ExpandedPassage[] | null>(null)
  const [loading, setLoading] = useState(false)
  const [showAllInSearch, setShowAllInSearch] = useState(false)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const hasSearchMatches = isSearch && (item.matchedPassages?.length ?? 0) > 0
  const needsFullPassages = expanded && (!hasSearchMatches || showAllInSearch)

  useEffect(() => {
    if (!needsFullPassages || passages !== null) return
    let cancelled = false
    setLoading(true)
    fetch(`/api/fundus/item?id=${encodeURIComponent(item.sourceId)}&includePassages=1`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json: { passages?: ExpandedPassage[] } | null) => {
        if (!cancelled) {
          setPassages(Array.isArray(json?.passages) ? json.passages : [])
        }
      })
      .catch(() => {
        if (!cancelled) setPassages([])
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [needsFullPassages, passages, item.sourceId])

  useEffect(() => {
    if (!expanded) setShowAllInSearch(false)
  }, [expanded])

  const copyText = (id: string, text: string) => {
    void globalThis.navigator?.clipboard?.writeText?.(text)
    setCopiedId(id)
    setTimeout(() => {
      setCopiedId((cur) => (cur === id ? null : cur))
    }, 1500)
  }

  const badge = formatKindBadge(item.sourceKind, locale)
  const sizeStr = formatHumanSize(item.byteLength)
  const dateStr = formatShortDate(item.publishedDate || item.updatedAt)
  const passageLabel =
    item.passageCount === 1
      ? t(locale, 'passageOne')
      : t(locale, 'passagesCount').replace('{count}', String(item.passageCount))
  const matchLabel =
    item.matchCount && item.matchCount > 0
      ? item.matchCount === 1
        ? t(locale, 'matchingPassageOne')
        : t(locale, 'matchingPassages').replace('{count}', String(item.matchCount))
      : null

  const visibleTags = item.tags.filter((tg) => tg !== 'chat-attachment')
  const isChatUpload = item.tags.includes('chat-attachment')
  const selectedSet = new Set(selectedTags.map((s) => s.toLowerCase()))

  return (
    <article
      className={`dsh-fundus-card${expanded ? ' is-expanded' : ''}`}
      data-testid={`fundus-card-${item.sourceId}`}
      onClick={() => onToggleExpand(item.sourceId)}
    >
      <div className="dsh-fundus-card-body">
        <header className="dsh-fundus-card-head">
          <div className="dsh-fundus-card-title-row">
            <span className="dsh-fundus-kind-badge">{badge}</span>
            <strong className="dsh-fundus-title" title={item.sourceId}>
              {item.title}
            </strong>
          </div>
          <span className="dsh-fundus-actions">
            <button
              type="button"
              className="dsh-fundus-btn"
              title={`${t(locale, 'citeInChatTitle')} (${item.sourceId})`}
              onClick={(e: { stopPropagation: () => void }) => {
                e.stopPropagation()
                insertFundusRefInComposer(item.sourceId, item.title)
              }}
            >
              💬 {t(locale, 'citeInChat')}
            </button>
          </span>
        </header>

        <div className="dsh-fundus-meta">
          {matchLabel ? <span className="dsh-fundus-match-pill">{matchLabel}</span> : null}
          {item.passageCount > 0 ? <span>{passageLabel}</span> : null}
          {sizeStr ? <span>· {sizeStr}</span> : null}
          {dateStr ? <span>· {dateStr}</span> : null}
          {item.author ? <span>· {item.author}</span> : null}
        </div>

        {item.snippet ? <p className="dsh-fundus-snippet">{item.snippet}</p> : null}

        {(isChatUpload || visibleTags.length > 0 || item.license) ? (
          <footer className="dsh-fundus-card-foot">
            {isChatUpload ? (
              <span className="dsh-fundus-chat-upload-pill">{t(locale, 'chatUpload')}</span>
            ) : null}
            {visibleTags.slice(0, 6).map((tg) => {
              const active = selectedSet.has(tg.toLowerCase())
              return (
                <button
                  key={tg}
                  type="button"
                  className={`dsh-fundus-tag-mini${active ? ' is-active' : ''}`}
                  onClick={(e: { stopPropagation: () => void }) => {
                    e.stopPropagation()
                    onToggleTag(tg)
                  }}
                >
                  {formatTagLabel(tg)}
                </button>
              )
            })}
            {item.license ? <span className="dsh-fundus-license">{item.license}</span> : null}
          </footer>
        ) : null}

        {expanded ? (
          <div
            className="dsh-fundus-passages"
            data-testid={`fundus-passages-${item.sourceId}`}
            onClick={(e: { stopPropagation: () => void }) => e.stopPropagation()}
          >
            {hasSearchMatches && !showAllInSearch ? (
              <>
                {(item.matchedPassages ?? []).map((mp) => (
                  <div key={mp.id} className="dsh-fundus-passage-row">
                    <div className="dsh-fundus-passage-head">
                      <span className="dsh-fundus-passage-loc" title={mp.id}>
                        {mp.sectionHeading || mp.locator || '—'}
                      </span>
                      <span className="dsh-fundus-actions">
                        {canInsert && onInsertPassage ? (
                          <button
                            type="button"
                            className="dsh-fundus-btn"
                            data-testid={`fundus-insert-passage-${mp.id}`}
                            disabled={busy}
                            onClick={() => onInsertPassage(mp.id)}
                          >
                            {t(locale, 'insertIntoDoc')}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="dsh-fundus-btn"
                          title={`${t(locale, 'citeInChatTitle')} (${mp.id})`}
                          onClick={() => insertFundusRefInComposer(mp.id, item.title)}
                        >
                          💬 {t(locale, 'citeInChat')}
                        </button>
                        <button
                          type="button"
                          className="dsh-fundus-btn"
                          onClick={() => copyText(mp.id, mp.snippet)}
                        >
                          {copiedId === mp.id ? t(locale, 'copied') : t(locale, 'copyQuote')}
                        </button>
                      </span>
                    </div>
                    <p className="dsh-fundus-passage-text">{mp.snippet}</p>
                  </div>
                ))}
                {item.passageCount > (item.matchedPassages?.length ?? 0) ? (
                  <button
                    type="button"
                    className="dsh-fundus-btn dsh-fundus-expand-all"
                    onClick={() => setShowAllInSearch(true)}
                  >
                    {t(locale, 'showAllPassages').replace('{count}', String(item.passageCount))}
                  </button>
                ) : null}
              </>
            ) : loading ? (
              <div className="dsh-fundus-meta">{t(locale, 'loadingPassages')}</div>
            ) : passages && passages.length > 0 ? (
              <>
                {hasSearchMatches ? (
                  <button
                    type="button"
                    className="dsh-fundus-btn dsh-fundus-expand-all"
                    onClick={() => setShowAllInSearch(false)}
                  >
                    {t(locale, 'showMatchesOnly')}
                  </button>
                ) : null}
                {passages.map((p) => (
                  <div key={p.id} className="dsh-fundus-passage-row">
                    <div className="dsh-fundus-passage-head">
                      <span className="dsh-fundus-passage-loc" title={p.id}>
                        {p.sectionHeading || `#${p.ordinal + 1}`}
                      </span>
                      <span className="dsh-fundus-actions">
                        {canInsert && onInsertPassage ? (
                          <button
                            type="button"
                            className="dsh-fundus-btn"
                            data-testid={`fundus-insert-passage-${p.id}`}
                            disabled={busy}
                            onClick={() => onInsertPassage(p.id)}
                          >
                            {t(locale, 'insertIntoDoc')}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className="dsh-fundus-btn"
                          title={`${t(locale, 'citeInChatTitle')} (${p.id})`}
                          onClick={() => insertFundusRefInComposer(p.id, item.title)}
                        >
                          💬 {t(locale, 'citeInChat')}
                        </button>
                        <button
                          type="button"
                          className="dsh-fundus-btn"
                          onClick={() => copyText(p.id, p.text)}
                        >
                          {copiedId === p.id ? t(locale, 'copied') : t(locale, 'copyQuote')}
                        </button>
                      </span>
                    </div>
                    <p className="dsh-fundus-passage-text">{p.text}</p>
                  </div>
                ))}
              </>
            ) : (
              <div className="dsh-fundus-meta">{t(locale, 'noPassages')}</div>
            )}
          </div>
        ) : null}
      </div>
    </article>
  )
}
