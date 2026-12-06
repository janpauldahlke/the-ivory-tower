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

type LocaleServiceLike = {
  current?: string
  locale?: string
  lang?: string
  getLocale?: () => string
  subscribe?: (fn: () => void) => (() => void) | void
}

type SessionSnapEntry = {
  cwd?: string | null
  busy?: boolean
  isBusy?: boolean
  running?: boolean
}

export interface FundusSlotProps {
  ctx?: { get?: (k: string) => unknown }
  sessionId?: string
  useSessions?: <T>(
    selector: (snap: { byId?: Record<string, SessionSnapEntry | undefined> }) => T,
  ) => T
  useWorkspaces?: <T>(
    selector: (snap: {
      items?: ReadonlyArray<{ path?: string | null; sessionIds?: readonly string[] }>
    }) => T,
  ) => T
}

function useNoopSessions<T>(
  selector: (snap: { byId?: Record<string, SessionSnapEntry | undefined> }) => T,
): T {
  return selector({ byId: {} })
}

type UnimportedMission = {
  missionId: string
  title: string
  unimportedPageCount: number
  fullPageCount: number
}

function useNoopWorkspaces<T>(
  selector: (snap: { items?: ReadonlyArray<{ path?: string | null; sessionIds?: readonly string[] }> }) => T,
): T {
  return selector({ items: [] })
}

function readLocaleCode(
  ctx?: { get?: (k: string) => unknown; inject?: (deps: string[], fn: (c: any) => void) => void },
  injectedLoc?: LocaleServiceLike,
): LocaleCode {
  try {
    const loc =
      injectedLoc ??
      (typeof ctx?.get === 'function' ? (ctx.get('locale') as LocaleServiceLike | undefined) : undefined)
    const snap = (loc as (LocaleServiceLike & { getSnapshot?: () => { active?: string; locale?: string } }) | undefined)?.getSnapshot?.()
    const docLang =
      typeof document !== 'undefined' && typeof document.documentElement?.lang === 'string' && document.documentElement.lang.trim()
        ? document.documentElement.lang.trim()
        : undefined
    const raw =
      snap?.active ??
      snap?.locale ??
      loc?.current ??
      loc?.locale ??
      loc?.lang ??
      loc?.getLocale?.() ??
      docLang ??
      (typeof navigator !== 'undefined' ? navigator.language : 'en')
    return String(raw).toLowerCase().startsWith('de') ? 'de' : 'en'
  } catch {
    return 'en'
  }
}

function arrayBufferToBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf)
  let bin = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk))
  }
  return typeof globalThis.btoa === 'function' ? globalThis.btoa(bin) : ''
}

async function readBrowserFileBase64(file: File): Promise<string> {
  if (typeof file.arrayBuffer === 'function') {
    const buf = await file.arrayBuffer()
    return arrayBufferToBase64(buf)
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const res = typeof reader.result === 'string' ? reader.result : ''
      resolve(res.replace(/^data:[^;]+;base64,/, ''))
    }
    reader.onerror = () => reject(new Error('File read failed'))
    reader.readAsDataURL(file)
  })
}

function insertFundusRefInComposer(id: string, title: string): void {
  const safeTitle = title.replace(/"/g, "'").trim()
  const token = `[Source ${id} "${safeTitle}"] `
  if (typeof document !== 'undefined') {
    const el = document.querySelector<HTMLElement>('[data-composer-input]')
    if (el) {
      el.focus()
      try {
        if (typeof document.execCommand === 'function' && document.execCommand('insertText', false, token)) {
          return
        }
      } catch {
        /* fall back to value/clipboard */
      }
      if (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement) {
        const start = el.selectionStart ?? el.value.length
        const end = el.selectionEnd ?? el.value.length
        const nextVal = el.value.slice(0, start) + token + el.value.slice(end)
        const proto =
          el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
        const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set
        if (setter) setter.call(el, nextVal)
        else el.value = nextVal
        el.dispatchEvent(new Event('input', { bubbles: true }))
        el.setSelectionRange(start + token.length, start + token.length)
        return
      }
    }
  }
  void globalThis.navigator?.clipboard?.writeText?.(token)
}

export function FundusPane(props: FundusSlotProps = {}) {
  const {
    ctx,
    sessionId: rawSessionId,
    useSessions = useNoopSessions,
    useWorkspaces = useNoopWorkspaces,
  } = props

  const [locale, setLocale] = useState<LocaleCode>(() => readLocaleCode(ctx as any))
  useEffect(() => {
    setLocale(readLocaleCode(ctx as any))
    let directUnsub: (() => void) | undefined
    let injectedUnsub: (() => void) | undefined
    try {
      const loc =
        typeof ctx?.get === 'function' ? (ctx.get('locale') as LocaleServiceLike | undefined) : undefined
      const u = loc?.subscribe?.(() => setLocale(readLocaleCode(ctx as any, loc)))
      if (typeof u === 'function') directUnsub = u
      if (!directUnsub && typeof (ctx as any)?.inject === 'function') {
        ;(ctx as any).inject(['locale'], (lCtx: any) => {
          const lSvc = (lCtx?.locale ?? lCtx?.get?.('locale')) as LocaleServiceLike | undefined
          setLocale(readLocaleCode(lCtx, lSvc))
          const iu = lSvc?.subscribe?.(() => setLocale(readLocaleCode(lCtx, lSvc)))
          if (typeof iu === 'function') injectedUnsub = iu
        })
      }
    } catch {
      /* ignore */
    }
    return () => {
      directUnsub?.()
      injectedUnsub?.()
    }
  }, [ctx])

  const cleanSessionId =
    typeof rawSessionId === 'string' && rawSessionId.trim() ? rawSessionId.trim() : null
  const sessionCwd = useSessions((snap) => {
    if (!cleanSessionId) return null
    const c = snap?.byId?.[cleanSessionId]?.cwd
    return typeof c === 'string' && c.trim() && c.trim() !== '/' ? c.trim() : null
  })
  const sessionBusy = useSessions((snap) => {
    if (!cleanSessionId) return false
    const s = snap?.byId?.[cleanSessionId]
    if (!s) return false
    return Boolean(s.busy ?? s.isBusy ?? s.running)
  })
  const workspaceCwd = useWorkspaces((snap) => {
    const items = snap?.items ?? []
    if (cleanSessionId) {
      const match = items.find((w) => w.sessionIds?.includes(cleanSessionId))
      if (match?.path && match.path.trim() && match.path.trim() !== '/') return match.path.trim()
    }
    const first = items[0]?.path
    return typeof first === 'string' && first.trim() && first.trim() !== '/' ? first.trim() : null
  })
  const resolvedCwd = sessionCwd || workspaceCwd || null
  const activeCourseTag = (() => {
    if (!resolvedCwd) return null
    const leaf = resolvedCwd.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || ''
    return leaf
      .replace(/ä/gi, 'ae')
      .replace(/ö/gi, 'oe')
      .replace(/ü/gi, 'ue')
      .replace(/ß/g, 'ss')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || null
  })()

  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [courseOnly, setCourseOnly] = useState(false)
  const [sortBy, setSortBy] = useState<'newest' | 'alpha'>('newest')
  const [hits, setHits] = useState<Hit[]>([])
  const [stats, setStats] = useState({ sources: 0, passages: 0, media: 0 })
  const [expanded, setExpanded] = useState<string | null>(null)
  const [detail, setDetail] = useState('')
  const [showImport, setShowImport] = useState(false)
  const [importPathDraft, setImportPathDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [lightboxItem, setLightboxItem] = useState<(Hit & { attribution?: string }) | null>(null)
  const [unimportedMissions, setUnimportedMissions] = useState<UnimportedMission[]>([])

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dialogRef = useRef<{ showModal?: () => void; close?: () => void } | null>(null)
  const prevSessionBusy = useRef(sessionBusy)
  const queryRef = useRef(query)
  const filterRef = useRef(filter)
  const courseTagRef = useRef<string | null>(courseOnly ? activeCourseTag : null)
  queryRef.current = query
  filterRef.current = filter
  courseTagRef.current = courseOnly ? activeCourseTag : null

  const load = useCallback(async (q: string, kind: Filter, tagFilter?: string | null) => {
    try {
      const tagParam = tagFilter ? `&tag=${encodeURIComponent(tagFilter)}` : ''
      const res = await fetch(
        `/api/fundus/search?q=${encodeURIComponent(q || '*')}&kind=${kind}&limit=40${tagParam}`,
      )
      const json = (await res.json()) as { hits?: Hit[]; stats?: typeof stats }
      setHits(json.hits ?? [])
      if (json.stats) setStats(json.stats)
    } catch {
      setHits([])
    }
  }, [])

  const loadUnimportedMissions = useCallback(async (cwd: string | null) => {
    if (!cwd) {
      setUnimportedMissions([])
      return
    }
    try {
      const res = await fetch(
        `/api/fundus/unimported-missions?cwd=${encodeURIComponent(cwd)}`,
      )
      if (!res.ok) {
        setUnimportedMissions([])
        return
      }
      const json = (await res.json()) as {
        missions?: UnimportedMission[]
        stats?: typeof stats
      }
      setUnimportedMissions(json.missions ?? [])
      if (json.stats) setStats(json.stats)
    } catch {
      setUnimportedMissions([])
    }
  }, [])

  const refreshAll = useCallback(() => {
    void load(queryRef.current, filterRef.current, courseTagRef.current)
    void loadUnimportedMissions(resolvedCwd)
  }, [load, loadUnimportedMissions, resolvedCwd])

  useEffect(() => {
    if (timer.current) clearTimeout(timer.current)
    const tagFilter = courseOnly ? activeCourseTag : null
    timer.current = setTimeout(() => void load(query, filter, tagFilter), 150)
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [query, filter, courseOnly, activeCourseTag, load])

  // #E10 — refresh on cwd transitions
  useEffect(() => {
    void loadUnimportedMissions(resolvedCwd)
    void load(queryRef.current, filterRef.current, courseTagRef.current)
  }, [resolvedCwd, load, loadUnimportedMissions])

  // #E10 — turn completion (session busy true → false)
  useEffect(() => {
    const wasBusy = prevSessionBusy.current
    prevSessionBusy.current = sessionBusy
    if (wasBusy && !sessionBusy) {
      refreshAll()
    }
  }, [sessionBusy, refreshAll])

  // #E10 — window focus / visibilitychange
  useEffect(() => {
    const onFocus = () => refreshAll()
    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshAll()
      }
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus)
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVis)
    }
    return () => {
      if (typeof window !== 'undefined') {
        window.removeEventListener('focus', onFocus)
      }
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVis)
      }
    }
  }, [refreshAll])

  const openLightbox = async (hit: Hit) => {
    setLightboxItem(hit)
    setTimeout(() => {
      try {
        dialogRef.current?.showModal?.()
      } catch {
        /* already open or unsupported in headless env */
      }
    }, 0)
    try {
      const res = await fetch(`/api/fundus/item?id=${encodeURIComponent(hit.sourceId)}`)
      if (res.ok) {
        const full = (await res.json()) as { attribution?: string; caption?: string; license?: string }
        setLightboxItem((cur) =>
          cur && cur.sourceId === hit.sourceId
            ? {
                ...cur,
                caption: full.caption ?? cur.caption,
                license: full.license ?? cur.license,
                attribution: full.attribution ?? '',
              }
            : cur,
        )
      }
    } catch {
      /* keep card metadata */
    }
  }

  const closeLightbox = () => {
    try {
      dialogRef.current?.close?.()
    } catch {
      /* ignore */
    }
    setLightboxItem(null)
  }

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return
    setBusy(true)
    setNotice(null)
    let okCount = 0
    try {
      for (let i = 0; i < fileList.length; i++) {
        const file = fileList[i]
        if (!file) continue
        const fileBase64 = await readBrowserFileBase64(file)
        if (!fileBase64) continue
        const res = await fetch('/api/fundus/ingest', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            op: 'ingest',
            filename: file.name,
            fileBase64,
            ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
            ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
          }),
        })
        if (res.ok) okCount += 1
      }
      await load(query, filter)
      await loadUnimportedMissions(resolvedCwd)
      setNotice(t(locale, 'importedCount').replace('{count}', String(okCount)))
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  const handleImportPath = async () => {
    const trimmed = importPathDraft.trim()
    if (!trimmed) return
    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'ingest',
          filePath: trimmed,
          ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
          ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        ingestedSources?: number
        sourceId?: string
        message?: string
      }
      if (!res.ok || json.ok === false) {
        setNotice(json.message ?? `HTTP ${res.status}`)
      } else {
        const count = json.ingestedSources ?? (json.sourceId ? 1 : 0)
        setImportPathDraft('')
        await load(query, filter)
        await loadUnimportedMissions(resolvedCwd)
        setNotice(t(locale, 'importedCount').replace('{count}', String(count)))
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  const handleImportWebMission = async (missionId?: string) => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'import_mission',
          ...(missionId ? { missionId } : { importAll: true }),
          ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
          ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        importedSources?: number
        message?: string
      }
      if (!res.ok || json.ok === false) {
        setNotice(json.message ?? `HTTP ${res.status}`)
      } else {
        await load(query, filter)
        await loadUnimportedMissions(resolvedCwd)
        setNotice(
          t(locale, 'importedMissionCount').replace(
            '{sources}',
            String(json.importedSources ?? 0),
          ),
        )
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  const handleInsertMediaIntoGalley = async (hit: Hit) => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'stage_media',
          sourceId: hit.sourceId,
          insertBlock: true,
          ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
          ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        assetId?: string
        message?: string
      }
      if (!res.ok || json.ok === false) {
        setNotice(json.message ?? `HTTP ${res.status}`)
      } else {
        setNotice(t(locale, 'insertedNotice').replace('{assetId}', String(json.assetId ?? 'a1')))
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Stage failed')
    } finally {
      setBusy(false)
    }
  }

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

  const isDeUi = locale === 'de'
  const openStudioOrgan = (organ: 'galley' | 'fundus' | 'plates') => {
    if (organ === 'fundus') return
    try {
      window.dispatchEvent(new CustomEvent('ivory:open-organ', { detail: { organ } }))
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="dsh-fundus-pane">
      <div className="dsh-fundus-head">
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            data-testid="fundus-organ-header-strip"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 2,
              padding: 2,
              borderRadius: 7,
              background: 'var(--ivory-desk, #EFE9DF)',
              border: '1px solid var(--ivory-line, #E3DCD0)',
            }}
          >
            {(
              [
                { id: 'galley', icon: '📄', label: isDeUi ? 'Setzerei' : 'Galley' },
                { id: 'fundus', icon: '🏛️', label: 'Fundus' },
                { id: 'plates', icon: '📐', label: isDeUi ? 'Bildtafeln' : 'Plates' },
              ] as const
            ).map((org) => {
              const active = org.id === 'fundus'
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => openStudioOrgan(org.id)}
                  style={{
                    color: active ? 'var(--ivory-ink, #1C1917)' : 'var(--ivory-ink-muted, #57534E)',
                    background: active ? 'var(--ivory-paper, #FAF7F2)' : 'transparent',
                    border: active
                      ? '1px solid var(--ivory-line-strong, #CFC6B8)'
                      : '1px solid transparent',
                    borderRadius: 5,
                    padding: '2px 6px',
                    fontSize: 11,
                    fontWeight: active ? 600 : 500,
                    cursor: active ? 'default' : 'pointer',
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {org.icon} {org.label}
                </button>
              )
            })}
          </span>
          <span>{formatStats(locale, stats)}</span>
        </span>
        <span style={{ display: 'inline-flex', gap: 4 }}>
          <button
            type="button"
            className="dsh-fundus-btn"
            data-testid="fundus-import-toggle"
            onClick={() => setShowImport((v) => !v)}
          >
            {t(locale, 'importBtn')}
          </button>
          <button
            type="button"
            className="dsh-fundus-refresh"
            title={t(locale, 'refresh')}
            onClick={() => refreshAll()}
          >
            ↻
          </button>
        </span>
      </div>

      {unimportedMissions.length > 0 ? (
        <div className="dsh-fundus-import" data-testid="fundus-unimported-missions">
          <span style={{ color: 'var(--f-muted)', fontSize: 12 }}>
            {t(locale, 'unimportedMissionsHint').replace(
              '{count}',
              String(unimportedMissions.length),
            )}
          </span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center' }}>
            {unimportedMissions.length > 1 ? (
              <button
                type="button"
                className="dsh-fundus-btn"
                disabled={busy}
                style={{ fontWeight: 600, borderColor: '#3D6B4F', color: '#3D6B4F' }}
                onClick={() => void handleImportWebMission(undefined)}
              >
                {isDeUi ? `Alle ${unimportedMissions.length} übernehmen` : `Import all ${unimportedMissions.length}`}
              </button>
            ) : null}
            {unimportedMissions.map((m) => {
              const shortTitle =
                m.title && m.title.length > 28 ? `${m.title.slice(0, 27)}…` : m.title || m.missionId
              return (
                <button
                  key={m.missionId}
                  type="button"
                  className="dsh-fundus-btn"
                  disabled={busy}
                  data-testid={`fundus-import-mission-${m.missionId}`}
                  title={`${m.title} (${m.unimportedPageCount}/${m.fullPageCount})`}
                  onClick={() => void handleImportWebMission(m.missionId)}
                >
                  + {shortTitle} ({m.unimportedPageCount})
                </button>
              )
            })}
          </div>
        </div>
      ) : null}

      {showImport ? (
        <div className="dsh-fundus-import" data-testid="fundus-import-bar">
          <label style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
            <span style={{ fontWeight: 600 }}>{t(locale, 'importFilesLabel')}</span>
            <input
              type="file"
              multiple
              disabled={busy}
              accept=".md,.txt,.wiki,.csv,.json,.docx,.odt,.pdf,.png,.jpg,.jpeg,.gif,.webp,.svg"
              onChange={(e: { target: { files: FileList | null; value: string } }) => {
                void handleUploadFiles(e.target.files)
                e.target.value = ''
              }}
            />
          </label>
          <div style={{ display: 'flex', gap: 4 }}>
            <input
              className="dsh-fundus-path-in"
              value={importPathDraft}
              placeholder={t(locale, 'importPathPlaceholder')}
              disabled={busy}
              onChange={(e: { target: { value: string } }) => setImportPathDraft(e.target.value)}
              onKeyDown={(e: { key: string }) => {
                if (e.key === 'Enter') void handleImportPath()
              }}
            />
            <button
              type="button"
              className="dsh-fundus-btn"
              disabled={busy || !importPathDraft.trim()}
              onClick={() => void handleImportPath()}
            >
              {t(locale, 'importPathAction')}
            </button>
          </div>
        </div>
      ) : null}

      {notice ? (
        <div className="dsh-fundus-notice" data-testid="fundus-notice">
          <span>{notice}</span>
          <button type="button" className="dsh-fundus-btn" onClick={() => setNotice(null)}>
            ✕
          </button>
        </div>
      ) : null}

      <input
        className="dsh-fundus-search"
        value={query}
        placeholder={t(locale, 'searchPlaceholder')}
        onChange={(e: { target: { value: string } }) => setQuery(e.target.value)}
      />
      <div className="dsh-fundus-pills" style={{ justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
          {pills.map(([id, label]) => (
            <button key={id} type="button" className={filter === id ? 'is-active' : ''} onClick={() => setFilter(id)}>
              {label}
            </button>
          ))}
          {activeCourseTag ? (
            <button
              type="button"
              className={courseOnly ? 'is-active' : ''}
              onClick={() => setCourseOnly((v) => !v)}
              title={activeCourseTag}
            >
              {courseOnly ? t(locale, 'scopeCourse') : t(locale, 'scopeAll')}
            </button>
          ) : null}
        </span>
        <select
          className="dsh-fundus-btn"
          value={sortBy}
          onChange={(e: { target: { value: string } }) =>
            setSortBy(e.target.value === 'alpha' ? 'alpha' : 'newest')
          }
          style={{ padding: '2px 6px' }}
        >
          <option value="newest">{t(locale, 'sortNewest')}</option>
          <option value="alpha">{t(locale, 'sortAlpha')}</option>
        </select>
      </div>
      <div className="dsh-fundus-list">
        {!hits.length ? <p className="dsh-fundus-empty">{t(locale, 'empty')}</p> : null}
        {[...hits]
          .sort((a, b) => {
            if (sortBy === 'alpha') return String(a.title ?? '').localeCompare(String(b.title ?? ''))
            // Boost active-course-tagged & chat-upload items to top on browse when timestamps tie
            if (!query.trim()) {
              const aCourse = activeCourseTag && a.tags?.includes(activeCourseTag) ? 1 : 0
              const bCourse = activeCourseTag && b.tags?.includes(activeCourseTag) ? 1 : 0
              if (bCourse !== aCourse) return bCourse - aCourse
            }
            const ta = String((a as any).updatedAt ?? '')
            const tb = String((b as any).updatedAt ?? '')
            if (ta && tb && tb !== ta) return tb.localeCompare(ta)
            return 0
          })
          .map((hit) => (
          <article key={hit.id} className="dsh-fundus-card" onClick={() => void expand(hit)}>
            {hit.kind === 'media' ? (
              <img
                className="dsh-fundus-media-preview"
                src={`/api/fundus/blob?sourceId=${encodeURIComponent(hit.sourceId)}`}
                alt={hit.title}
                onClick={(e: { stopPropagation: () => void }) => {
                  e.stopPropagation()
                  void openLightbox(hit)
                }}
              />
            ) : null}
            <div className="dsh-fundus-card-body">
              <header>
                <strong>{hit.title}</strong>
                <span className="dsh-fundus-actions">
                  {hit.kind === 'media' && (resolvedCwd || cleanSessionId) ? (
                    <button
                      type="button"
                      className="dsh-fundus-btn"
                      disabled={busy}
                      onClick={(e: { stopPropagation: () => void }) => {
                        e.stopPropagation()
                        void handleInsertMediaIntoGalley(hit)
                      }}
                    >
                      {t(locale, 'insertIntoDoc')}
                    </button>
                  ) : null}
                  <button
                    type="button"
                    className="dsh-fundus-btn"
                    title={t(locale, 'refInChat')}
                    onClick={(e: { stopPropagation: () => void }) => {
                      e.stopPropagation()
                      insertFundusRefInComposer(hit.id, hit.title)
                    }}
                  >
                    💬
                  </button>
                  <button
                    type="button"
                    className="dsh-fundus-id"
                    title={t(locale, 'copyId')}
                    onClick={(e: { stopPropagation: () => void }) => {
                      e.stopPropagation()
                      void navigator.clipboard?.writeText(hit.id)
                    }}
                  >
                    {hit.id}
                  </button>
                </span>
              </header>
              <div className="dsh-fundus-meta">
                {hit.kind === 'passage'
                  ? hit.locator
                  : hit.kind === 'source'
                    ? `${hit.passageCount ?? 0} passages`
                    : `${hit.widthPx ?? '?'}×${hit.heightPx ?? '?'} · ${hit.mimeType}`}
              </div>
              <p style={{ margin: '4px 0' }}>{hit.kind === 'media' ? hit.caption : hit.snippet}</p>
              <footer>
                {hit.tags?.includes('chat-attachment') ? (
                  <span className="dsh-fundus-chat-upload-pill">{t(locale, 'chatUpload')}</span>
                ) : null}
                {hit.license}
                {hit.tags?.length
                  ? ` · ${hit.tags.filter((tag) => tag !== 'chat-attachment').join(', ')}`
                  : ''}
              </footer>
              {expanded === hit.id && detail ? <pre className="dsh-fundus-detail">{detail}</pre> : null}
            </div>
          </article>
        ))}
      </div>

      <dialog
        ref={dialogRef as unknown as undefined}
        className="dsh-fundus-dialog"
        onClose={() => setLightboxItem(null)}
        onClick={(e: { target: unknown; currentTarget: unknown }) => {
          if (e.target === e.currentTarget) closeLightbox()
        }}
      >
        {lightboxItem ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <strong>{lightboxItem.title}</strong>
              <button type="button" className="dsh-fundus-btn" onClick={closeLightbox}>
                ✕ {t(locale, 'closeLightbox')}
              </button>
            </div>
            <img
              src={`/api/fundus/blob?sourceId=${encodeURIComponent(lightboxItem.sourceId)}`}
              alt={lightboxItem.title}
              style={{ maxWidth: '86vw', maxHeight: '68vh', objectFit: 'contain', background: 'var(--f-desk)' }}
            />
            <div className="dsh-fundus-meta">
              {`${lightboxItem.widthPx ?? '?'}×${lightboxItem.heightPx ?? '?'} · ${lightboxItem.mimeType ?? ''}`}
              {lightboxItem.license ? ` · ${lightboxItem.license}` : ''}
              {lightboxItem.attribution ? ` · ${lightboxItem.attribution}` : ''}
            </div>
            {lightboxItem.caption ? <div style={{ fontSize: 12 }}>{lightboxItem.caption}</div> : null}
            {lightboxItem.tags?.length ? (
              <div className="dsh-fundus-meta">{lightboxItem.tags.join(', ')}</div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </div>
  )
}
