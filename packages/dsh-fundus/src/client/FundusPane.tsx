import { useCallback, useEffect, useRef, useState } from 'react'
import { formatStats, t, type LocaleCode } from '../shared/i18n.ts'

type Hit = {
  kind: 'passage' | 'source' | 'media'
  id: string
  sourceId: string
  title: string
  locator?: string
  passageCount?: number
  snippet?: string
  license: string
  tags: string[]
  quoteSha256?: string
  mimeType?: string
  widthPx?: number | null
  heightPx?: number | null
  caption?: string
}
type Filter = 'all' | 'passage' | 'source' | 'media'

function resolvePaneLocale(ctx?: { get?: (k: string) => unknown }): LocaleCode {
  try {
    const loc =
      typeof ctx?.get === 'function' ? (ctx.get('locale') as { lang?: string } | undefined) : undefined
    return loc?.lang === 'de' ? 'de' : 'en'
  } catch {
    return 'en'
  }
}

export function FundusPane(props: { ctx?: { get?: (k: string) => unknown } }) {
  const locale: LocaleCode = resolvePaneLocale(props.ctx)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [hits, setHits] = useState<Hit[]>([])
  const [stats, setStats] = useState({ sources: 0, passages: 0, media: 0 })
  const [expanded, setExpanded] = useState<string | null>(null)
  const [detail, setDetail] = useState('')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const load = useCallback(async (q: string, kind: Filter) => {
    try {
      const res = await fetch(`/api/fundus/search?q=${encodeURIComponent(q || '*')}&kind=${kind}&limit=20`)
      const json = (await res.json()) as { hits?: Hit[]; stats?: typeof stats }
      setHits(json.hits ?? [])
      if (json.stats) setStats(json.stats)
    } catch {
      setHits([])
    }
  }, [])

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void load(query, filter), 150)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [query, filter, load])

  const expand = async (hit: Hit) => {
    if (expanded === hit.id) {
      setExpanded(null)
      setDetail('')
      return
    }
    setExpanded(hit.id)
    try {
      const extra = hit.kind === 'source' ? '&includePassages=1' : ''
      const json = (await (await fetch(`/api/fundus/item?id=${encodeURIComponent(hit.id)}${extra}`)).json()) as {
        text?: string
        quoteSha256?: string
        caption?: string
        passages?: Array<{ id: string; locator: string; text: string }>
      }
      if (hit.kind === 'passage') {
        setDetail(`${json.text ?? ''}\n\nsha256: ${json.quoteSha256 ?? ''}`)
      } else if (hit.kind === 'source') {
        setDetail((json.passages ?? []).map((p) => `[${p.id} · ${p.locator}] ${p.text}`).join('\n\n'))
      } else {
        setDetail(String(json.caption ?? hit.caption ?? ''))
      }
    } catch {
      setDetail('')
    }
  }

  const pills: Array<[Filter, string]> = [
    ['all', t(locale, 'filterAll')],
    ['passage', t(locale, 'filterPassages')],
    ['source', t(locale, 'filterSources')],
    ['media', t(locale, 'filterMedia')],
  ]

  return (
    <div className="dsh-fundus-pane">
      <div className="dsh-fundus-head">
        <span>{formatStats(locale, stats)}</span>
        <button type="button" className="dsh-fundus-refresh" onClick={() => void load(query, filter)}>
          ↻
        </button>
      </div>
      <input
        className="dsh-fundus-search"
        value={query}
        placeholder={t(locale, 'searchPlaceholder')}
        onChange={(e: { target: { value: string } }) => setQuery(e.target.value)}
      />
      <div className="dsh-fundus-pills">
        {pills.map(([id, label]) => (
          <button key={id} type="button" className={filter === id ? 'is-active' : ''} onClick={() => setFilter(id)}>
            {label}
          </button>
        ))}
      </div>
      <div className="dsh-fundus-list">
        {!hits.length ? <p className="dsh-fundus-empty">{t(locale, 'empty')}</p> : null}
        {hits.map((hit) => (
          <article key={hit.id} className="dsh-fundus-card" onClick={() => void expand(hit)}>
            {hit.kind === 'media' ? (
              <img className="dsh-fundus-thumb" src={`/api/fundus/blob?sourceId=${hit.sourceId}`} alt="" width={48} height={48} />
            ) : null}
            <div className="dsh-fundus-card-body">
              <header>
                <strong>{hit.title}</strong>
                <button
                  type="button"
                  className="dsh-fundus-id"
                  onClick={(e: { stopPropagation: () => void }) => {
                    e.stopPropagation()
                    void navigator.clipboard?.writeText(hit.id)
                  }}
                >
                  {hit.id}
                </button>
              </header>
              <div className="dsh-fundus-meta">
                {hit.kind === 'passage'
                  ? hit.locator
                  : hit.kind === 'source'
                    ? `${hit.passageCount ?? 0} passages`
                    : `${hit.widthPx ?? '?'}×${hit.heightPx ?? '?'} · ${hit.mimeType}`}
              </div>
              <p>{hit.kind === 'media' ? hit.caption : hit.snippet}</p>
              <footer>
                {hit.license}
                {hit.tags?.length ? ` · ${hit.tags.join(', ')}` : ''}
              </footer>
              {expanded === hit.id && detail ? <pre className="dsh-fundus-detail">{detail}</pre> : null}
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}
