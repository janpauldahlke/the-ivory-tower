/**
 * dsh-fundus — Human Library pane orchestrator.
 * Source-first browse, grouped FTS5 search, Type + multi-tag AND/OR filtering,
 * lazy passage reading, responsive MediaGrid, and native top-layer lightbox.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  formatTagLabel,
  isWorkspaceMatchingTag,
  orderTagFacets,
  type LibraryItem,
  type LibrarySortKey,
  type LibraryTagMode,
  type LibraryTypeFilter,
  type TagFacet,
} from '../core/libraryViewModel.ts'
import { formatStats, t } from '../shared/i18n.ts'
import { useFundusLocale, type LocaleContextLike } from './locale.ts'
import { MediaGrid, MediaLightbox, MediaRowCard } from './MediaGrid.tsx'
import { SourceCard } from './SourceCard.tsx'

type SessionSnapEntry = {
  cwd?: string | null
  busy?: boolean
  isBusy?: boolean
  running?: boolean
}

export interface FundusSlotProps {
  ctx?: LocaleContextLike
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

type UnimportedMission = {
  missionId: string
  title: string
  unimportedPageCount: number
  fullPageCount: number
}

type VisionModelOption = {
  id: string
  provider: string
  model: string
  label: string
  isLocal: boolean
}

type VisionStatusSnap = {
  tier: 'local' | 'cloud' | 'none'
  models: VisionModelOption[]
  preferredLocal: VisionModelOption | null
  preferredCloud: VisionModelOption | null
  untaggedCount: number
  progress: {
    running: boolean
    done: number
    total: number
    tagged: number
    failed: number
    model: string
  }
}

const PAGE_LIMIT = 50
const DEFAULT_VISIBLE_TAGS = 8

function useNoopSessions<T>(
  selector: (snap: { byId?: Record<string, SessionSnapEntry | undefined> }) => T,
): T {
  return selector({ byId: {} })
}

function useNoopWorkspaces<T>(
  selector: (snap: {
    items?: ReadonlyArray<{ path?: string | null; sessionIds?: readonly string[] }>
  }) => T,
): T {
  return selector({ items: [] })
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

function deriveWorkspaceTag(cwd: string | null): string | null {
  if (!cwd) return null
  const leaf = cwd.replace(/[\\/]+$/, '').split(/[\\/]/).pop() || ''
  return (
    leaf
      .replace(/ä/gi, 'ae')
      .replace(/ö/gi, 'oe')
      .replace(/ü/gi, 'ue')
      .replace(/ß/gi, 'ss')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || null
  )
}

export function FundusPane(props: FundusSlotProps = {}) {
  const {
    ctx,
    sessionId: rawSessionId,
    useSessions = useNoopSessions,
    useWorkspaces = useNoopWorkspaces,
  } = props

  const locale = useFundusLocale(ctx)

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
  const activeWorkspaceTag = useMemo(() => deriveWorkspaceTag(resolvedCwd), [resolvedCwd])

  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<LibraryTypeFilter>('all')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [tagMode, setTagMode] = useState<LibraryTagMode>('and')
  const [sortBy, setSortBy] = useState<LibrarySortKey>('newest')
  const [userPickedSort, setUserPickedSort] = useState(false)
  const [showAllTags, setShowAllTags] = useState(false)

  const [items, setItems] = useState<LibraryItem[]>([])
  const [tagFacets, setTagFacets] = useState<TagFacet[]>([])
  const [hasMore, setHasMore] = useState(false)
  const [stats, setStats] = useState({ sources: 0, passages: 0, media: 0 })
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [showImport, setShowImport] = useState(false)
  const [importPathDraft, setImportPathDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [lightboxItem, setLightboxItem] = useState<(LibraryItem & { attribution?: string }) | null>(
    null,
  )
  const [unimportedMissions, setUnimportedMissions] = useState<UnimportedMission[]>([])
  const [visionStatus, setVisionStatus] = useState<VisionStatusSnap | null>(null)
  const [selectedVisionModelId, setSelectedVisionModelId] = useState<string>('')
  const [autoTagging, setAutoTagging] = useState(false)

  const fetchVisionStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/fundus/vision/status')
      if (!res.ok) return
      const data = (await res.json()) as VisionStatusSnap & { ok?: boolean }
      if (data?.ok) {
        setVisionStatus(data)
        setSelectedVisionModelId((cur) => {
          if (cur && data.models.some((m) => m.id === cur)) return cur
          return data.preferredLocal?.id ?? data.preferredCloud?.id ?? ''
        })
      }
    } catch {
      /* fail-open when offline */
    }
  }, [])

  useEffect(() => {
    if (typeFilter === 'images') {
      void fetchVisionStatus()
    }
  }, [typeFilter, fetchVisionStatus])

  const handleAutoTag = useCallback(async () => {
    if (!visionStatus || autoTagging) return
    const chosen =
      visionStatus.models.find((m) => m.id === selectedVisionModelId) ??
      visionStatus.preferredLocal ??
      visionStatus.preferredCloud
    if (!chosen) return
    setAutoTagging(true)
    const pollId = setInterval(() => {
      void fetchVisionStatus()
    }, 1500)
    try {
      const res = await fetch('/api/fundus/media/auto-tag', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ provider: chosen.provider, model: chosen.model }),
      })
      const data = (await res.json()) as { ok?: boolean; tagged?: number; message?: string }
      if (data?.ok) {
        setNotice(t(locale, 'autoTagDoneNotice').replace('{tagged}', String(data.tagged ?? 0)))
      } else if (data?.message) {
        setNotice(data.message)
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : String(err))
    } finally {
      clearInterval(pollId)
      setAutoTagging(false)
      void fetchVisionStatus()
      void refreshNowRef.current?.()
    }
  }, [visionStatus, autoTagging, selectedVisionModelId, fetchVisionStatus, locale])

  const handleCancelAutoTag = useCallback(async () => {
    try {
      await fetch('/api/fundus/media/auto-tag', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ cancel: true }),
      })
    } catch {
      /* ignore */
    }
  }, [])

  const handleSaveMedia = useCallback(
    async (input: { sourceId: string; title: string; caption: string; tags: string[] }) => {
      try {
        const res = await fetch('/api/fundus/media/update', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(input),
        })
        const data = (await res.json()) as { ok?: boolean; message?: string }
        if (!res.ok || !data?.ok) {
          setNotice(data?.message ?? 'Failed to save metadata')
          return false
        }
        setLightboxItem((cur) =>
          cur && cur.sourceId === input.sourceId
            ? { ...cur, title: input.title, caption: input.caption, tags: input.tags }
            : cur,
        )
        setNotice(t(locale, 'savedNotice'))
        void refreshNowRef.current?.()
        void fetchVisionStatus()
        return true
      } catch {
        return false
      }
    },
    [locale, fetchVisionStatus],
  )

  const refreshNowRef = useRef<(() => Promise<void>) | null>(null)

  const isSearch = query.trim().length > 0 && query.trim() !== '*'
  const effectiveSort: LibrarySortKey =
    isSearch && !userPickedSort
      ? 'relevance'
      : !isSearch && sortBy === 'relevance'
        ? 'newest'
        : sortBy

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const prevSessionBusy = useRef(sessionBusy)
  const stateRef = useRef({
    query,
    typeFilter,
    selectedTags,
    tagMode,
    effectiveSort,
  })
  stateRef.current = { query, typeFilter, selectedTags, tagMode, effectiveSort }

  const fetchLibrary = useCallback(
    async (
      params: {
        query: string
        typeFilter: LibraryTypeFilter
        selectedTags: readonly string[]
        tagMode: LibraryTagMode
        sort: LibrarySortKey
        offset?: number
        append?: boolean
      },
    ) => {
      try {
        const qs = new URLSearchParams()
        if (params.query.trim()) qs.set('q', params.query.trim())
        if (params.typeFilter !== 'all') qs.set('type', params.typeFilter)
        if (params.selectedTags.length > 0) {
          qs.set('tags', params.selectedTags.join(','))
          qs.set('tagMode', params.tagMode)
        }
        qs.set('sort', params.sort)
        qs.set('limit', String(PAGE_LIMIT))
        if (params.offset && params.offset > 0) qs.set('offset', String(params.offset))

        const res = await fetch(`/api/fundus/library?${qs.toString()}`)
        if (!res.ok) {
          if (!params.append) setItems([])
          return
        }
        const json = (await res.json()) as {
          items?: LibraryItem[]
          tagFacets?: TagFacet[]
          hasMore?: boolean
          stats?: typeof stats
        }
        const nextItems = Array.isArray(json.items) ? json.items : []
        setItems((cur) => (params.append ? [...cur, ...nextItems] : nextItems))
        if (Array.isArray(json.tagFacets)) setTagFacets(json.tagFacets)
        setHasMore(Boolean(json.hasMore))
        if (json.stats) setStats(json.stats)
      } catch {
        if (!params.append) setItems([])
      }
    },
    [],
  )

  const loadUnimportedMissions = useCallback(async (cwd: string | null) => {
    if (!cwd) {
      setUnimportedMissions([])
      return
    }
    try {
      const res = await fetch(`/api/fundus/unimported-missions?cwd=${encodeURIComponent(cwd)}`)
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
    const s = stateRef.current
    void fetchLibrary({
      query: s.query,
      typeFilter: s.typeFilter,
      selectedTags: s.selectedTags,
      tagMode: s.tagMode,
      sort: s.effectiveSort,
    })
    void loadUnimportedMissions(resolvedCwd)
  }, [fetchLibrary, loadUnimportedMissions, resolvedCwd])
  refreshNowRef.current = async () => {
    refreshAll()
  }

  // Debounced reload when query / filters / sort change
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      void fetchLibrary({
        query,
        typeFilter,
        selectedTags,
        tagMode,
        sort: effectiveSort,
      })
    }, 140)
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [query, typeFilter, selectedTags, tagMode, effectiveSort, fetchLibrary])

  // Refresh on cwd transitions
  useEffect(() => {
    void loadUnimportedMissions(resolvedCwd)
    refreshAll()
  }, [resolvedCwd, loadUnimportedMissions, refreshAll])

  // Refresh on turn completion (session busy true -> false)
  useEffect(() => {
    const wasBusy = prevSessionBusy.current
    prevSessionBusy.current = sessionBusy
    if (wasBusy && !sessionBusy) refreshAll()
  }, [sessionBusy, refreshAll])

  // Refresh on window focus / visibilitychange
  useEffect(() => {
    const onFocus = () => refreshAll()
    const onVis = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'visible') {
        refreshAll()
      }
    }
    if (typeof window !== 'undefined') window.addEventListener('focus', onFocus)
    if (typeof document !== 'undefined') document.addEventListener('visibilitychange', onVis)
    return () => {
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
      if (typeof document !== 'undefined') document.removeEventListener('visibilitychange', onVis)
    }
  }, [refreshAll])

  const handleQueryChange = (val: string) => {
    const wasSearch = query.trim().length > 0
    const nextSearch = val.trim().length > 0
    setQuery(val)
    if (wasSearch !== nextSearch) {
      setUserPickedSort(false)
      if (!nextSearch && sortBy === 'relevance') setSortBy('newest')
    }
  }

  const toggleTag = (tag: string) => {
    const norm = tag.trim().toLowerCase()
    if (!norm) return
    setSelectedTags((cur) =>
      cur.some((c) => c.toLowerCase() === norm)
        ? cur.filter((c) => c.toLowerCase() !== norm)
        : [...cur, norm],
    )
  }

  const resetFilters = () => {
    setQuery('')
    setTypeFilter('all')
    setSelectedTags([])
    setTagMode('and')
    setSortBy('newest')
    setUserPickedSort(false)
  }

  const handleLoadMore = async () => {
    if (loadingMore || !hasMore) return
    setLoadingMore(true)
    try {
      await fetchLibrary({
        query,
        typeFilter,
        selectedTags,
        tagMode,
        sort: effectiveSort,
        offset: items.length,
        append: true,
      })
    } finally {
      setLoadingMore(false)
    }
  }

  const openLightbox = async (item: LibraryItem) => {
    setLightboxItem(item)
    try {
      const res = await fetch(`/api/fundus/item?id=${encodeURIComponent(item.sourceId)}`)
      if (res.ok) {
        const full = (await res.json()) as {
          attribution?: string
          caption?: string
          license?: string
        }
        setLightboxItem((cur) =>
          cur && cur.sourceId === item.sourceId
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
      refreshAll()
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
        refreshAll()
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
        refreshAll()
        setNotice(
          t(locale, 'importedMissionCount').replace('{sources}', String(json.importedSources ?? 0)),
        )
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setBusy(false)
    }
  }

  const handleInsertMediaIntoGalley = async (item: LibraryItem) => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'stage_media',
          sourceId: item.sourceId,
          insertBlock: true,
          ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
          ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        code?: string
        assetId?: string
        message?: string
      }
      if (!res.ok || json.ok === false) {
        setNotice(
          json.code === 'NO_ACTIVE_PACKET'
            ? t(locale, 'noActiveDocNotice')
            : (json.message ?? `HTTP ${res.status}`),
        )
      } else {
        setNotice(t(locale, 'insertedNotice').replace('{assetId}', String(json.assetId ?? 'a1')))
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Stage failed')
    } finally {
      setBusy(false)
    }
  }

  const handleInsertPassageIntoGalley = async (passageId: string) => {
    setBusy(true)
    setNotice(null)
    try {
      const res = await fetch('/api/fundus/ingest', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          op: 'insert_passage',
          passageId,
          ...(resolvedCwd ? { cwd: resolvedCwd } : {}),
          ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
        }),
      })
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean
        code?: string
        blockId?: string
        message?: string
      }
      if (!res.ok || json.ok === false) {
        setNotice(
          json.code === 'NO_ACTIVE_PACKET'
            ? t(locale, 'noActiveDocNotice')
            : (json.message ?? `HTTP ${res.status}`),
        )
      } else {
        setNotice(t(locale, 'insertedQuoteNotice'))
      }
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Insert failed')
    } finally {
      setBusy(false)
    }
  }

  const orderedTags = useMemo(
    () => orderTagFacets(tagFacets, { activeWorkspaceTag, selectedTags }),
    [tagFacets, activeWorkspaceTag, selectedTags],
  )
  const visibleTags = showAllTags ? orderedTags : orderedTags.slice(0, DEFAULT_VISIBLE_TAGS)
  const hiddenTagCount = Math.max(0, orderedTags.length - visibleTags.length)
  const selectedSet = useMemo(
    () => new Set(selectedTags.map((s) => s.toLowerCase())),
    [selectedTags],
  )

  const hasActiveFilters = isSearch || typeFilter !== 'all' || selectedTags.length > 0
  const canInsertMedia = Boolean(resolvedCwd || cleanSessionId)

  const typePills: Array<[LibraryTypeFilter, string]> = [
    ['all', t(locale, 'typeAll')],
    ['documents', t(locale, 'typeDocuments')],
    ['web', t(locale, 'typeWeb')],
    ['images', t(locale, 'typeImages')],
  ]

  return (
    <div className="dsh-fundus-pane" data-dsh-fundus="">
      <div className="dsh-fundus-head">
        <span>{formatStats(locale, stats)}</span>
        <span className="dsh-fundus-actions">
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
          <span className="dsh-fundus-meta">
            {t(locale, 'unimportedMissionsHint').replace(
              '{count}',
              String(unimportedMissions.length),
            )}
          </span>
          <div className="dsh-fundus-actions">
            {unimportedMissions.length > 1 ? (
              <button
                type="button"
                className="dsh-fundus-btn dsh-fundus-btn-accent"
                disabled={busy}
                onClick={() => void handleImportWebMission(undefined)}
              >
                {t(locale, 'importAllMissions').replace(
                  '{count}',
                  String(unimportedMissions.length),
                )}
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
          <label className="dsh-fundus-upload-label">
            <span>{t(locale, 'importFilesLabel')}</span>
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
          <div className="dsh-fundus-path-row">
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

      <div className="dsh-fundus-search-wrap">
        <input
          className="dsh-fundus-search"
          value={query}
          placeholder={t(locale, 'searchPlaceholder')}
          onChange={(e: { target: { value: string } }) => handleQueryChange(e.target.value)}
        />
        {query ? (
          <button
            type="button"
            className="dsh-fundus-search-clear"
            title={t(locale, 'clearSearch')}
            onClick={() => handleQueryChange('')}
          >
            ✕
          </button>
        ) : null}
      </div>

      <div className="dsh-fundus-controls">
        <div className="dsh-fundus-pills" role="tablist">
          {typePills.map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={typeFilter === id}
              className={typeFilter === id ? 'is-active' : ''}
              onClick={() => setTypeFilter(id)}
            >
              {label}
            </button>
          ))}
        </div>
        <select
          className="dsh-fundus-sort"
          aria-label={t(locale, 'sortLabel')}
          value={effectiveSort}
          onChange={(e: { target: { value: string } }) => {
            const v = e.target.value as LibrarySortKey
            setSortBy(v)
            setUserPickedSort(true)
          }}
        >
          {isSearch ? <option value="relevance">{t(locale, 'sortRelevance')}</option> : null}
          <option value="newest">{t(locale, 'sortNewest')}</option>
          <option value="title">{t(locale, 'sortTitle')}</option>
          <option value="type">{t(locale, 'sortType')}</option>
          <option value="length">{t(locale, 'sortLength')}</option>
        </select>
      </div>

      {orderedTags.length > 0 ? (
        <div className="dsh-fundus-tags-bar" data-testid="fundus-tags-bar">
          {visibleTags.map((f) => {
            const active = selectedSet.has(f.tag.toLowerCase())
            const isWs = isWorkspaceMatchingTag(f.tag, activeWorkspaceTag)
            return (
              <button
                key={f.tag}
                type="button"
                className={`dsh-fundus-tag-chip${active ? ' is-active' : ''}${isWs ? ' is-workspace' : ''}`}
                title={`${f.tag} (${f.count})`}
                onClick={() => toggleTag(f.tag)}
              >
                {formatTagLabel(f.tag)}
              </button>
            )
          })}
          {hiddenTagCount > 0 ? (
            <button
              type="button"
              className="dsh-fundus-tag-chip dsh-fundus-tag-more"
              onClick={() => setShowAllTags(true)}
            >
              {t(locale, 'moreTags').replace('{count}', String(hiddenTagCount))}
            </button>
          ) : showAllTags && orderedTags.length > DEFAULT_VISIBLE_TAGS ? (
            <button
              type="button"
              className="dsh-fundus-tag-chip dsh-fundus-tag-more"
              onClick={() => setShowAllTags(false)}
            >
              {t(locale, 'fewerTags')}
            </button>
          ) : null}
          {selectedTags.length >= 2 ? (
            <button
              type="button"
              className="dsh-fundus-tag-mode"
              data-testid="fundus-tag-mode-toggle"
              onClick={() => setTagMode((m) => (m === 'and' ? 'or' : 'and'))}
            >
              {tagMode === 'and' ? t(locale, 'tagModeAll') : t(locale, 'tagModeAny')}
            </button>
          ) : null}
        </div>
      ) : null}

      <div className="dsh-fundus-list">
        {typeFilter === 'images' && visionStatus && (visionStatus.untaggedCount > 0 || autoTagging || visionStatus.progress.running) ? (
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
              padding: '6px 8px',
              marginBottom: 6,
              borderRadius: 6,
              border: '1px solid var(--f-line)',
              background: 'var(--f-desk)',
              fontSize: 11.5,
            }}
          >
            {autoTagging || visionStatus.progress.running ? (
              <>
                <span>
                  {t(locale, 'autoTagRunning')
                    .replace('{done}', String(visionStatus.progress.done))
                    .replace('{total}', String(visionStatus.progress.total || visionStatus.untaggedCount))}
                </span>
                <button
                  type="button"
                  className="dsh-fundus-btn"
                  onClick={() => void handleCancelAutoTag()}
                >
                  {t(locale, 'autoTagCancel')}
                </button>
              </>
            ) : visionStatus.tier === 'local' ? (
              <button
                type="button"
                className="dsh-fundus-btn dsh-fundus-btn-accent"
                onClick={() => void handleAutoTag()}
              >
                ✨ {t(locale, 'autoTagLocalBtn').replace('{count}', String(visionStatus.untaggedCount))}
              </button>
            ) : visionStatus.tier === 'cloud' ? (
              <>
                <select
                  value={selectedVisionModelId}
                  onChange={(e: { target: { value: string } }) => setSelectedVisionModelId(e.target.value)}
                  className="dsh-fundus-sort"
                >
                  {visionStatus.models.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="dsh-fundus-btn"
                  onClick={() => void handleAutoTag()}
                >
                  ✨ {t(locale, 'autoTagCloudBtn').replace('{count}', String(visionStatus.untaggedCount))}
                </button>
              </>
            ) : (
              <span style={{ opacity: 0.78 }}>{t(locale, 'autoTagNoVisionHint')}</span>
            )}
          </div>
        ) : null}

        {items.length === 0 ? (
          <div className="dsh-fundus-empty-box">
            <p className="dsh-fundus-empty">
              {hasActiveFilters ? t(locale, 'emptyFiltered') : t(locale, 'empty')}
            </p>
            {hasActiveFilters ? (
              <button type="button" className="dsh-fundus-btn" onClick={resetFilters}>
                {t(locale, 'resetFilters')}
              </button>
            ) : null}
          </div>
        ) : typeFilter === 'images' ? (
          <MediaGrid
            items={items}
            locale={locale}
            canInsert={canInsertMedia}
            busy={busy}
            onOpenLightbox={(it) => void openLightbox(it)}
            onInsertIntoGalley={(it) => void handleInsertMediaIntoGalley(it)}
          />
        ) : (
          items.map((item) =>
            item.kind === 'media' ? (
              <MediaRowCard
                key={item.sourceId}
                item={item}
                locale={locale}
                canInsert={canInsertMedia}
                busy={busy}
                selectedTags={selectedTags}
                onOpenLightbox={(it) => void openLightbox(it)}
                onInsertIntoGalley={(it) => void handleInsertMediaIntoGalley(it)}
                onToggleTag={toggleTag}
              />
            ) : (
              <SourceCard
                key={item.sourceId}
                item={item}
                locale={locale}
                isSearch={isSearch}
                expanded={expandedId === item.sourceId}
                selectedTags={selectedTags}
                canInsert={canInsertMedia}
                busy={busy}
                onToggleExpand={(sid) => setExpandedId((cur) => (cur === sid ? null : sid))}
                onToggleTag={toggleTag}
                onInsertPassage={(pasId) => void handleInsertPassageIntoGalley(pasId)}
              />
            ),
          )
        )}

        {hasMore ? (
          <div className="dsh-fundus-load-more">
            <button
              type="button"
              className="dsh-fundus-btn"
              disabled={loadingMore}
              onClick={() => void handleLoadMore()}
            >
              {loadingMore ? t(locale, 'loadingPassages') : t(locale, 'loadMore')}
            </button>
          </div>
        ) : null}
      </div>

      <MediaLightbox
        item={lightboxItem}
        locale={locale}
        canInsert={canInsertMedia}
        busy={busy}
        onClose={() => setLightboxItem(null)}
        onInsertIntoGalley={(it) => void handleInsertMediaIntoGalley(it)}
        onSaveMedia={handleSaveMedia}
      />
    </div>
  )
}
