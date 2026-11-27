import { useEffect, useState } from 'react'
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

function resolveCwdSession(props: Record<string, unknown>): { cwd: string; sessionId?: string } {
  const sessionId =
    (typeof props.sessionId === 'string' && props.sessionId) ||
    (props.useSessions as { activeId?: string } | undefined)?.activeId ||
    undefined
  const cwd =
    (props.useWorkspaces as { active?: { cwd?: string } } | undefined)?.active?.cwd ||
    (typeof props.cwd === 'string' && props.cwd) ||
    '/'
  return { cwd, sessionId }
}

async function apiJson(url: string, init?: RequestInit): Promise<Record<string, unknown>> {
  const res = await fetch(url, init)
  return (await res.json()) as Record<string, unknown>
}

export function PlatesPane(props: Record<string, unknown>): unknown {
  const ui = platesUi('en')
  const { cwd, sessionId } = resolveCwdSession(props)
  const [plates, setPlates] = useState<PlateRow[]>([])
  const [activePacketId, setActivePacketId] = useState<string | null>(null)
  const [note, setNote] = useState('')

  const refresh = async () => {
    const q = new URLSearchParams({ cwd })
    if (sessionId) q.set('sessionId', sessionId)
    const data = await apiJson(`/api/plates/list?${q}`)
    if (data.ok) {
      setPlates((data.plates as PlateRow[]) ?? [])
      setActivePacketId((data.activePacketId as string) ?? null)
    }
  }

  useEffect(() => {
    void refresh()
  }, [cwd, sessionId])

  const action = async (op: string, plateId?: string) => {
    const data = await apiJson('/api/plates/action', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ op, cwd, sessionId, plateId }),
    })
    if (op === 'export' && data.ok) setNote(`${ui.exportSaved}${String(data.relativePath ?? '')}`)
    else setNote('')
    await refresh()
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
          const mount = p.mountedIn?.[0]
          const img = `/api/plates/svg?cwd=${encodeURIComponent(cwd)}&id=${p.id}&t=${encodeURIComponent(p.updatedAt)}`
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
                  <code className="dsh-plates-id">{p.id}</code>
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
