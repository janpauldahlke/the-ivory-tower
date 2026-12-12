/**
 * Calm, Paper & Ink Studio Leaves health branch drawer (`Track B.5 — Lean`).
 *
 * - 100% data-driven from `StudioLeafDescriptor[]` (zero per-module special cases).
 * - Zero background polling when closed: fetches all `/health` endpoints in parallel
 *   (`Promise.allSettled`) only on open, explicit Refresh, or after a control update.
 * - Portals its fixed overlay to `document.body` (keeps compiled CSS free of `position: fixed`).
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Context } from '@deepseek-ai/cordis'
import {
  DEFAULT_STUDIO_LEAVES,
  buildLeafSnapshot,
  computeLeafBranchLayout,
  summarizeLeaves,
  type LeafNodeLayout,
  type StudioLeafControl,
  type StudioLeafDescriptor,
  type StudioLeafHealthStatus,
  type StudioLeafSnapshot,
} from '../core/leaves.ts'
import {
  EN_MESSAGES,
  translate,
  type IvoryLocale,
  type IvoryMessageKey,
} from '../shared/i18n.ts'
import { openRightTabSafe } from './deskClient.ts'

export interface StudioLeavesModalProps {
  readonly ctx: Context
  readonly open: boolean
  readonly locale: IvoryLocale
  readonly onClose: () => void
  readonly descriptors?: readonly StudioLeafDescriptor[]
}

function resolveLabel(locale: IvoryLocale, key: string): string {
  if (Object.prototype.hasOwnProperty.call(EN_MESSAGES, key)) {
    return translate(locale, key as IvoryMessageKey)
  }
  return key
}

function statusLabelKey(status: StudioLeafHealthStatus): IvoryMessageKey {
  switch (status) {
    case 'healthy':
      return 'leavesStatusHealthy'
    case 'degraded':
      return 'leavesStatusDegraded'
    case 'fault':
      return 'leavesStatusFault'
    case 'paused':
      return 'leavesStatusPaused'
    case 'silent':
      return 'leavesStatusSilent'
  }
}

function statusSvgColors(status: StudioLeafHealthStatus | null): {
  readonly accent: string
  readonly fill: string
  readonly text: string
} {
  if (status === 'healthy') {
    return {
      accent: 'var(--ivory-verified)',
      fill: 'var(--ivory-verified-soft)',
      text: 'var(--ivory-ink)',
    }
  }
  if (status === 'degraded') {
    return {
      accent: 'var(--ivory-amber)',
      fill: 'var(--ivory-amber-soft)',
      text: 'var(--ivory-ink)',
    }
  }
  if (status === 'fault') {
    return {
      accent: 'var(--ivory-correction)',
      fill: 'var(--ivory-correction-soft)',
      text: 'var(--ivory-ink)',
    }
  }
  return {
    accent: 'var(--ivory-ink-muted)',
    fill: 'var(--ivory-paper)',
    text: 'var(--ivory-ink-muted)',
  }
}

async function probeLeafEndpoint(
  descriptor: StudioLeafDescriptor,
  fetchImpl: typeof fetch,
): Promise<StudioLeafSnapshot> {
  try {
    const res = await fetchImpl(descriptor.healthEndpoint, {
      headers: { accept: 'application/json' },
    })
    let payload: unknown = null
    try {
      payload = await res.json()
    } catch {
      payload = null
    }
    return buildLeafSnapshot(descriptor, {
      ok: res.ok,
      httpStatus: res.status,
      payload,
      errorMessage: res.ok ? null : `HTTP ${res.status}`,
    })
  } catch (err) {
    return buildLeafSnapshot(descriptor, {
      ok: false,
      httpStatus: null,
      payload: null,
      errorMessage: err instanceof Error ? err.message : String(err),
    })
  }
}

export function StudioLeavesModal({
  ctx,
  open,
  locale,
  onClose,
  descriptors = DEFAULT_STUDIO_LEAVES,
}: StudioLeavesModalProps) {
  const [snapshotsById, setSnapshotsById] = useState<Readonly<Record<string, StudioLeafSnapshot>>>({})
  const [selectedId, setSelectedId] = useState<string>(() => descriptors[0]?.id ?? '')
  const [loading, setLoading] = useState(false)
  const [controlBusyId, setControlBusyId] = useState<string | null>(null)
  const [controlError, setControlError] = useState<string | null>(null)

  const refreshAll = async (): Promise<void> => {
    if (typeof globalThis.fetch !== 'function') return
    setLoading(true)
    setControlError(null)
    try {
      const results = await Promise.allSettled(
        descriptors.map((desc) => probeLeafEndpoint(desc, globalThis.fetch)),
      )
      const nextMap: Record<string, StudioLeafSnapshot> = {}
      results.forEach((entry, idx) => {
        const desc = descriptors[idx]
        if (!desc) return
        if (entry.status === 'fulfilled') {
          nextMap[desc.id] = entry.value
        } else {
          nextMap[desc.id] = buildLeafSnapshot(desc, {
            ok: false,
            httpStatus: null,
            payload: null,
            errorMessage:
              entry.reason instanceof Error ? entry.reason.message : String(entry.reason),
          })
        }
      })
      setSnapshotsById(nextMap)
    } finally {
      setLoading(false)
    }
  }

  // Lazy fetch ONLY when drawer opens (zero background polling when closed)
  useEffect(() => {
    if (!open) return undefined
    if (!selectedId || !descriptors.some((d) => d.id === selectedId)) {
      setSelectedId(descriptors[0]?.id ?? '')
    }
    void refreshAll()
    return undefined
  }, [open, descriptors])

  // Escape key closes drawer while open
  useEffect(() => {
    if (!open || typeof document === 'undefined' || typeof document.addEventListener !== 'function') {
      return undefined
    }
    const onKeyDown = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  const layout = computeLeafBranchLayout(descriptors)
  const orderedSnapshots = descriptors
    .map((d) => snapshotsById[d.id])
    .filter((s): s is StudioLeafSnapshot => Boolean(s))
  const summary = orderedSnapshots.length > 0 ? summarizeLeaves(orderedSnapshots) : null

  const activeDescriptor =
    descriptors.find((d) => d.id === selectedId) ?? descriptors[0] ?? null
  const activeSnapshot = activeDescriptor ? snapshotsById[activeDescriptor.id] ?? null : null

  const applyControlValue = async (
    descriptor: StudioLeafDescriptor,
    control: StudioLeafControl,
    nextValue: string | boolean,
  ): Promise<void> => {
    if (typeof globalThis.fetch !== 'function' || controlBusyId) return
    setControlBusyId(descriptor.id)
    setControlError(null)
    try {
      const res = await globalThis.fetch(control.endpoint, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ [control.field]: nextValue }),
      })
      if (!res.ok) {
        let msg = `HTTP ${res.status}`
        try {
          const body = (await res.json()) as { message?: string }
          if (body?.message) msg = body.message
        } catch {
          /* ignore */
        }
        setControlError(msg)
        return
      }
      const updated = await probeLeafEndpoint(descriptor, globalThis.fetch)
      setSnapshotsById((prev) => ({ ...prev, [descriptor.id]: updated }))
    } catch (err) {
      setControlError(err instanceof Error ? err.message : String(err))
    } finally {
      setControlBusyId(null)
    }
  }

  const renderSvgNode = (node: LeafNodeLayout) => {
    const snap = snapshotsById[node.descriptor.id] ?? null
    const status = snap?.status ?? null
    const colors = statusSvgColors(status)
    const isSelected = activeDescriptor?.id === node.descriptor.id
    const label = resolveLabel(locale, node.descriptor.labelKey)

    const onSelect = () => {
      setSelectedId(node.descriptor.id)
      setControlError(null)
    }

    return (
      <g
        key={node.descriptor.id}
        className="ivory-leaf-node"
        role="button"
        tabIndex={0}
        aria-label={label}
        aria-pressed={isSelected}
        data-testid={`ivory-leaf-node-${node.descriptor.id}`}
        data-leaf-id={node.descriptor.id}
        data-leaf-status={status ?? 'checking'}
        data-selected={isSelected ? 'true' : 'false'}
        onClick={onSelect}
        onKeyDown={(ev: any) => {
          if (ev?.key === 'Enter' || ev?.key === ' ') {
            ev?.preventDefault?.()
            onSelect()
          }
        }}
      >
        <rect
          x={node.x}
          y={node.y}
          width={node.width}
          height={node.height}
          rx={node.descriptor.group === 'spine' ? 6 : 16}
          fill={colors.fill}
          stroke={isSelected ? 'var(--ivory-ink)' : colors.accent}
          strokeWidth={isSelected ? 2 : 1.25}
        />
        <circle
          cx={node.x + 16}
          cy={node.y + Math.round(node.height / 2)}
          r={4.5}
          fill={colors.accent}
        />
        <text
          x={node.x + 30}
          y={node.y + Math.round(node.height / 2) + 4}
          fill={colors.text}
          fontSize="12"
          fontWeight={isSelected ? '600' : '500'}
          fontFamily="var(--ivory-font-sans)"
        >
          {label}
        </text>
        {node.descriptor.group === 'spine' ? (
          <text
            x={node.x + node.width - 12}
            y={node.y + Math.round(node.height / 2) + 3.5}
            textAnchor="end"
            fill="var(--ivory-ink-muted)"
            fontSize="10"
            fontFamily="var(--ivory-font-sans)"
          >
            ON
          </text>
        ) : null}
      </g>
    )
  }

  const renderControl = (descriptor: StudioLeafDescriptor, control: StudioLeafControl) => {
    const currentValue = activeSnapshot?.controlValue ?? null
    const busy = controlBusyId === descriptor.id

    if (control.kind === 'toggle') {
      const optOff = control.options[0]
      const optOn = control.options[1]
      const isOn = optOn ? currentValue === optOn.value : Boolean(currentValue)
      const nextValue = isOn ? (optOff ? optOff.value : false) : optOn ? optOn.value : true
      const activeOpt = isOn ? optOn : optOff
      return (
        <div className="ivory-leaves-control-row" data-testid={`ivory-leaf-control-${descriptor.id}`}>
          <div className="ivory-leaves-meta-label">{translate(locale, 'leavesControlLabel')}</div>
          <div className="ivory-leaves-segmented">
            <button
              type="button"
              className="ivory-leaves-seg-btn"
              data-active={isOn ? 'true' : 'false'}
              disabled={busy}
              onClick={() => {
                void applyControlValue(descriptor, control, nextValue)
              }}
            >
              {activeOpt ? resolveLabel(locale, activeOpt.labelKey) : String(isOn)}
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="ivory-leaves-control-row" data-testid={`ivory-leaf-control-${descriptor.id}`}>
        <div className="ivory-leaves-meta-label">{translate(locale, 'leavesControlLabel')}</div>
        <div className="ivory-leaves-segmented" role="group">
          {control.options.map((opt) => {
            const active = currentValue === opt.value
            return (
              <button
                key={String(opt.value)}
                type="button"
                className="ivory-leaves-seg-btn"
                data-testid={`ivory-leaf-opt-${descriptor.id}-${String(opt.value)}`}
                data-active={active ? 'true' : 'false'}
                disabled={busy}
                onClick={() => {
                  if (!active) {
                    void applyControlValue(descriptor, control, opt.value)
                  }
                }}
              >
                {resolveLabel(locale, opt.labelKey)}
              </button>
            )
          })}
        </div>
      </div>
    )
  }

  const overlay = (
    <div
      className="ivory-leaves-backdrop"
      data-testid="ivory-leaves-modal"
      ref={(el: HTMLDivElement | null) => {
        if (!el) return
        // Runtime viewport cover (keeps compiled client CSS free of position:fixed)
        el.style.setProperty('position', 'fixed')
        el.style.setProperty('top', '0')
        el.style.setProperty('right', '0')
        el.style.setProperty('bottom', '0')
        el.style.setProperty('left', '0')
      }}
      onClick={(ev: any) => {
        if (ev?.target === ev?.currentTarget) {
          onClose()
        }
      }}
    >
      <aside
        className="ivory-leaves-drawer"
        role="dialog"
        aria-modal="true"
        aria-label={translate(locale, 'leavesDrawerTitle')}
      >
        <div className="ivory-leaves-header">
          <div>
            <h2 className="ivory-leaves-title">{translate(locale, 'leavesDrawerTitle')}</h2>
            <p className="ivory-leaves-subtitle">{translate(locale, 'leavesDrawerSubtitle')}</p>
          </div>
          <div className="ivory-leaves-header-actions">
            <button
              type="button"
              className="ivory-btn"
              data-testid="ivory-leaves-refresh-btn"
              disabled={loading}
              onClick={() => {
                void refreshAll()
              }}
            >
              {loading
                ? translate(locale, 'leavesRefreshingLabel')
                : translate(locale, 'leavesRefreshAction')}
            </button>
            <button
              type="button"
              className="ivory-btn"
              data-testid="ivory-leaves-close-btn"
              onClick={onClose}
            >
              {translate(locale, 'leavesCloseAction')}
            </button>
          </div>
        </div>

        <div className="ivory-leaves-body">
          <div className="ivory-leaves-summary-row">
            <span>{translate(locale, 'leavesSelectPrompt')}</span>
            {summary ? (
              <span
                className="ivory-leaf-badge"
                data-testid="ivory-leaves-summary-badge"
                data-status={summary.overall}
              >
                {translate(locale, 'leavesSummaryHealthy', {
                  healthy: summary.healthy,
                  total: summary.total,
                })}
              </span>
            ) : null}
          </div>

          <div className="ivory-leaves-svg-card">
            <svg
              className="ivory-leaves-svg"
              data-testid="ivory-leaves-svg"
              viewBox={`0 0 ${layout.width} ${layout.height}`}
              role="img"
              aria-label={translate(locale, 'leavesDrawerTitle')}
            >
              {/* Column Headers */}
              <text
                x={32}
                y={18}
                fill="var(--ivory-ink-muted)"
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.06em"
                fontFamily="var(--ivory-font-sans)"
              >
                {translate(locale, 'leavesGroupSpine').toUpperCase()}
              </text>
              <text
                x={272}
                y={18}
                fill="var(--ivory-ink-muted)"
                fontSize="10"
                fontWeight="600"
                letterSpacing="0.06em"
                fontFamily="var(--ivory-font-sans)"
              >
                {translate(locale, 'leavesGroupLeaf').toUpperCase()}
              </text>

              {/* Vertical Core Spine Trunk */}
              {layout.spineNodes.length > 1 ? (
                <line
                  x1={layout.spineLineX}
                  y1={layout.spineLineY1}
                  x2={layout.spineLineX}
                  y2={layout.spineLineY2}
                  stroke="var(--ivory-line-strong)"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              ) : null}

              {/* Branch Connectors from Spine to Optional Leaves */}
              {layout.leafNodes.map((node) => {
                if (!node.connectorPath) return null
                const snap = snapshotsById[node.descriptor.id] ?? null
                const colors = statusSvgColors(snap?.status ?? null)
                return (
                  <path
                    key={`branch-${node.descriptor.id}`}
                    d={node.connectorPath}
                    fill="none"
                    stroke={colors.accent}
                    strokeWidth="1.5"
                    strokeOpacity="0.65"
                  />
                )
              })}

              {/* Spine & Leaf Nodes */}
              {layout.spineNodes.map(renderSvgNode)}
              {layout.leafNodes.map(renderSvgNode)}
            </svg>
          </div>

          {activeDescriptor ? (
            <section
              className="ivory-leaves-inspector"
              data-testid="ivory-leaves-inspector"
              data-leaf-id={activeDescriptor.id}
            >
              <div className="ivory-leaves-inspector-head">
                <div>
                  <div className="ivory-leaves-inspector-name">
                    {resolveLabel(locale, activeDescriptor.labelKey)}
                  </div>
                  <div className="ivory-leaves-inspector-group">
                    {activeDescriptor.group === 'spine'
                      ? translate(locale, 'leavesGroupSpineLocked')
                      : translate(locale, 'leavesGroupLeafSingle')}
                  </div>
                </div>
                <span
                  className="ivory-leaf-badge"
                  data-testid="ivory-leaves-inspector-status"
                  data-status={activeSnapshot?.status ?? 'silent'}
                >
                  {activeSnapshot
                    ? translate(locale, statusLabelKey(activeSnapshot.status))
                    : translate(locale, 'leavesStatusChecking')}
                </span>
              </div>

              <div className="ivory-leaves-meta-grid">
                <div className="ivory-leaves-meta-cell">
                  <div className="ivory-leaves-meta-label">
                    {translate(locale, 'leavesVersionLabel')}
                  </div>
                  <div className="ivory-leaves-meta-value" data-testid="ivory-leaves-inspector-version">
                    {activeSnapshot?.version ? `v${activeSnapshot.version}` : '—'}
                  </div>
                </div>
                <div className="ivory-leaves-meta-cell">
                  <div className="ivory-leaves-meta-label">
                    {translate(locale, 'leavesObserverErrorsLabel')}
                  </div>
                  <div
                    className="ivory-leaves-meta-value"
                    data-testid="ivory-leaves-inspector-observer-errors"
                  >
                    {activeSnapshot ? String(activeSnapshot.observerErrors) : '—'}
                  </div>
                </div>
              </div>

              {activeSnapshot?.lastObserverError ? (
                <div
                  className="ivory-leaves-error-box"
                  data-testid="ivory-leaves-inspector-last-error"
                  data-severity="degraded"
                >
                  <strong>{translate(locale, 'leavesLastErrorLabel')}:</strong>{' '}
                  {activeSnapshot.lastObserverError.site
                    ? `[${activeSnapshot.lastObserverError.site}] `
                    : ''}
                  {activeSnapshot.lastObserverError.message}
                </div>
              ) : null}

              {activeSnapshot?.status === 'fault' && activeSnapshot.errorMessage ? (
                <div
                  className="ivory-leaves-error-box"
                  data-testid="ivory-leaves-inspector-fault-error"
                  data-severity="fault"
                >
                  {activeSnapshot.errorMessage}
                </div>
              ) : null}

              {activeDescriptor.control
                ? renderControl(activeDescriptor, activeDescriptor.control)
                : null}

              {controlError ? (
                <div
                  className="ivory-leaves-error-box"
                  data-testid="ivory-leaves-control-error"
                  data-severity="fault"
                >
                  {controlError}
                </div>
              ) : null}

              {activeDescriptor.tabKind ? (
                <div className="ivory-leaves-inspector-actions">
                  <button
                    type="button"
                    className="ivory-btn ivory-btn-primary"
                    data-testid={`ivory-leaf-open-${activeDescriptor.id}`}
                    onClick={() => {
                      openRightTabSafe(ctx, activeDescriptor.tabKind!)
                      onClose()
                    }}
                  >
                    {translate(locale, 'leavesOpenTabAction')}
                  </button>
                </div>
              ) : null}
            </section>
          ) : null}
        </div>
      </aside>
    </div>
  )

  if (typeof createPortal === 'function' && typeof document !== 'undefined' && document.body) {
    return createPortal(overlay, document.body)
  }
  return overlay
}
