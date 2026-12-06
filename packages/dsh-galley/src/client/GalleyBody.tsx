/**
 * dsh-galley — Rightbar Pane Body (Spec 04 + M2.5 Workbench CRUD & Review Lock).
 *
 * - Workspace `cwd` bound to active chat via seat props (`sessionId` + `useSessions`).
 * - Rev-tagged HTTP polling (`GET /api/galley/state?rev=N`, 304 no-op, 2 s idle,
 *   1 s post-mutation, 10 s hidden, 2 s retry with amber reconnecting banner).
 * - Header `🔓 Auto` / `🔒 Review` agent-mutation lock + `Accept All` proposals.
 * - Low-friction Mappen & Templates drawer (Open, Rename, Duplicate, Delete, Save-as-Template).
 * - Sheet CRUD + Portrait/Landscape toggle + 1-click Browser Download + Preflight strip.
 * - Inline styles only; zero client-side Typst compiler imports.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import {
  DOWNLOAD_ROUTE,
  EDIT_ROUTE,
  EXPORT_ROUTE,
  HEALTH_ROUTE,
  PROPOSAL_ROUTE_PREFIX,
  STATE_ROUTE,
  type BlockId,
  type ExportFileReceipt,
  type GalleyTemplateBlueprint,
  type SheetId,
  type StateActivePayload,
  type StateResponsePayload,
} from '../shared/types.ts'
import { BlockTray, insertBlockRefInComposer } from './BlockTray.tsx'
import { ProofView } from './ProofView.tsx'
import { getGalleyStrings } from '../shared/i18n.ts'
import {
  computePaneMode,
  nextPollDelayMs,
  shortCwdLabel,
  withCwdQuery,
  type CommitOutcome,
  type NarrowTab,
  type PaneLayoutOverride,
} from './paneModel.ts'

type UseSessions = <T>(selector: (state: {
  byId: Record<string, { cwd?: string | null; title?: string | null } | undefined>
}) => T) => T

function useNoopSessions<T>(selector: (state: { byId: Record<string, never> }) => T): T {
  return selector({ byId: {} })
}

type HealthReceipt = {
  ok: boolean
  arm?: string
  typst?: string
  error?: string
}

const STORAGE_MODE_KEY = 'dsh-galley:layout-override'

function readStoredOverride(): PaneLayoutOverride {
  try {
    const v = globalThis.localStorage?.getItem(STORAGE_MODE_KEY)
    if (v === 'wide' || v === 'narrow' || v === 'auto') return v
  } catch {
    /* ignore storage errors */
  }
  return 'auto'
}

const headerBtn: CSSProperties = {
  color: 'var(--ivory-ink, inherit)',
  background: 'transparent',
  border: '1px solid var(--ivory-line, rgba(128,128,128,0.28))',
  borderRadius: 6,
  padding: '3px 8px',
  fontSize: 11,
  fontWeight: 500,
  cursor: 'pointer',
  lineHeight: 1.35,
  whiteSpace: 'nowrap',
  transition: 'background 120ms ease, border-color 120ms ease',
}

export function GalleyBody(props: {
  sessionId?: string
  useSessions?: UseSessions
} = {}): ReactNode {
  const { sessionId, useSessions = useNoopSessions } = props
  const cleanSessionId = typeof sessionId === 'string' && sessionId.trim() ? sessionId.trim() : null
  const sessionCwd = useSessions((sessions) => {
    if (!cleanSessionId) return null
    const cwd = sessions.byId[cleanSessionId]?.cwd
    return typeof cwd === 'string' && cwd.trim() ? cwd.trim() : null
  })
  const sessionTitle = useSessions((sessions) => {
    if (!cleanSessionId) return null
    const title = sessions.byId[cleanSessionId]?.title
    return typeof title === 'string' && title.trim() ? title.trim() : null
  })

  const rootRef = useRef<HTMLDivElement | null>(null)
  const [paneWidth, setPaneWidth] = useState<number>(520)
  const [layoutOverride, setLayoutOverride] = useState<PaneLayoutOverride>(() => readStoredOverride())
  const [narrowTab, setNarrowTab] = useState<NarrowTab>('proof')

  const [health, setHealth] = useState<HealthReceipt | null>(null)
  const [payload, setPayload] = useState<StateResponsePayload | null>(null)
  const [reconnecting, setReconnecting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [statusToast, setStatusToast] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const [selectedSheetId, setSelectedSheetId] = useState<SheetId>('s1')
  const [selectedBlockId, setSelectedBlockId] = useState<BlockId | null>(null)
  const [focusRequest, setFocusRequest] = useState<{ blockId: BlockId; nonce: number } | null>(null)
  const [colophonDraft, setColophonDraft] = useState('')
  const [editingCustomColophon, setEditingCustomColophon] = useState(false)
  const [showMappenDrawer, setShowMappenDrawer] = useState(false)
  const [renamingPacket, setRenamingPacket] = useState(false)
  const [packetTitleDraft, setPacketTitleDraft] = useState('')
  const [newTitleDraft, setNewTitleDraft] = useState('')
  const [templateSaveDraft, setTemplateSaveDraft] = useState('')
  const [showTemplateSaveInput, setShowTemplateSaveInput] = useState(false)
  const [showExportMenu, setShowExportMenu] = useState(false)
  const [exportedFiles, setExportedFiles] = useState<ExportFileReceipt[] | null>(null)
  const [showPreflightDetails, setShowPreflightDetails] = useState(false)
  // 2026 Paper-First default: hide CMS BlockTray drawer until explicitly toggled
  const [showStructureDrawer, setShowStructureDrawer] = useState(false)

  const localRevRef = useRef<number | null>(null)
  const localPacketIdRef = useRef<string | null>(null)
  const postMutationFlagRef = useRef(false)
  const pollTimerRef = useRef<number | null>(null)
  const healthOkRef = useRef(false)

  useEffect(() => {
    localRevRef.current = null
    localPacketIdRef.current = null
  }, [sessionCwd, cleanSessionId])

  // Track container width for auto wide/narrow split (rAF-throttled + >=4px threshold to prevent resize lag)
  useEffect(() => {
    const el = rootRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    let rafId: number | null = null
    let lastW = 0
    const measure = () => {
      rafId = null
      const w = Math.round(el.getBoundingClientRect().width)
      if (w > 0 && Math.abs(w - lastW) >= 4) {
        lastW = w
        setPaneWidth(w)
      }
    }
    measure()
    const ro = new ResizeObserver(() => {
      if (rafId === null && typeof requestAnimationFrame === 'function') {
        rafId = requestAnimationFrame(measure)
      } else if (typeof requestAnimationFrame !== 'function') {
        measure()
      }
    })
    ro.observe(el)
    return () => {
      ro.disconnect()
      if (rafId !== null && typeof cancelAnimationFrame === 'function') {
        cancelAnimationFrame(rafId)
      }
    }
  }, [])

  const pollOnce = useCallback(async (forceFull = false): Promise<{ hadError: boolean; revAdvanced: boolean }> => {
    try {
      let url = withCwdQuery(STATE_ROUTE, sessionCwd, cleanSessionId)
      const knownRev = forceFull ? null : localRevRef.current
      const knownPid = forceFull ? null : localPacketIdRef.current
      if (knownRev !== null && knownRev > 0) {
        url += `${url.includes('?') ? '&' : '?'}rev=${knownRev}`
        if (knownPid) url += `&knownPacket=${encodeURIComponent(knownPid)}`
      }
      const res = await fetch(url, { cache: 'no-store' })
      if (res.status === 304) {
        setReconnecting(false)
        return { hadError: false, revAdvanced: false }
      }
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`)
      }
      const data = (await res.json()) as StateResponsePayload
      const prevRev = localRevRef.current
      localRevRef.current = data.activePacket ? data.rev : 0
      localPacketIdRef.current = data.activePacket ? data.packetId : null
      setPayload(data)
      setReconnecting(false)
      if (data.activePacket) {
        setSelectedSheetId((cur) => (data.sheetOrder.includes(cur) ? cur : data.activeSheetId))
      }
      return {
        hadError: false,
        revAdvanced: prevRev !== null && data.activePacket && data.rev > prevRev,
      }
    } catch {
      setReconnecting(true)
      return { hadError: true, revAdvanced: false }
    }
  }, [sessionCwd, cleanSessionId])

  // Initial health check + resilient polling loop (Spec 04 §2)
  useEffect(() => {
    let disposed = false

    const probeHealth = async () => {
      try {
        const res = await fetch(HEALTH_ROUTE, { cache: 'no-store' })
        if (!res.ok) throw new Error(`HTTP ${res.status}`)
        const h = (await res.json()) as HealthReceipt
        healthOkRef.current = Boolean(h.ok)
        if (!disposed) setHealth(h)
      } catch (err) {
        healthOkRef.current = false
        if (!disposed) setHealth({ ok: false, error: String(err) })
      }
    }
    void probeHealth()

    const scheduleNext = (delayMs: number) => {
      if (disposed) return
      if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current)
      pollTimerRef.current = window.setTimeout(runTick, delayMs)
    }

    const runTick = async () => {
      if (disposed) return
      const hidden = typeof document !== 'undefined' ? document.hidden : false
      if (hidden) {
        scheduleNext(nextPollDelayMs({ hidden: true, hadError: false, postMutation: false, revAdvanced: false }))
        return
      }
      const wasPostMutation = postMutationFlagRef.current
      postMutationFlagRef.current = false
      const { hadError, revAdvanced } = await pollOnce(false)
      if (hadError) {
        healthOkRef.current = false
        if (!disposed) setHealth({ ok: false, error: 'offline' })
      } else if (!healthOkRef.current) {
        void probeHealth()
      }
      const delay = nextPollDelayMs({
        hidden: false,
        hadError,
        postMutation: wasPostMutation,
        revAdvanced,
      })
      scheduleNext(delay)
    }

    void runTick()

    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) {
        void runTick()
      }
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility)
    }

    return () => {
      disposed = true
      if (pollTimerRef.current !== null) window.clearTimeout(pollTimerRef.current)
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility)
      }
    }
  }, [pollOnce])

  const postJsonDetailed = useCallback(
    async (
      path: string,
      body: Record<string, unknown>,
      refreshFull = false,
    ): Promise<{ ok: boolean; status: number; data: Record<string, unknown> | null }> => {
      setBusy(true)
      setActionError(null)
      try {
        const payloadWithCtx: Record<string, unknown> = {
          ...body,
          ...(sessionCwd ? { cwd: sessionCwd } : {}),
          ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
        }
        const res = await fetch(withCwdQuery(path, sessionCwd, cleanSessionId), {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payloadWithCtx),
        })
        const data = (await res.json().catch(() => ({}))) as Record<string, unknown>
        if (!res.ok || data.ok === false) {
          const msg = typeof data.message === 'string' ? data.message : `HTTP ${res.status}`
          setActionError(`${data.code ?? 'ERROR'}: ${msg}`)
          if (res.status === 409) {
            await pollOnce(true)
          }
          return { ok: false, status: res.status, data }
        }
        postMutationFlagRef.current = true
        await pollOnce(refreshFull)
        return { ok: true, status: res.status, data }
      } catch (err) {
        setReconnecting(true)
        setActionError(err instanceof Error ? err.message : String(err))
        return { ok: false, status: 0, data: null }
      } finally {
        setBusy(false)
      }
    },
    [pollOnce, sessionCwd, cleanSessionId],
  )

  const postJson = useCallback(
    async (path: string, body: Record<string, unknown>, refreshFull = false): Promise<Record<string, unknown> | null> => {
      const out = await postJsonDetailed(path, body, refreshFull)
      return out.ok ? out.data : null
    },
    [postJsonDetailed],
  )

  const handleOpenTemplate = async (bp: GalleyTemplateBlueprint | string, customTitle?: string) => {
    setShowMappenDrawer(false)
    const templateId = typeof bp === 'string' ? bp : bp.id
    const defaultTitle =
      typeof bp !== 'string'
        ? bp.title
        : templateId === 'worksheet'
          ? 'Problem Sheet'
          : templateId === 'rfc'
            ? 'Engineering RFC'
            : 'Document'
    const defaultColophon =
      typeof bp !== 'string' && bp.colophon !== undefined ? bp.colophon : 'eu-ai-reviewed'
    localRevRef.current = null
    const res = await postJson(
      EDIT_ROUTE,
      {
        op: 'open',
        template: templateId,
        title: customTitle?.trim() || defaultTitle,
        colophon: defaultColophon,
      },
      true,
    )
    if (res) setNewTitleDraft('')
  }

  const handleSwitchPacket = async (packetId: string) => {
    setShowMappenDrawer(false)
    localRevRef.current = null
    await postJson(EDIT_ROUTE, { op: 'open', id: packetId }, true)
  }

  const handleDeletePacket = async (packetId: string) => {
    localRevRef.current = null
    await postJson(EDIT_ROUTE, { op: 'packet-delete', packetId }, true)
  }

  const activeData: StateActivePayload | null = payload && payload.activePacket ? payload : null

  const activeSheet = useMemo(() => {
    if (!activeData) return null
    return activeData.sheets.find((s) => s.id === selectedSheetId) ?? activeData.sheets[0] ?? null
  }, [activeData, selectedSheetId])

  const allBlockIds = useMemo(() => {
    if (!activeData) return []
    const ids: BlockId[] = []
    for (const s of activeData.sheets) {
      for (const b of s.blocks) ids.push(b.id)
    }
    return ids
  }, [activeData])

  const pendingProposalCount = useMemo(() => {
    if (!activeData) return 0
    let n = 0
    for (const s of activeData.sheets) {
      for (const p of s.proposals) {
        if (p.status === 'pending') n += 1
      }
    }
    return n
  }, [activeData])

  const openSheetAnnotations = useMemo(() => {
    return (activeSheet?.annotations ?? []).filter((a) => !a.resolved)
  }, [activeSheet])

  const activeFooterMode = useMemo(() => {
    if (editingCustomColophon) return 'custom'
    const c = activeData?.colophon
    if (!c) return 'off'
    if (c === true) return 'default'
    const low = c.trim().toLowerCase()
    if (low === 'eu-ai-reviewed' || low === 'reviewed') return 'eu-ai-reviewed'
    if (low === 'eu-ai-draft' || low === 'draft') return 'eu-ai-draft'
    return 'custom'
  }, [activeData?.colophon, editingCustomColophon])

  const paneMode = computePaneMode(paneWidth, layoutOverride)

  const setOverridePersisted = (next: PaneLayoutOverride) => {
    setLayoutOverride(next)
    try {
      globalThis.localStorage?.setItem(STORAGE_MODE_KEY, next)
    } catch {
      /* ignore */
    }
  }

  const handleMoveBlock = async (sheetId: SheetId, blockId: BlockId, direction: 'up' | 'down') => {
    if (!activeData) return
    const sh = activeData.sheets.find((s) => s.id === sheetId)
    if (!sh) return
    const idx = sh.blocks.findIndex((b) => b.id === blockId)
    if (idx < 0) return
    if (direction === 'up' && idx > 0) {
      await postJson(EDIT_ROUTE, { op: 'move', sheetId, blockId, toBeforeId: sh.blocks[idx - 1].id })
    } else if (direction === 'down' && idx < sh.blocks.length - 1) {
      await postJson(EDIT_ROUTE, { op: 'move', sheetId, blockId, toAfterId: sh.blocks[idx + 1].id })
    }
  }

  const handleExport = async (format: 'pdf' | 'typ' | 'md' | 'tex' | 'docx') => {
    setShowExportMenu(false)
    const res = await postJson(EXPORT_ROUTE, {
      format,
      ...(sessionTitle ? { sessionTitle } : {}),
    })
    if (res && Array.isArray(res.files)) {
      setExportedFiles(res.files as ExportFileReceipt[])
    }
  }

  const buildDownloadHref = (relPath: string): string => {
    const q = withCwdQuery(`${DOWNLOAD_ROUTE}?path=${encodeURIComponent(relPath)}`, sessionCwd)
    return q
  }

  // Auto-collapse left sidebar whenever a Galley packet opens in the center workbench
  const activePacketIdForCollapse = activeData?.packetId ?? null
  useEffect(() => {
    if (!activePacketIdForCollapse) return
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('ivory:focus-paper-edit'))
      } catch {
        /* ignore */
      }
    }
  }, [activePacketIdForCollapse])

  const isDeUi =
    activeData?.locale === 'de' ||
    (typeof document !== 'undefined' &&
      Boolean(document.documentElement?.lang?.toLowerCase().startsWith('de')))
  const ui = getGalleyStrings(isDeUi ? 'de' : 'en').ui

  const handleRevealExportFolder = async (relPath: string) => {
    const effectiveCwd = sessionCwd || activeData?.cwd || ''
    const lastSlash = relPath.lastIndexOf('/')
    const subpath = lastSlash > 0 ? relPath.slice(0, lastSlash) : 'galley-exports'
    if (effectiveCwd && typeof fetch === 'function') {
      try {
        const res = await fetch('/api/ivory-shell/reveal', {
          method: 'POST',
          headers: { 'content-type': 'application/json', accept: 'application/json' },
          body: JSON.stringify({
            cwd: effectiveCwd,
            subpath,
            ...(cleanSessionId ? { sessionId: cleanSessionId } : {}),
            ...(sessionTitle ? { sessionTitle } : {}),
          }),
        })
        if (res.ok) return
      } catch {
        /* fall back to browser download when ivory-shell is not mounted */
      }
    }
    if (typeof document !== 'undefined') {
      const a = document.createElement('a')
      a.href = buildDownloadHref(relPath)
      a.download = ''
      a.click()
    }
  }

  const availableTemplates = payload?.templates ?? []

  return (
    <div
      ref={rootRef}
      data-testid="galley-pane-root"
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100%',
        minHeight: 0,
        width: '100%',
        fontFamily: 'inherit',
        fontSize: 13,
        lineHeight: 1.45,
        color: 'currentColor',
        boxSizing: 'border-box',
      }}
    >
      {/* 1. Compact Header Row (Spec 04 §3 + M2.5 Review Lock) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          flexWrap: 'wrap',
          padding: '7px 10px',
          background: 'var(--ivory-paper, #FAF7F2)',
          borderBottom: '1px solid var(--ivory-line, rgba(128,128,128,0.22))',
          fontSize: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flexWrap: 'wrap' }}>
          {/* Quick 3-Organ Studio Header Switcher (Law #7 decoupled via ivory:open-organ event) */}
          <div
            data-testid="galley-organ-header-strip"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 2,
              padding: 2,
              borderRadius: 7,
              background: 'var(--ivory-desk, #EFE9DF)',
              border: '1px solid var(--ivory-line, #E3DCD0)',
              flexShrink: 0,
            }}
          >
            {(
              [
                { id: 'galley', icon: '📄', label: isDeUi ? 'Setzerei' : 'Galley' },
                { id: 'fundus', icon: '🏛️', label: 'Fundus' },
                { id: 'plates', icon: '📐', label: isDeUi ? 'Bildtafeln' : 'Plates' },
              ] as const
            ).map((org) => {
              const isCurrent = org.id === 'galley'
              return (
                <button
                  key={org.id}
                  type="button"
                  onClick={() => {
                    if (isCurrent) return
                    try {
                      window.dispatchEvent(new CustomEvent('ivory:open-organ', { detail: { organ: org.id } }))
                    } catch {
                      /* ignore */
                    }
                  }}
                  style={{
                    color: isCurrent ? 'var(--ivory-ink, #1C1917)' : 'var(--ivory-ink-muted, #57534E)',
                    background: isCurrent ? 'var(--ivory-paper, #FAF7F2)' : 'transparent',
                    border: isCurrent
                      ? '1px solid var(--ivory-line-strong, #CFC6B8)'
                      : '1px solid transparent',
                    borderRadius: 5,
                    padding: '2px 6px',
                    fontSize: 11,
                    fontWeight: isCurrent ? 600 : 500,
                    cursor: isCurrent ? 'default' : 'pointer',
                    lineHeight: 1.25,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {org.icon} {org.label}
                </button>
              )
            })}
          </div>

          {activeData && !renamingPacket && (
            <>
              <span
                title={ui.renamePacketHint}
                onClick={() => {
                  setPacketTitleDraft(activeData.title)
                  setRenamingPacket(true)
                }}
                style={{
                  fontWeight: 600,
                  fontSize: 13,
                  maxWidth: 210,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  cursor: 'pointer',
                  color: 'var(--ivory-ink, inherit)',
                }}
              >
                {activeData.title}
              </span>
              <span
                title={`${activeData.packetId} · ${health?.ok ? health.arm ?? 'native' : 'offline'}${payload?.cwd ? ` · ${shortCwdLabel(payload.cwd)}` : ''}`}
                style={{
                  fontSize: 10,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: 'var(--ivory-desk, #EFE9DF)',
                  color: 'var(--ivory-ink-muted, #57534E)',
                  border: '1px solid var(--ivory-line, #E3DCD0)',
                  fontWeight: 600,
                  cursor: 'default',
                }}
              >
                v{activeData.rev}
              </span>
            </>
          )}

          {!activeData && (
            <strong style={{ fontSize: 13, color: 'var(--ivory-ink, inherit)' }}>
              {isDeUi ? 'Setzerei' : 'Galley'}
            </strong>
          )}

          {activeData && renamingPacket && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <input
                aria-label={ui.renamePacketHint}
                value={packetTitleDraft}
                autoFocus
                onChange={(e) => setPacketTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && packetTitleDraft.trim()) {
                    setRenamingPacket(false)
                    void postJson(EDIT_ROUTE, { op: 'packet-rename', title: packetTitleDraft.trim() })
                  } else if (e.key === 'Escape') {
                    setRenamingPacket(false)
                  }
                }}
                style={{
                  color: 'inherit',
                  background: 'var(--ivory-paper, #FAF7F2)',
                  border: '1px solid var(--ivory-line-strong, #CFC6B8)',
                  borderRadius: 5,
                  padding: '2px 6px',
                  fontSize: 12,
                  width: 150,
                }}
              />
              <button
                type="button"
                onClick={() => {
                  if (packetTitleDraft.trim()) {
                    setRenamingPacket(false)
                    void postJson(EDIT_ROUTE, { op: 'packet-rename', title: packetTitleDraft.trim() })
                  }
                }}
                style={headerBtn}
              >
                ✓
              </button>
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
          {activeData && (
            <>
              {/* Unified Review Gate Lock (Spec 01 §7 M2.5) */}
              <button
                type="button"
                data-testid="galley-review-mode-btn"
                title={activeData.reviewMode === 'review' ? ui.reviewTooltip : ui.autoTooltip}
                disabled={busy}
                onClick={() => {
                  const nextMode = activeData.reviewMode === 'review' ? 'auto' : 'review'
                  void postJson(EDIT_ROUTE, { op: 'packet-set-review-mode', reviewMode: nextMode })
                }}
                style={{
                  ...headerBtn,
                  borderColor: activeData.reviewMode === 'review' ? '#d97706' : 'var(--ivory-line, #E3DCD0)',
                  background: activeData.reviewMode === 'review' ? 'rgba(217,119,6,0.10)' : 'transparent',
                  color: activeData.reviewMode === 'review' ? '#b45309' : 'var(--ivory-ink-muted, inherit)',
                  fontWeight: activeData.reviewMode === 'review' ? 600 : 500,
                }}
              >
                {activeData.reviewMode === 'review' ? ui.reviewLocked : ui.autoUnlocked}
              </button>

              {pendingProposalCount > 0 && (
                <>
                  <button
                    type="button"
                    data-testid="galley-accept-all-btn"
                    disabled={busy}
                    onClick={() => {
                      void postJson(`${PROPOSAL_ROUTE_PREFIX}/_all/decide`, { action: 'accept-all' })
                    }}
                    style={{
                      ...headerBtn,
                      borderColor: '#3D6B4F',
                      color: '#3D6B4F',
                      fontWeight: 600,
                    }}
                  >
                    {ui.acceptAll(pendingProposalCount)}
                  </button>
                  <button
                    type="button"
                    data-testid="galley-accept-all-pdf-btn"
                    title={ui.acceptAllAndPdf}
                    disabled={busy}
                    onClick={() => {
                      void (async () => {
                        const res = await postJson(`${PROPOSAL_ROUTE_PREFIX}/_all/decide`, {
                          action: 'accept-all',
                          reExport: true,
                          ...(sessionTitle ? { sessionTitle } : {}),
                        })
                        const exported = res?.exported as { ok?: boolean; files?: ExportFileReceipt[] } | undefined
                        if (exported?.ok && Array.isArray(exported.files)) {
                          setExportedFiles(exported.files)
                        }
                      })()
                    }}
                    style={{
                      ...headerBtn,
                      background: '#3D6B4F',
                      borderColor: '#3D6B4F',
                      color: '#FAF7F2',
                      fontWeight: 600,
                    }}
                  >
                    {ui.acceptAllAndPdf}
                  </button>
                </>
              )}

              <button
                type="button"
                title={ui.undoTitle}
                disabled={activeData.undoDepth === 0 || busy}
                onClick={() => { void postJson(EDIT_ROUTE, { op: 'undo' }) }}
                style={{ ...headerBtn, opacity: activeData.undoDepth === 0 ? 0.35 : 1 }}
              >
                ↶
              </button>
              <button
                type="button"
                title={ui.redoTitle}
                disabled={activeData.redoDepth === 0 || busy}
                onClick={() => { void postJson(EDIT_ROUTE, { op: 'redo' }) }}
                style={{ ...headerBtn, opacity: activeData.redoDepth === 0 ? 0.35 : 1 }}
              >
                ↷
              </button>
            </>
          )}

          <button
            type="button"
            data-testid="galley-mappen-btn"
            onClick={() => setShowMappenDrawer((v) => !v)}
            style={headerBtn}
          >
            {ui.packets} ({payload?.packets?.length ?? 0}) ▾
          </button>

          {activeData && (
            <select
              aria-label={ui.footerLabel}
              data-testid="galley-footer-preset-select"
              title={ui.footerLabel}
              disabled={busy}
              value={activeFooterMode}
              onChange={(e) => {
                const next = e.target.value
                if (next === 'off') {
                  setEditingCustomColophon(false)
                  void postJson(EDIT_ROUTE, { op: 'packet-update', colophon: false })
                } else if (next === 'eu-ai-reviewed' || next === 'eu-ai-draft') {
                  setEditingCustomColophon(false)
                  void postJson(EDIT_ROUTE, { op: 'packet-update', colophon: next })
                } else if (next === 'default') {
                  setEditingCustomColophon(false)
                  void postJson(EDIT_ROUTE, { op: 'packet-update', colophon: true })
                } else if (next === 'custom') {
                  setEditingCustomColophon(true)
                  if (
                    typeof activeData.colophon === 'string' &&
                    activeData.colophon !== 'eu-ai-reviewed' &&
                    activeData.colophon !== 'eu-ai-draft'
                  ) {
                    setColophonDraft(activeData.colophon)
                  }
                }
              }}
              style={{
                color:
                  activeFooterMode === 'eu-ai-reviewed'
                    ? '#3D6B4F'
                    : activeFooterMode === 'eu-ai-draft'
                      ? '#92400e'
                      : 'var(--ivory-ink-muted, inherit)',
                background:
                  activeFooterMode === 'eu-ai-reviewed'
                    ? 'var(--ivory-verified-soft, #E8F0EB)'
                    : activeFooterMode === 'eu-ai-draft'
                      ? 'rgba(217,119,6,0.09)'
                      : 'transparent',
                border: '1px solid var(--ivory-line, #E3DCD0)',
                borderRadius: 6,
                padding: '3px 6px',
                fontSize: 11,
                fontWeight: 500,
                maxWidth: 168,
                cursor: 'pointer',
              }}
            >
              <option value="off" style={{ color: '#111' }}>{isDeUi ? 'Fußzeile: Aus' : 'Footer: Off'}</option>
              <option value="eu-ai-reviewed" style={{ color: '#111' }}>
                {isDeUi ? '✓ KI-gestützt & geprüft' : '✓ AI-assisted & reviewed'}
              </option>
              <option value="eu-ai-draft" style={{ color: '#111' }}>
                {isDeUi ? 'KI-Entwurf (Prüfung offen)' : 'AI Draft (unreviewed)'}
              </option>
              {activeFooterMode === 'default' && (
                <option value="default" style={{ color: '#111' }}>dsh-galley</option>
              )}
              <option value="custom" style={{ color: '#111' }}>{isDeUi ? 'Eigener Text…' : 'Custom…'}</option>
            </select>
          )}

          {activeData && (
            <button
              type="button"
              data-testid="galley-export-btn"
              onClick={() => setShowExportMenu((v) => !v)}
              style={{
                ...headerBtn,
                background: 'var(--ivory-ink, #1C1917)',
                color: 'var(--ivory-paper, #FAF7F2)',
                borderColor: 'var(--ivory-ink, #1C1917)',
                fontWeight: 600,
              }}
            >
              {ui.exportBtn} ▾
            </button>
          )}

          {activeData && activeSheet && (
            <button
              type="button"
              data-testid="galley-structure-toggle"
              title={ui.structure}
              onClick={() => setShowStructureDrawer((v) => !v)}
              style={{
                ...headerBtn,
                background: showStructureDrawer ? 'var(--ivory-surface-hover, #E6DFD3)' : 'transparent',
                borderColor: showStructureDrawer ? 'var(--ivory-line-strong, #CFC6B8)' : 'var(--ivory-line, #E3DCD0)',
                fontWeight: showStructureDrawer ? 600 : 500,
              }}
            >
              ≡ {ui.structure} ({activeSheet.blocks.length})
            </button>
          )}
        </div>
      </div>

      {/* 2. Reconnecting / Error / Toast / Preflight / Export Banners */}
      {reconnecting && (
        <div
          data-testid="galley-reconnecting-strip"
          style={{
            padding: '4px 10px',
            background: 'rgba(217, 119, 6, 0.16)',
            borderBottom: '1px solid #d97706',
            color: '#d97706',
            fontSize: 11,
            fontWeight: 600,
          }}
        >
          ⟳ Reconnecting to host… (local edits are preserved)
        </div>
      )}

      {actionError && (
        <div
          data-testid="galley-error-strip"
          style={{
            padding: '5px 10px',
            background: 'rgba(220, 38, 38, 0.12)',
            borderBottom: '1px solid #dc2626',
            color: '#dc2626',
            fontSize: 11,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} style={headerBtn}>
            ✕
          </button>
        </div>
      )}

      {statusToast && (
        <div
          style={{
            padding: '4px 10px',
            background: 'rgba(22, 163, 74, 0.12)',
            borderBottom: '1px solid #16a34a',
            color: '#16a34a',
            fontSize: 11,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>{statusToast}</span>
          <button type="button" onClick={() => setStatusToast(null)} style={headerBtn}>
            ✕
          </button>
        </div>
      )}

      {activeData && activeFooterMode === 'custom' && (
        <div
          data-testid="galley-custom-footer-bar"
          style={{
            padding: '4px 10px',
            borderBottom: '1px solid rgba(128,128,128,0.22)',
            background: 'rgba(128,128,128,0.06)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 11,
          }}
        >
          <span>Custom footer:</span>
          <input
            aria-label="Custom footer disclosure"
            placeholder="Custom footer line…"
            value={
              colophonDraft ||
              (typeof activeData.colophon === 'string' &&
              activeData.colophon !== 'eu-ai-reviewed' &&
              activeData.colophon !== 'eu-ai-draft'
                ? activeData.colophon
                : '')
            }
            onChange={(e) => setColophonDraft(e.target.value)}
            style={{
              flex: 1,
              color: 'inherit',
              background: 'transparent',
              border: '1px solid rgba(128,128,128,0.32)',
              borderRadius: 4,
              padding: '2px 6px',
              fontSize: 11,
            }}
          />
          <button
            type="button"
            disabled={busy || !colophonDraft.trim()}
            onClick={() => {
              const trimmed = colophonDraft.trim()
              if (!trimmed) return
              setEditingCustomColophon(false)
              void postJson(EDIT_ROUTE, { op: 'packet-update', colophon: trimmed })
            }}
            style={headerBtn}
          >
            Set
          </button>
        </div>
      )}

      {/* Top-of-Sheet Open Margin Notes Review Pill (CR-004 §1.3) */}
      {activeData && activeSheet && openSheetAnnotations.length > 0 && (
        <div
          style={{
            padding: '5px 10px',
            borderBottom: '1px solid rgba(217, 119, 6, 0.45)',
            background: 'rgba(217, 119, 6, 0.12)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            fontSize: 11,
          }}
        >
          <button
            type="button"
            data-testid="galley-open-annotations-pill"
            onClick={() => {
              const firstBid = openSheetAnnotations[0]?.blockId
              if (!firstBid) return
              setSelectedBlockId(firstBid)
              if (paneMode === 'narrow') setNarrowTab('blocks')
              if (typeof document !== 'undefined') {
                requestAnimationFrame(() => {
                  document
                    .querySelector<HTMLElement>(`[data-testid="galley-block-row-${firstBid}"]`)
                    ?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' })
                })
              }
            }}
            style={{
              color: '#d97706',
              background: 'transparent',
              border: 'none',
              padding: 0,
              fontWeight: 700,
              fontSize: 11,
              cursor: 'pointer',
              textAlign: 'left',
            }}
          >
            📌 {openSheetAnnotations.length} open margin{' '}
            {openSheetAnnotations.length === 1 ? 'note' : 'notes'} — click to jump
          </button>
        </div>
      )}

      {/* Structural & Companion Preflight Strip */}
      {activeData && activeData.preflight.length > 0 && (
        <div
          data-testid="galley-preflight-strip"
          style={{
            padding: '4px 10px',
            borderBottom: '1px solid rgba(217, 119, 6, 0.35)',
            background: 'rgba(217, 119, 6, 0.08)',
            fontSize: 11,
            display: 'flex',
            flexDirection: 'column',
            gap: 3,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontWeight: 600, color: '#d97706' }}>
              ⚑ {ui.preflightLabel(activeData.preflight.length)}
            </span>
            <button
              type="button"
              onClick={() => setShowPreflightDetails((v) => !v)}
              style={{ ...headerBtn, padding: '0 6px', fontSize: 10 }}
            >
              {showPreflightDetails ? `${ui.hideLabel} ▴` : `${ui.detailsLabel} ▾`}
            </button>
          </div>
          {showPreflightDetails &&
            activeData.preflight.map((w, idx) => (
              <div
                key={`${w.code}-${w.blockId ?? idx}`}
                style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}
              >
                <span>
                  {w.severity === 'warn' || w.severity === 'error' ? '⚠ ' : 'ℹ '}
                  {w.message}
                </span>
                {(w.blockId || w.sheetId) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (w.sheetId) setSelectedSheetId(w.sheetId)
                      if (w.blockId) setSelectedBlockId(w.blockId)
                    }}
                    style={{ ...headerBtn, padding: '0 5px', fontSize: 10 }}
                  >
                    Jump
                  </button>
                )}
              </div>
            ))}
        </div>
      )}

      {/* Low-friction Packets CRUD & Template Blueprints Drawer */}
      {showMappenDrawer && payload && (
        <div
          data-testid="galley-mappen-drawer"
          style={{
            padding: '8px 10px',
            borderBottom: '1px solid rgba(128,128,128,0.25)',
            background: 'rgba(128,128,128,0.07)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            fontSize: 12,
            maxHeight: 320,
            overflowY: 'auto',
          }}
        >
          {/* Current Packet actions */}
          {activeData && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 600, fontSize: 11, opacity: 0.8 }}>Active packet: {activeData.title}</span>
              <div style={{ display: 'inline-flex', gap: 4, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  data-testid="galley-packet-rename-btn"
                  onClick={() => {
                    setPacketTitleDraft(activeData.title)
                    setRenamingPacket(true)
                    setShowMappenDrawer(false)
                  }}
                  style={headerBtn}
                >
                  ✎ Rename
                </button>
                <button
                  type="button"
                  data-testid="galley-packet-duplicate-btn"
                  disabled={busy}
                  onClick={() => {
                    localRevRef.current = null
                    void postJson(EDIT_ROUTE, { op: 'packet-duplicate' }, true)
                  }}
                  style={headerBtn}
                >
                  ⧉ Duplicate
                </button>
                <button
                  type="button"
                  data-testid="galley-save-template-toggle"
                  onClick={() => {
                    setTemplateSaveDraft(`${activeData.title} Template`)
                    setShowTemplateSaveInput((v) => !v)
                  }}
                  style={headerBtn}
                >
                  ★ Save as Template
                </button>
                <button
                  type="button"
                  data-testid="galley-packet-delete-active-btn"
                  disabled={busy}
                  onClick={() => { void handleDeletePacket(activeData.packetId) }}
                  style={{ ...headerBtn, color: '#dc2626', borderColor: 'rgba(220,38,38,0.45)' }}
                >
                  🗑 Delete
                </button>
              </div>
            </div>
          )}

          {/* Opt-in footer colophon (0.2.4: 7.5pt #8A8379 bottom-margin line in PDF & .docx) */}
          {activeData && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', fontSize: 11 }}>
              <label style={{ display: 'inline-flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  data-testid="galley-colophon-toggle"
                  checked={Boolean(activeData.colophon)}
                  disabled={busy}
                  onChange={(e) => {
                    const enabled = e.target.checked
                    if (enabled && typeof activeData.colophon === 'string') {
                      setColophonDraft(activeData.colophon)
                    } else if (!enabled) {
                      setColophonDraft('')
                    }
                    void postJson(EDIT_ROUTE, {
                      op: 'packet-set-colophon',
                      colophon: enabled ? (colophonDraft.trim() || true) : false,
                    })
                  }}
                />
                <span>Footer colophon</span>
              </label>
              {Boolean(activeData.colophon) && (
                <>
                  <input
                    aria-label="Custom colophon text"
                    data-testid="galley-colophon-input"
                    placeholder="Default: Typeset with dsh-galley (or custom text)…"
                    value={
                      colophonDraft ||
                      (typeof activeData.colophon === 'string' ? activeData.colophon : '')
                    }
                    onChange={(e) => setColophonDraft(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 160,
                      color: 'inherit',
                      background: 'transparent',
                      border: '1px solid rgba(128,128,128,0.32)',
                      borderRadius: 4,
                      padding: '2px 6px',
                      fontSize: 11,
                    }}
                  />
                  <button
                    type="button"
                    data-testid="galley-colophon-apply"
                    disabled={busy}
                    onClick={() => {
                      const trimmed = colophonDraft.trim()
                      void postJson(EDIT_ROUTE, {
                        op: 'packet-set-colophon',
                        colophon: trimmed.length > 0 ? trimmed : true,
                      })
                    }}
                    style={headerBtn}
                  >
                    Set
                  </button>
                </>
              )}
            </div>
          )}

          {showTemplateSaveInput && activeData && (
            <div style={{ display: 'flex', gap: 4 }}>
              <input
                aria-label="Template name"
                placeholder="Reusable template name…"
                value={templateSaveDraft}
                onChange={(e) => setTemplateSaveDraft(e.target.value)}
                style={{
                  flex: 1,
                  color: 'inherit',
                  background: 'transparent',
                  border: '1px solid rgba(128,128,128,0.35)',
                  borderRadius: 4,
                  padding: '3px 6px',
                  fontSize: 11,
                }}
              />
              <button
                type="button"
                data-testid="galley-save-template-confirm"
                disabled={!templateSaveDraft.trim() || busy}
                onClick={async () => {
                  const res = await postJson(
                    EDIT_ROUTE,
                    { op: 'template-save', title: templateSaveDraft.trim() },
                    true,
                  )
                  if (res) {
                    setShowTemplateSaveInput(false)
                    setStatusToast(`Saved template "${templateSaveDraft.trim()}"`)
                  }
                }}
                style={{ ...headerBtn, fontWeight: 600 }}
              >
                Save
              </button>
            </div>
          )}

          {/* Existing packets in workspace */}
          {payload.packets.length > 0 && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              <div style={{ fontSize: 11, opacity: 0.72 }}>Packets in workspace ({payload.packets.length}):</div>
              {payload.packets.map((p) => {
                const isCurrent = activeData?.packetId === p.id
                return (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 6,
                      padding: '3px 6px',
                      borderRadius: 4,
                      background: isCurrent ? 'rgba(59,130,246,0.12)' : 'transparent',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => { void handleSwitchPacket(p.id) }}
                      style={{
                        color: 'inherit',
                        background: 'transparent',
                        border: 'none',
                        padding: 0,
                        cursor: 'pointer',
                        textAlign: 'left',
                        fontSize: 12,
                        fontWeight: isCurrent ? 700 : 400,
                        flex: 1,
                      }}
                    >
                      {isCurrent ? '● ' : '○ '}
                      {p.title}{' '}
                      <span style={{ opacity: 0.6, fontSize: 11 }}>
                        ({p.id} · rev {p.rev})
                      </span>
                    </button>
                    <button
                      type="button"
                      title={`Delete packet ${p.title}`}
                      disabled={busy}
                      onClick={() => { void handleDeletePacket(p.id) }}
                      style={{ ...headerBtn, padding: '0 5px', fontSize: 10 }}
                    >
                      ✕
                    </button>
                  </div>
                )
              })}
            </div>
          )}

          {/* Create new Packet from Builtin / Plugin / Workspace Templates */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, paddingTop: 4, borderTop: '1px solid rgba(128,128,128,0.18)' }}>
            <div style={{ fontSize: 11, opacity: 0.72 }}>Create new packet from template:</div>
            <input
              aria-label="New packet title"
              placeholder="New packet title (optional)…"
              value={newTitleDraft}
              onChange={(e) => setNewTitleDraft(e.target.value)}
              style={{
                color: 'inherit',
                background: 'transparent',
                border: '1px solid rgba(128,128,128,0.32)',
                borderRadius: 5,
                padding: '4px 7px',
                fontSize: 12,
              }}
            />
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {availableTemplates.map((tpl) => (
                <span key={tpl.id} style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                  <button
                    type="button"
                    data-testid={`galley-drawer-tpl-${tpl.id}`}
                    onClick={() => { void handleOpenTemplate(tpl, newTitleDraft) }}
                    style={headerBtn}
                  >
                    {tpl.source === 'workspace' ? '★ ' : tpl.source === 'plugin' ? '◆ ' : ''}
                    {tpl.title}
                  </button>
                  {tpl.source === 'workspace' && (
                    <button
                      type="button"
                      title="Delete saved template"
                      onClick={() => {
                        void postJson(EDIT_ROUTE, { op: 'template-delete', templateId: tpl.id }, true)
                      }}
                      style={{ ...headerBtn, padding: '2px 5px', opacity: 0.7 }}
                    >
                      ✕
                    </button>
                  )}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      {showExportMenu && activeData && (
        <div
          style={{
            padding: '6px 10px',
            borderBottom: '1px solid rgba(128,128,128,0.22)',
            background: 'rgba(128,128,128,0.06)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'wrap',
            fontSize: 11,
          }}
        >
          <span>Export format:</span>
          {(['pdf', 'docx', 'typ', 'md', 'tex'] as const).map((fmt) => (
            <button key={fmt} type="button" style={headerBtn} onClick={() => { void handleExport(fmt) }}>
              .{fmt.toUpperCase()}
            </button>
          ))}
        </div>
      )}

      {exportedFiles && exportedFiles.length > 0 && (
        <div
          data-testid="galley-export-receipt"
          style={{
            padding: '6px 10px',
            borderBottom: '1px solid rgba(22,163,74,0.45)',
            background: 'rgba(22,163,74,0.1)',
            fontSize: 11,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
            <strong style={{ color: '#16a34a' }}>
              {isDeUi ? '✓ Im Kurs-Ordner gespeichert' : '✓ Saved in course folder'}
            </strong>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
              <button
                type="button"
                data-testid="galley-open-export-folder"
                onClick={() => { void handleRevealExportFolder(exportedFiles[0].path) }}
                style={{
                  ...headerBtn,
                  fontWeight: 600,
                  borderColor: '#16a34a',
                  color: '#16a34a',
                }}
              >
                {isDeUi ? '📂 Im Ordner zeigen' : '📂 Open folder'}
              </button>
              <button type="button" onClick={() => setExportedFiles(null)} style={headerBtn}>
                ✕
              </button>
            </span>
          </div>
          {exportedFiles.map((f, idx) => (
            <div key={f.path} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <code>{f.path} ({(f.sizeBytes / 1024).toFixed(1)} KB)</code>
              <span style={{ display: 'inline-flex', gap: 4 }}>
                <button
                  type="button"
                  onClick={() => { void navigator.clipboard?.writeText(f.path) }}
                  style={headerBtn}
                >
                  {isDeUi ? 'Pfad kopieren' : 'Copy path'}
                </button>
                <a
                  data-testid={`galley-download-link-${idx}`}
                  href={buildDownloadHref(f.path)}
                  download
                  title={isDeUi ? 'Zusätzliche Browser-Kopie herunterladen' : 'Download separate browser copy'}
                  style={{
                    ...headerBtn,
                    textDecoration: 'none',
                    opacity: 0.72,
                  }}
                >
                  ⬇
                </a>
              </span>
            </div>
          ))}
        </div>
      )}

      {/* 3. Initial loading / Host offline / Empty Packet states (Spec 04 §8) */}
      {!payload && !reconnecting && (
        <div style={{ padding: 24, opacity: 0.7, fontSize: 12 }}>Loading Galley state…</div>
      )}

      {!payload && reconnecting && (
        <div style={{ padding: 24, opacity: 0.85, fontSize: 12 }}>
          <div style={{ fontWeight: 600, marginBottom: 4 }}>Galley host unreachable</div>
          <div style={{ opacity: 0.75 }}>Retrying automatically every 2 seconds…</div>
        </div>
      )}

      {payload && !payload.activePacket && (
        <div
          data-testid="galley-empty-state"
          style={{
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: 20,
            gap: 12,
            textAlign: 'center',
            overflowY: 'auto',
          }}
        >
          <div style={{ fontWeight: 700, fontSize: 15 }}>Open Packet · Galley Workbench</div>
          <div style={{ fontSize: 12, opacity: 0.76, maxWidth: 340 }}>
            Choose a template for block-addressed co-authoring with instant Typst page proofs:
          </div>

          <input
            aria-label="Packet title"
            placeholder="Title (optional)…"
            value={newTitleDraft}
            onChange={(e) => setNewTitleDraft(e.target.value)}
            style={{
              width: '100%',
              maxWidth: 320,
              boxSizing: 'border-box',
              color: 'inherit',
              background: 'transparent',
              border: '1px solid rgba(128,128,128,0.34)',
              borderRadius: 6,
              padding: '6px 9px',
              fontSize: 12,
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, width: '100%', maxWidth: 320 }}>
            {availableTemplates.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                data-testid={`galley-open-${tpl.id}`}
                onClick={() => { void handleOpenTemplate(tpl, newTitleDraft) }}
                style={{
                  ...headerBtn,
                  padding: '8px 12px',
                  fontWeight: tpl.id === 'worksheet' || tpl.source === 'plugin' ? 600 : 400,
                }}
              >
                {tpl.source === 'workspace' ? '★ ' : tpl.source === 'plugin' ? '◆ ' : ''}
                {tpl.title}
              </button>
            ))}
          </div>

          {payload.packets.length > 0 && (
            <div style={{ marginTop: 8, width: '100%', maxWidth: 320, textAlign: 'left', fontSize: 12 }}>
              <div style={{ opacity: 0.7, marginBottom: 4 }}>Existing packets in workspace:</div>
              {payload.packets.map((p) => (
                <div key={p.id} style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
                  <button
                    type="button"
                    onClick={() => { void handleSwitchPacket(p.id) }}
                    style={{ ...headerBtn, flex: 1, textAlign: 'left', padding: '5px 8px' }}
                  >
                    {p.title} <span style={{ opacity: 0.65 }}>({p.id} · rev {p.rev})</span>
                  </button>
                  <button
                    type="button"
                    title="Delete packet"
                    onClick={() => { void handleDeletePacket(p.id) }}
                    style={{ ...headerBtn, padding: '5px 8px' }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. Active Packet Workspace: 2026 Paper-First Canvas + Collapsible Structure Drawer */}
      {activeData && activeSheet && (
        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              flex: showStructureDrawer ? '0 0 58%' : '1 1 auto',
              minHeight: 0,
              borderBottom: showStructureDrawer ? '1px solid var(--ivory-line, #E3DCD0)' : undefined,
            }}
          >
            <ProofView
              sheets={activeData.sheets}
              proofs={activeData.proofs}
              selectedSheetId={activeSheet.id}
              selectedBlockId={selectedBlockId}
              busy={busy}
              locale={isDeUi ? 'de' : 'en'}
              assets={activeData.assets}
              proposals={activeSheet.proposals}
              onSelectSheet={(sid) => setSelectedSheetId(sid)}
              onSelectBlock={(bid, opts) => {
                setSelectedBlockId(bid)
                if (opts?.focusEditor) {
                  setFocusRequest((prev) => ({ blockId: bid, nonce: (prev?.nonce ?? 0) + 1 }))
                }
              }}
              onUpdateTargetPages={(sid, tp) => {
                void postJson(EDIT_ROUTE, { op: 'update-geometry', sheetId: sid, targetPages: tp })
              }}
              onUpdateOrientation={(sid, orientation) => {
                void postJson(EDIT_ROUTE, { op: 'update-geometry', sheetId: sid, orientation })
              }}
              onAddSheet={(title) => {
                void (async () => {
                  const res = await postJson(EDIT_ROUTE, { op: 'sheet-add', title })
                  if (res && typeof res.sheetId === 'string') setSelectedSheetId(res.sheetId)
                })()
              }}
              onRenameSheet={(sid, title) => {
                void postJson(EDIT_ROUTE, { op: 'sheet-rename', sheetId: sid, title })
              }}
              onRemoveSheet={(sid) => {
                void postJson(EDIT_ROUTE, { op: 'sheet-remove', sheetId: sid })
              }}
              onCommitPatch={async (blockId, patch, baseHash): Promise<CommitOutcome> => {
                const out = await postJsonDetailed(EDIT_ROUTE, {
                  op: 'patch',
                  sheetId: activeSheet.id,
                  blockId,
                  patch,
                  baseHash,
                })
                return { ok: out.ok, status: out.status }
              }}
              onUploadAsset={async (uploadArgs) => {
                await postJson(EDIT_ROUTE, {
                  op: 'insert-asset',
                  ...uploadArgs,
                })
              }}
              onMoveBlock={async (blockId, direction) => {
                await handleMoveBlock(activeSheet.id, blockId, direction)
              }}
              onRemoveBlock={async (blockId) => {
                if (selectedBlockId === blockId) setSelectedBlockId(null)
                await postJson(EDIT_ROUTE, { op: 'remove', sheetId: activeSheet.id, blockId })
              }}
              onInsertBlock={async (sid, block, afterBlockId) => {
                const res = await postJson(EDIT_ROUTE, {
                  op: 'insert',
                  sheetId: sid,
                  block,
                  afterBlockId,
                })
                const created = res?.block as { id?: string } | undefined
                if (created?.id) {
                  setSelectedBlockId(created.id)
                  return created.id
                }
                return null
              }}
              onDecideProposal={async (proposalId, action, opts) => {
                const res = await postJson(
                  `${PROPOSAL_ROUTE_PREFIX}/${encodeURIComponent(proposalId)}/decide`,
                  {
                    action,
                    ...(opts?.reExport
                      ? { reExport: true, ...(sessionTitle ? { sessionTitle } : {}) }
                      : {}),
                  },
                )
                const exported = res?.exported as { ok?: boolean; files?: ExportFileReceipt[] } | undefined
                if (exported?.ok && Array.isArray(exported.files)) {
                  setExportedFiles(exported.files)
                }
              }}
              onReferenceInChat={(blockId) => insertBlockRefInComposer(blockId)}
            />
          </div>

          {showStructureDrawer && (
            <div style={{ flex: '1 1 42%', minHeight: 0 }}>
              <BlockTray
                sheet={activeSheet}
                allBlockIds={allBlockIds}
                assets={activeData.assets}
                selectedBlockId={selectedBlockId}
                focusRequest={focusRequest}
                busy={busy}
                locale={isDeUi ? 'de' : 'en'}
                onSelectBlock={(bid) => setSelectedBlockId(bid)}
                onInsertBlock={async (sid, block, afterBlockId) => {
                  const res = await postJson(EDIT_ROUTE, {
                    op: 'insert',
                    sheetId: sid,
                    block,
                    afterBlockId,
                  })
                  const created = res?.block as { id?: string } | undefined
                  if (created?.id) setSelectedBlockId(created.id)
                }}
                onPatchBlock={async (blockId, patch, baseHash): Promise<CommitOutcome> => {
                  const out = await postJsonDetailed(EDIT_ROUTE, {
                    op: 'patch',
                    sheetId: activeSheet.id,
                    blockId,
                    patch,
                    baseHash,
                  })
                  return { ok: out.ok, status: out.status }
                }}
                onMoveBlock={handleMoveBlock}
                onRemoveBlock={async (sid, blockId) => {
                  if (selectedBlockId === blockId) setSelectedBlockId(null)
                  await postJson(EDIT_ROUTE, { op: 'remove', sheetId: sid, blockId })
                }}
                onUploadAsset={async (uploadArgs) => {
                  await postJson(EDIT_ROUTE, {
                    op: 'insert-asset',
                    ...uploadArgs,
                  })
                }}
                onDecideProposal={async (proposalId, action, opts) => {
                  const res = await postJson(
                    `${PROPOSAL_ROUTE_PREFIX}/${encodeURIComponent(proposalId)}/decide`,
                    {
                      action,
                      ...(opts?.reExport
                        ? { reExport: true, ...(sessionTitle ? { sessionTitle } : {}) }
                        : {}),
                    },
                  )
                  const exported = res?.exported as { ok?: boolean; files?: ExportFileReceipt[] } | undefined
                  if (exported?.ok && Array.isArray(exported.files)) {
                    setExportedFiles(exported.files)
                  }
                }}
                onAddAnnotation={async (blockId, body) => {
                  await postJson(EDIT_ROUTE, { op: 'annotate-add', blockId, body })
                }}
                onResolveAnnotation={async (blockId, annotationId) => {
                  await postJson(EDIT_ROUTE, { op: 'annotate-resolve', blockId, annotationId })
                }}
                onUnresolveAnnotation={async (blockId, annotationId) => {
                  await postJson(EDIT_ROUTE, { op: 'annotate-unresolve', blockId, annotationId })
                }}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
