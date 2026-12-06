import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { platesUi, type LocaleCode } from '../shared/i18n.ts'

export type PlateRow = {
  id: string
  kind: string
  title: string
  size: string
  widthPx: number
  heightPx: number
  updatedAt: string
  mountedIn: readonly { packetId: string; assetId: string }[]
}

export interface SessionsSnapshotLike {
  readonly ids?: readonly string[]
  readonly byId: Readonly<
    Record<
      string,
      | {
          readonly id?: string
          readonly cwd?: string | null
          readonly title?: string | null
          readonly retainedBy?: { readonly mainView?: number }
        }
      | undefined
    >
  >
}

export interface WorkspacesSnapshotLike {
  readonly items: readonly {
    readonly workspaceId: string
    readonly path: string
  }[]
}

export type UseSessionsSelector = <T>(selector: (state: SessionsSnapshotLike) => T) => T
export type UseWorkspacesSelector = <T>(selector: (state: WorkspacesSnapshotLike) => T) => T

function useNoopSessions<T>(selector: (state: SessionsSnapshotLike) => T): T {
  return selector({ ids: [], byId: {} })
}

function useNoopWorkspaces<T>(selector: (state: WorkspacesSnapshotLike) => T): T {
  return selector({ items: [] })
}

type LocaleServiceLike = {
  current?: string
  locale?: string
  lang?: string
  getLocale?: () => string
  getSnapshot?: () => { active?: string; locale?: string }
  subscribe?: (fn: () => void) => (() => void) | void
}

let boundClientCtx: { get?: (key: string) => unknown } | null = null

export function setPlatesClientContext(ctx: { get?: (key: string) => unknown } | null): void {
  boundClientCtx = ctx
}

export function resolvePlatesLocale(ctx?: { get?: (key: string) => unknown } | null): LocaleCode {
  try {
    const target = ctx ?? boundClientCtx
    const svc = (typeof target?.get === 'function' ? target.get('locale') : undefined) as
      | LocaleServiceLike
      | undefined
    const docLang =
      typeof document !== 'undefined' && typeof document.documentElement?.lang === 'string' && document.documentElement.lang.trim()
        ? document.documentElement.lang.trim()
        : undefined
    const snap = svc?.getSnapshot?.()
    const raw =
      snap?.active ??
      snap?.locale ??
      svc?.current ??
      svc?.locale ??
      svc?.lang ??
      svc?.getLocale?.() ??
      docLang ??
      (typeof navigator !== 'undefined' ? navigator.language : '')
    if (String(raw).toLowerCase().startsWith('de')) return 'de'
  } catch {
    /* Cordis proxy-safe fallback */
  }
  return 'en'
}

export function partitionPlatesByDocument(
  plates: readonly PlateRow[],
  activePacketId: string | null,
): {
  inDoc: PlateRow[]
  library: PlateRow[]
  defaultLibraryOpen: boolean
} {
  if (!activePacketId) {
    return {
      inDoc: [],
      library: [...plates],
      defaultLibraryOpen: true,
    }
  }
  const inDoc: PlateRow[] = []
  const library: PlateRow[] = []
  for (const p of plates) {
    if (p.mountedIn?.some((m) => m.packetId === activePacketId)) {
      inDoc.push(p)
    } else {
      library.push(p)
    }
  }
  return {
    inDoc,
    library,
    defaultLibraryOpen: inDoc.length === 0,
  }
}

export interface PlatesSlotProps {
  readonly ctx?: { get?: (key: string) => unknown }
  readonly sessionId?: string
  readonly cwd?: string
  readonly useSessions?: UseSessionsSelector
  readonly useWorkspaces?: UseWorkspacesSelector
}

/**
 * Pure hook-backed resolver for standard `dsh-client-ui-slots` props.
 * Never falls back to `/` (root filesystem); returns `undefined` when no workspace/session cwd is bound yet
 * so the host uses its own `process.cwd()`.
 */
export function usePlatesSlotContext(props: PlatesSlotProps): {
  cwd?: string
  sessionId?: string
  sessionTitle?: string
} {
  const useSessions =
    typeof props.useSessions === 'function' ? props.useSessions : useNoopSessions
  const useWorkspaces =
    typeof props.useWorkspaces === 'function' ? props.useWorkspaces : useNoopWorkspaces

  const explicitSessionId =
    typeof props.sessionId === 'string' && props.sessionId.trim() ? props.sessionId.trim() : undefined

  const sessionId = useSessions((s) => {
    if (explicitSessionId) return explicitSessionId
    const byId = s?.byId ?? {}
    const ids = s?.ids ?? Object.keys(byId)
    return ids.find((id) => (byId[id]?.retainedBy?.mainView ?? 0) > 0) ?? ids[0]
  })

  const sessionCwd = useSessions((s) => {
    if (!sessionId) return undefined
    const raw = s?.byId?.[sessionId]?.cwd
    return typeof raw === 'string' && raw.trim() && raw.trim() !== '/' ? raw.trim() : undefined
  })

  const sessionTitle = useSessions((s) => {
    if (!sessionId) return undefined
    const raw = s?.byId?.[sessionId]?.title
    return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
  })

  const workspaceCwd = useWorkspaces((w) => {
    const raw = w?.items?.[0]?.path
    return typeof raw === 'string' && raw.trim() && raw.trim() !== '/' ? raw.trim() : undefined
  })

  const explicitCwd =
    typeof props.cwd === 'string' && props.cwd.trim() && props.cwd.trim() !== '/'
      ? props.cwd.trim()
      : undefined
  const cwd = sessionCwd ?? explicitCwd ?? workspaceCwd
  return { cwd, sessionId, sessionTitle }
}

async function apiJson(
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
): Promise<Record<string, unknown>> {
  const res = await fetch(url, init)
  return (await res.json()) as Record<string, unknown>
}

function injectPlateComposerRef(plateId: string, title: string): boolean {
  const cleanTitle = title.replace(/"/g, "'").trim()
  const token = `[Plate ${plateId} "${cleanTitle}"] `
  if (typeof document !== 'undefined') {
    const el = document.querySelector<HTMLElement>('[data-composer-input]')
    if (el) {
      el.focus()
      try {
        if (typeof document.execCommand === 'function' && document.execCommand('insertText', false, token)) {
          return true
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
        return true
      }
    }
  }
  try {
    const clip = (globalThis as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } })
      .navigator?.clipboard
    void clip?.writeText?.(token)
  } catch {
    /* ignore */
  }
  return false
}

export function PlatesPane(props: PlatesSlotProps = {}): ReactNode {
  const [locale, setLocale] = useState<LocaleCode>(() => resolvePlatesLocale(props.ctx))
  useEffect(() => {
    setLocale(resolvePlatesLocale(props.ctx))
    try {
      const target = props.ctx ?? boundClientCtx
      const svc = (typeof target?.get === 'function' ? target.get('locale') : undefined) as
        | LocaleServiceLike
        | undefined
      const unsub = svc?.subscribe?.(() => setLocale(resolvePlatesLocale(props.ctx)))
      return typeof unsub === 'function' ? unsub : undefined
    } catch {
      return undefined
    }
  }, [props.ctx])

  const ui = platesUi(locale)
  const { cwd, sessionId, sessionTitle } = usePlatesSlotContext(props)
  const [plates, setPlates] = useState<PlateRow[]>([])
  const [activePacketId, setActivePacketId] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [libraryToggled, setLibraryToggled] = useState<boolean | null>(null)
  const [lightboxPlate, setLightboxPlate] = useState<PlateRow | null>(null)
  const dialogRef = useRef<{ showModal?: () => void; close?: () => void } | null>(null)

  const refresh = useCallback(async () => {
    const q = new URLSearchParams()
    if (cwd) q.set('cwd', cwd)
    if (sessionId) q.set('sessionId', sessionId)
    const qs = q.toString()
    const data = await apiJson(qs ? `/api/plates/list?${qs}` : '/api/plates/list')
    if (data.ok) {
      setPlates((data.plates as PlateRow[]) ?? [])
      setActivePacketId((data.activePacketId as string) ?? null)
    }
  }, [cwd, sessionId])

  // cwd / session transitions (#E10)
  useEffect(() => {
    setLibraryToggled(null)
    void refresh()
  }, [cwd, sessionId, refresh])

  // Auto-refresh on window focus, visibilitychange, and turn completion (#E10)
  useEffect(() => {
    const onFocus = () => {
      void refresh()
    }
    const onVisibility = () => {
      if (typeof document !== 'undefined' && !document.hidden) void refresh()
    }
    const onTurnComplete = () => {
      void refresh()
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('focus', onFocus)
    }
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibility)
      // Host / chat shell may dispatch these when an agent turn settles.
      document.addEventListener('dsh:turn-complete', onTurnComplete)
      document.addEventListener('agent:turn-complete', onTurnComplete)
    }
    return () => {
      if (typeof window !== 'undefined') window.removeEventListener('focus', onFocus)
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibility)
        document.removeEventListener('dsh:turn-complete', onTurnComplete)
        document.removeEventListener('agent:turn-complete', onTurnComplete)
      }
    }
  }, [refresh])

  const action = async (op: string, plateId?: string) => {
    const payload: Record<string, unknown> = { op }
    if (cwd) payload.cwd = cwd
    if (sessionId) payload.sessionId = sessionId
    if (op === 'export' && sessionTitle) payload.sessionTitle = sessionTitle
    if (plateId) payload.plateId = plateId
    const data = await apiJson('/api/plates/action', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (data.ok) {
      const stagedObj = data.staged as { assetId?: string } | undefined
      const assetId = String(stagedObj?.assetId ?? 'a1')
      if (op === 'export') {
        setNote(`${ui.exportSaved}${String(data.relativePath ?? '')}`)
      } else if (op === 'insert') {
        setNote(ui.insertedNote.replace('{assetId}', assetId))
      } else if (op === 'stage') {
        setNote(ui.stagedNote.replace('{assetId}', assetId))
      } else {
        setNote('')
      }
    } else if (typeof data.message === 'string') {
      setNote(data.message)
    }
    await refresh()
  }

  const copyPlateId = (id: string) => {
    try {
      const clip = (globalThis as { navigator?: { clipboard?: { writeText?: (t: string) => Promise<void> } } })
        .navigator?.clipboard
      void clip?.writeText?.(id)
    } catch {
      /* ignore clipboard restrictions */
    }
  }

  const handleChatRef = (p: PlateRow) => {
    const insertedInInput = injectPlateComposerRef(p.id, p.title)
    if (!insertedInInput) {
      setNote(ui.copiedRefNote)
    }
  }

  const openLightbox = (p: PlateRow) => {
    setLightboxPlate(p)
    setTimeout(() => {
      try {
        dialogRef.current?.showModal?.()
      } catch {
        /* ignore if already open */
      }
    }, 0)
  }

  const closeLightbox = () => {
    try {
      dialogRef.current?.close?.()
    } catch {
      /* ignore */
    }
    setLightboxPlate(null)
  }

  const svgHref = (p: PlateRow): string => {
    const svgParams = new URLSearchParams({ id: p.id, t: p.updatedAt })
    if (cwd) svgParams.set('cwd', cwd)
    return `/api/plates/svg?${svgParams.toString()}`
  }

  const { inDoc, library, defaultLibraryOpen } = partitionPlatesByDocument(plates, activePacketId)
  const isLibraryOpen = libraryToggled ?? defaultLibraryOpen
  const drafts = plates.filter((p) => !p.mountedIn?.length).length

  const renderCard = (p: PlateRow): ReactNode => {
    const activeMount = activePacketId
      ? p.mountedIn?.find((m) => m.packetId === activePacketId)
      : undefined
    const anyMount = activeMount ?? p.mountedIn?.[0]
    const img = svgHref(p)
    return (
      <li key={p.id} className="dsh-plates-card">
        <img
          src={img}
          alt={p.title}
          title={ui.zoomPlate}
          onClick={() => openLightbox(p)}
        />
        <div className="dsh-plates-meta">
          <div className="dsh-plates-title">{p.title}</div>
          <div className="dsh-plates-sub">
            <span className="dsh-plates-kind">{p.kind}</span>
            <span>
              {p.widthPx}×{p.heightPx}
            </span>
            <code
              className="dsh-plates-id"
              role="button"
              tabIndex={0}
              onClick={() => copyPlateId(p.id)}
            >
              {p.id}
            </code>
            <span className={anyMount ? 'dsh-plates-mounted' : 'dsh-plates-draft'}>
              {anyMount ? `● ${ui.mounted} (${anyMount.assetId})` : `○ ${ui.draft}`}
            </span>
          </div>
          <div className="dsh-plates-actions">
            <button
              type="button"
              disabled={!activePacketId}
              title={!activePacketId ? ui.noActivePacket : undefined}
              onClick={() => void action(activeMount ? 'stage' : 'insert', p.id)}
            >
              {activeMount ? ui.syncAsset : ui.insertIntoDocument}
            </button>
            <button
              type="button"
              title={ui.refInChat}
              onClick={() => handleChatRef(p)}
            >
              💬
            </button>
            <button
              type="button"
              title={ui.zoomPlate}
              onClick={() => openLightbox(p)}
            >
              🔍
            </button>
            <button type="button" onClick={() => void action('export', p.id)}>
              {ui.exportSvg}
            </button>
            <button type="button" onClick={() => void action('delete', p.id)}>
              {ui.deletePlate}
            </button>
          </div>
        </div>
      </li>
    )
  }

  const isDeUi = locale === 'de'
  const openStudioOrgan = (organ: 'galley' | 'fundus' | 'plates') => {
    if (organ === 'plates') return
    try {
      window.dispatchEvent(new CustomEvent('ivory:open-organ', { detail: { organ } }))
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="dsh-plates-pane">
      <header className="dsh-plates-head">
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <span
            data-testid="plates-organ-header-strip"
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
              const active = org.id === 'plates'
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
        </div>
        <div className="dsh-plates-head-actions">
          <button type="button" onClick={() => void refresh()} title={ui.refresh}>
            ↻
          </button>
          {drafts > 0 ? (
            <button type="button" onClick={() => void action('gc')}>
              {ui.cleanDrafts}
            </button>
          ) : null}
        </div>
      </header>
      {note ? <p className="dsh-plates-note">{note}</p> : null}
      {plates.length === 0 ? <p className="dsh-plates-empty">{ui.noPlates}</p> : null}

      {activePacketId && inDoc.length > 0 ? (
        <section className="dsh-plates-section" data-testid="plates-section-in-doc">
          <div className="dsh-plates-section-head">
            {ui.inThisDocument.replace('{count}', String(inDoc.length))}
          </div>
          <ul className="dsh-plates-list">{inDoc.map((p) => renderCard(p))}</ul>
        </section>
      ) : null}

      {library.length > 0 ? (
        <section className="dsh-plates-section" data-testid="plates-section-library">
          <button
            type="button"
            className="dsh-plates-section-toggle"
            onClick={() => setLibraryToggled(!isLibraryOpen)}
          >
            <span>{ui.courseLibrary.replace('{count}', String(library.length))}</span>
            <span>{isLibraryOpen ? '▾' : '▸'}</span>
          </button>
          {isLibraryOpen ? (
            <ul className="dsh-plates-list">{library.map((p) => renderCard(p))}</ul>
          ) : null}
        </section>
      ) : null}

      <dialog
        ref={dialogRef as unknown as undefined}
        className="dsh-plates-dialog"
        onClose={() => setLightboxPlate(null)}
        onClick={(e: { target: unknown; currentTarget: unknown }) => {
          if (e.target === e.currentTarget) closeLightbox()
        }}
      >
        {lightboxPlate ? (
          <div className="dsh-plates-dialog-body">
            <div className="dsh-plates-head">
              <strong>{lightboxPlate.title}</strong>
              <button type="button" onClick={closeLightbox}>
                ✕ {ui.closeLightbox}
              </button>
            </div>
            <img
              src={svgHref(lightboxPlate)}
              alt={lightboxPlate.title}
              className="dsh-plates-dialog-img"
            />
            <div className="dsh-plates-sub">
              <span>
                {lightboxPlate.widthPx}×{lightboxPlate.heightPx}
              </span>
              <code className="dsh-plates-id" onClick={() => copyPlateId(lightboxPlate.id)}>
                {lightboxPlate.id}
              </code>
            </div>
            <div className="dsh-plates-actions">
              <button
                type="button"
                disabled={!activePacketId}
                title={!activePacketId ? ui.noActivePacket : undefined}
                onClick={() => {
                  const isMounted =
                    activePacketId &&
                    lightboxPlate.mountedIn?.some((m) => m.packetId === activePacketId)
                  void action(isMounted ? 'stage' : 'insert', lightboxPlate.id)
                }}
              >
                {activePacketId &&
                lightboxPlate.mountedIn?.some((m) => m.packetId === activePacketId)
                  ? ui.syncAsset
                  : ui.insertIntoDocument}
              </button>
              <button type="button" onClick={() => handleChatRef(lightboxPlate)}>
                💬 {ui.refInChat}
              </button>
            </div>
          </div>
        ) : null}
      </dialog>
    </div>
  )
}
