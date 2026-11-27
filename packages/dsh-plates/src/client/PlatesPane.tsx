import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { platesUi } from '../shared/i18n.ts'

type PlateRow = {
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

export interface PlatesSlotProps {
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
export function usePlatesSlotContext(props: PlatesSlotProps): { cwd?: string; sessionId?: string } {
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
    return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
  })

  const workspaceCwd = useWorkspaces((w) => {
    const raw = w?.items?.[0]?.path
    return typeof raw === 'string' && raw.trim() ? raw.trim() : undefined
  })

  const explicitCwd = typeof props.cwd === 'string' && props.cwd.trim() ? props.cwd.trim() : undefined
  const cwd = sessionCwd ?? explicitCwd ?? workspaceCwd
  return { cwd, sessionId }
}

async function apiJson(
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
): Promise<Record<string, unknown>> {
  const res = await fetch(url, init)
  return (await res.json()) as Record<string, unknown>
}

export function PlatesPane(props: PlatesSlotProps = {}): ReactNode {
  const ui = platesUi('en')
  const { cwd, sessionId } = usePlatesSlotContext(props)
  const [plates, setPlates] = useState<PlateRow[]>([])
  const [activePacketId, setActivePacketId] = useState<string | null>(null)
  const [note, setNote] = useState('')

  const refresh = async () => {
    const q = new URLSearchParams()
    if (cwd) q.set('cwd', cwd)
    if (sessionId) q.set('sessionId', sessionId)
    const qs = q.toString()
    const data = await apiJson(qs ? `/api/plates/list?${qs}` : '/api/plates/list')
    if (data.ok) {
      setPlates((data.plates as PlateRow[]) ?? [])
      setActivePacketId((data.activePacketId as string) ?? null)
    }
  }

  useEffect(() => {
    void refresh()
  }, [cwd, sessionId])

  const action = async (op: string, plateId?: string) => {
    const payload: Record<string, unknown> = { op }
    if (cwd) payload.cwd = cwd
    if (sessionId) payload.sessionId = sessionId
    if (plateId) payload.plateId = plateId
    const data = await apiJson('/api/plates/action', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (op === 'export' && data.ok) setNote(`${ui.exportSaved}${String(data.relativePath ?? '')}`)
    else setNote('')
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

  const drafts = plates.filter((p) => !p.mountedIn?.length).length

  return (
    <div className="dsh-plates-pane">
      <header className="dsh-plates-head">
        <strong>{ui.tabLabel}</strong>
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
      <ul className="dsh-plates-list">
        {plates.map((p) => {
          const mount =
            (activePacketId ? p.mountedIn?.find((m) => m.packetId === activePacketId) : undefined) ??
            p.mountedIn?.[0]
          const svgParams = new URLSearchParams({ id: p.id, t: p.updatedAt })
          if (cwd) svgParams.set('cwd', cwd)
          const img = `/api/plates/svg?${svgParams.toString()}`
          return (
            <li key={p.id} className="dsh-plates-card">
              <img src={img} alt={p.title} />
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
                  <span className={mount ? 'dsh-plates-mounted' : 'dsh-plates-draft'}>
                    {mount ? `● ${ui.mounted} (${mount.assetId})` : `○ ${ui.draft}`}
                  </span>
                </div>
                <div className="dsh-plates-actions">
                  <button
                    type="button"
                    disabled={!activePacketId}
                    title={!activePacketId ? ui.noActivePacket : undefined}
                    onClick={() => void action('stage', p.id)}
                  >
                    {ui.stageToDocument}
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
        })}
      </ul>
    </div>
  )
}
