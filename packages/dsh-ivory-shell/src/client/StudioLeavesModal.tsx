/**
 * 19th-Century Herbarium / Scholar's Notebook Studio Leaves Drawer (`Track B.5`).
 *
 * - 100% data-driven from `StudioLeafDescriptor[]` (zero per-module special cases).
 * - Pure deterministic inline SVG botanical sapling (`buildBotanicalTreeLayout`).
 * - Zero background polling when closed: fetches all `/health` endpoints in parallel
 *   (`Promise.allSettled`) only on open, explicit Refresh, or after a control update.
 * - Portals its fixed overlay to `document.body` (keeps compiled CSS free of `position: fixed`).
 */
import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import type { Context } from '@deepseek-ai/cordis'
import {
  DEFAULT_STUDIO_LEAVES,
  buildBotanicalTreeLayout,
  buildLeafSnapshot,
  summarizeLeaves,
  type BotanicalLeafNodeLayout,
  type BotanicalSpineNodeLayout,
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
  readonly initialSnapshots?: Readonly<Record<string, StudioLeafSnapshot>>
  readonly onSnapshotsChange?: (next: Readonly<Record<string, StudioLeafSnapshot>>) => void
}

export interface LeafWashStyle {
  readonly fill: string
  readonly fillOpacity: number
  readonly stroke: string
  readonly veinStroke: string
}

export function getLeafWashStyle(status: StudioLeafHealthStatus | null): LeafWashStyle {
  if (status === 'healthy') {
    return {
      fill: 'var(--ivory-leaf-healthy)',
      fillOpacity: 0.3,
      stroke: 'var(--ivory-leaf-healthy)',
      veinStroke: 'var(--ivory-leaf-healthy)',
    }
  }
  if (status === 'degraded') {
    return {
      fill: 'var(--ivory-leaf-degraded)',
      fillOpacity: 0.36,
      stroke: 'var(--ivory-leaf-degraded)',
      veinStroke: 'var(--ivory-leaf-degraded)',
    }
  }
  if (status === 'fault') {
    return {
      fill: 'var(--ivory-leaf-fault)',
      fillOpacity: 0.38,
      stroke: 'var(--ivory-leaf-fault)',
      veinStroke: 'var(--ivory-leaf-fault)',
    }
  }
  // Dormant / paused / silent / checking
  return {
    fill: 'var(--ivory-leaf-dormant)',
    fillOpacity: 0.08,
    stroke: 'var(--ivory-leaf-dormant)',
    veinStroke: 'var(--ivory-leaf-dormant)',
  }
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

export async function probeLeafEndpoint(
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

export async function probeAllStudioLeaves(
  descriptors: readonly StudioLeafDescriptor[],
  fetchImpl?: typeof fetch,
): Promise<Readonly<Record<string, StudioLeafSnapshot>>> {
  const f = fetchImpl ?? (typeof globalThis.fetch === 'function' ? globalThis.fetch : undefined)
  if (!f) return {}
  const results = await Promise.allSettled(
    descriptors.map((desc) => probeLeafEndpoint(desc, f)),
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
  return nextMap
}

export function StudioLeavesModal({
  ctx,
  open,
  locale,
  onClose,
  descriptors = DEFAULT_STUDIO_LEAVES,
  initialSnapshots,
  onSnapshotsChange,
}: StudioLeavesModalProps) {
  const [snapshotsById, setSnapshotsById] = useState<Readonly<Record<string, StudioLeafSnapshot>>>(
    () => initialSnapshots ?? {},
  )
  const [selectedId, setSelectedId] = useState<string>(() => descriptors[0]?.id ?? '')
  const [loading, setLoading] = useState(false)
  const [controlBusyId, setControlBusyId] = useState<string | null>(null)
  const [controlError, setControlError] = useState<string | null>(null)

  const commitSnapshots = (next: Readonly<Record<string, StudioLeafSnapshot>>): void => {
    setSnapshotsById(next)
    onSnapshotsChange?.(next)
  }

  const refreshAll = async (): Promise<void> => {
    if (typeof globalThis.fetch !== 'function') return
    setLoading(true)
    setControlError(null)
    try {
      const nextMap = await probeAllStudioLeaves(descriptors, globalThis.fetch)
      commitSnapshots(nextMap)
    } finally {
      setLoading(false)
    }
  }

  // Lazy fetch ONLY when drawer opens (zero background polling when closed)
  useEffect(() => {
    if (!open) return undefined
    if (initialSnapshots && Object.keys(initialSnapshots).length > 0) {
      setSnapshotsById(initialSnapshots)
    }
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

  const tree = buildBotanicalTreeLayout(descriptors)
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
      const nextMap = { ...snapshotsById, [descriptor.id]: updated }
      commitSnapshots(nextMap)
    } catch (err) {
      setControlError(err instanceof Error ? err.message : String(err))
    } finally {
      setControlBusyId(null)
    }
  }

  const selectLeaf = (id: string): void => {
    setSelectedId(id)
    setControlError(null)
  }

  const renderSpineNode = (node: BotanicalSpineNodeLayout) => {
    const snap = snapshotsById[node.descriptor.id] ?? null
    const status = snap?.status ?? null
    const wash = getLeafWashStyle(status)
    const isSelected = activeDescriptor?.id === node.descriptor.id
    const label = resolveLabel(locale, node.descriptor.labelKey)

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
        onClick={() => selectLeaf(node.descriptor.id)}
        onKeyDown={(ev: any) => {
          if (ev?.key === 'Enter' || ev?.key === ' ') {
            ev?.preventDefault?.()
            selectLeaf(node.descriptor.id)
          }
        }}
      >
        {/* Subtle engraved leader tick */}
        <path
          d={node.tickPath}
          fill="none"
          stroke="var(--ivory-ink-muted)"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        {isSelected ? (
          <circle
            cx={node.cx}
            cy={node.cy}
            r={node.ringRadius + 4.8}
            fill="none"
            stroke="var(--ivory-ink)"
            strokeWidth="1.4"
            strokeOpacity="0.55"
          />
        ) : null}
        <circle
          className="ivory-spine-ring"
          cx={node.cx}
          cy={node.cy}
          r={node.ringRadius}
          fill="var(--ivory-paper)"
          stroke={isSelected ? 'var(--ivory-ink)' : wash.stroke}
          strokeWidth={isSelected ? 2.2 : 1.6}
        />
        <circle
          cx={node.cx}
          cy={node.cy}
          r={3.0}
          fill={wash.fill}
          fillOpacity={Math.min(1, wash.fillOpacity + 0.48)}
        />
        <text
          x={node.labelX}
          y={node.labelY}
          textAnchor={node.labelAnchor}
          fill={isSelected ? 'var(--ivory-ink)' : 'var(--ivory-ink-muted)'}
          stroke="var(--ivory-desk)"
          strokeWidth="4"
          paintOrder="stroke"
          fontSize="14.5"
          fontWeight={isSelected ? '600' : '500'}
          fontFamily="var(--ivory-font-sans)"
        >
          {label}
        </text>
      </g>
    )
  }

  const renderLeafNode = (node: BotanicalLeafNodeLayout) => {
    const snap = snapshotsById[node.descriptor.id] ?? null
    const status = snap?.status ?? null
    const wash = getLeafWashStyle(status)
    const isSelected = activeDescriptor?.id === node.descriptor.id
    const label = resolveLabel(locale, node.descriptor.labelKey)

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
        onClick={() => selectLeaf(node.descriptor.id)}
        onKeyDown={(ev: any) => {
          if (ev?.key === 'Enter' || ev?.key === ' ') {
            ev?.preventDefault?.()
            selectLeaf(node.descriptor.id)
          }
        }}
      >
        {/* Graceful primary branchlet & 3 forked sub-twigs */}
        <path
          d={node.twigPath}
          fill="none"
          stroke={isSelected ? 'var(--ivory-ink)' : 'var(--ivory-ink-muted)'}
          strokeWidth={isSelected ? 2.1 : 1.65}
          strokeLinecap="round"
        />
        {node.subTwigPaths.map((subPath, idx) => (
          <path
            key={`sub-${idx}`}
            d={subPath}
            fill="none"
            stroke={isSelected ? 'var(--ivory-ink)' : 'var(--ivory-ink-muted)'}
            strokeWidth={isSelected ? 1.45 : 1.15}
            strokeLinecap="round"
          />
        ))}

        {/* Cluster of 9 pointed watercolor-wash botanical leaves + central midrib veins */}
        {node.leaflets.map((lf, idx) => (
          <g
            key={`lf-${idx}`}
            transform={`translate(${lf.cx}, ${lf.cy}) rotate(${lf.angleDeg}) scale(${lf.scale})`}
          >
            {isSelected && idx === 0 ? (
              <path
                d={lf.leafPath}
                transform="translate(-1.8, 0) scale(1.22, 1.36)"
                fill="none"
                stroke="var(--ivory-ink)"
                strokeWidth="1.2"
                strokeOpacity="0.45"
              />
            ) : null}
            <path
              className="ivory-leaf-blade"
              d={lf.leafPath}
              fill={wash.fill}
              fillOpacity={Math.min(0.65, Math.max(0.05, wash.fillOpacity * lf.opacityMul))}
              stroke={isSelected ? 'var(--ivory-ink)' : wash.stroke}
              strokeWidth={isSelected ? 1.8 : 1.25}
              strokeLinejoin="round"
            />
            <path
              d={lf.veinPath}
              fill="none"
              stroke={isSelected ? 'var(--ivory-ink)' : wash.veinStroke}
              strokeWidth="0.8"
              strokeOpacity="0.7"
              strokeLinecap="round"
            />
          </g>
        ))}

        <text
          x={node.labelX}
          y={node.labelY}
          textAnchor={node.labelAnchor}
          fill={isSelected ? 'var(--ivory-ink)' : 'var(--ivory-ink-muted)'}
          stroke="var(--ivory-desk)"
          strokeWidth="4.2"
          paintOrder="stroke"
          fontSize="14.5"
          fontWeight={isSelected ? '600' : '500'}
          fontFamily="var(--ivory-font-sans)"
        >
          {label}
        </text>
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

          <div className="ivory-leaves-grid">
            <div className="ivory-leaves-svg-card">
              <svg
                className="ivory-leaves-svg"
                data-testid="ivory-leaves-svg"
                viewBox={`0 0 ${tree.width} ${tree.height}`}
                role="img"
                aria-label={translate(locale, 'leavesDrawerTitle')}
              >
                {/* Stacked Antique Scholar's Books Base (soaring 300×840 scale) */}
                <g
                  data-testid="ivory-tower-books"
                  transform={`translate(${tree.towerCenterX}, ${tree.towerBaseY}) scale(0.84, 0.84)`}
                >
                  {/* Bottom Leather-Bound Tome */}
                  <path
                    d="M -68 20 L -6 40 L 70 20 L 8 3 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M -68 20 Q -72 26 -68 32 L -6 52 Q -2 46 -6 40 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.11"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  {/* Raised binding ribs on bottom spine */}
                  <line x1="-50" y1="26" x2="-50" y2="38" stroke="var(--ivory-ink-muted)" strokeWidth="0.9" />
                  <line x1="-26" y1="34" x2="-26" y2="46" stroke="var(--ivory-ink-muted)" strokeWidth="0.9" />
                  <path
                    d="M -6 40 L -6 52 L 70 32 L 70 20 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  <line x1="-2" y1="44" x2="67" y2="25.2" stroke="var(--ivory-ink-muted)" strokeWidth="0.85" />
                  <line x1="-2" y1="48" x2="67" y2="29.2" stroke="var(--ivory-ink-muted)" strokeWidth="0.7" strokeOpacity="0.65" />

                  {/* Top Scholar's Tome */}
                  <path
                    d="M -58 6 L -3 24 L 60 6 L 6 -9 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M -58 6 Q -61 11.5 -58 17 L -3 35 Q 0 29.5 -3 24 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.09"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  <line x1="-42" y1="11.5" x2="-42" y2="22.5" stroke="var(--ivory-ink-muted)" strokeWidth="0.85" />
                  <line x1="-20" y1="18.5" x2="-20" y2="29.5" stroke="var(--ivory-ink-muted)" strokeWidth="0.85" />
                  <path
                    d="M -3 24 L -3 35 L 60 17 L 60 6 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                    strokeLinejoin="round"
                  />
                  <line x1="0" y1="28" x2="57" y2="11.5" stroke="var(--ivory-ink-muted)" strokeWidth="0.85" />
                  <line x1="0" y1="31.5" x2="57" y2="15" stroke="var(--ivory-ink-muted)" strokeWidth="0.7" strokeOpacity="0.65" />
                </g>

                {/* Engraved Slender Soaring Ivory Tower (~3H:1W scroll) */}
                <g
                  data-testid="ivory-tower-architecture"
                  transform={`translate(${tree.towerCenterX}, ${tree.towerBaseY}) scale(0.82, 1.32)`}
                >
                  {/* Octagonal Base Plinth */}
                  <path
                    d="M -27 6 L -24 -44 L 24 -44 L 27 6 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.55"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 10 6 L 9.5 -44 L 24 -44 L 27 6 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.075"
                  />
                  {/* Gothic Arched Timber Doorway */}
                  <path
                    d="M -8 6 L -8 -16 Q 0 -27 8 -16 L 8 6 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.16"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.35"
                  />
                  <line x1="-3" y1="-19" x2="-3" y2="6" stroke="var(--ivory-ink-muted)" strokeWidth="0.75" />
                  <line x1="0" y1="-21" x2="0" y2="6" stroke="var(--ivory-ink-muted)" strokeWidth="0.75" />
                  <line x1="3" y1="-19" x2="3" y2="6" stroke="var(--ivory-ink-muted)" strokeWidth="0.75" />

                  {/* Molded Plinth Cornice */}
                  <rect
                    x="-27"
                    y="-49"
                    width="54"
                    height="5.5"
                    rx="1.5"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.4"
                  />

                  {/* Slender Tapered Octagonal Tower Shaft */}
                  <path
                    d="M -22 -49 L -16.5 -274 L 16.5 -274 L 22 -49 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.55"
                    strokeLinejoin="round"
                  />
                  {/* Right facet warm stone shading & engraved vertical arris lines */}
                  <path
                    d="M 7.5 -49 L 5.8 -274 L 16.5 -274 L 22 -49 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.075"
                  />
                  <line x1="-7.5" y1="-49" x2="-5.8" y2="-274" stroke="var(--ivory-ink-muted)" strokeWidth="0.85" strokeOpacity="0.65" />
                  <line x1="7.5" y1="-49" x2="5.8" y2="-274" stroke="var(--ivory-ink-muted)" strokeWidth="0.85" strokeOpacity="0.65" />
                  {/* Subtle stone masonry course ticks */}
                  <line x1="-18" y1="-112" x2="-10" y2="-112" stroke="var(--ivory-ink-muted)" strokeWidth="0.65" strokeOpacity="0.45" />
                  <line x1="8" y1="-178" x2="17" y2="-178" stroke="var(--ivory-ink-muted)" strokeWidth="0.65" strokeOpacity="0.45" />
                  <line x1="-16" y1="-238" x2="-8" y2="-238" stroke="var(--ivory-ink-muted)" strokeWidth="0.65" strokeOpacity="0.45" />

                  {/* Refined Arched Lancet Windows with stone sills */}
                  <path d="M -3.5 -224 Q 0 -232 3.5 -224 L 3.5 -208 L -3.5 -208 Z" fill="var(--ivory-ink)" fillOpacity="0.62" />
                  <line x1="-5" y1="-207" x2="5" y2="-207" stroke="var(--ivory-ink)" strokeWidth="1.1" />
                  <path d="M -3.8 -156 Q 0 -164 3.8 -156 L 3.8 -140 L -3.8 -140 Z" fill="var(--ivory-ink)" fillOpacity="0.62" />
                  <line x1="-5.2" y1="-139" x2="5.2" y2="-139" stroke="var(--ivory-ink)" strokeWidth="1.1" />
                  <path d="M 11 -90 Q 13.5 -95 16 -90 L 16 -76 L 11 -76 Z" fill="var(--ivory-ink)" fillOpacity="0.45" />

                  {/* Corbelled Balcony Gallery */}
                  <path
                    d="M -24 -274 L -17 -263 L 17 -263 L 24 -274 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.4"
                    strokeLinejoin="round"
                  />
                  {/* Corbel arches */}
                  {[-15, -9, -3, 3, 9, 15].map((cx) => (
                    <path
                      key={`corbel-${cx}`}
                      d={`M ${cx - 2.5} -264 Q ${cx} -271 ${cx + 2.5} -264`}
                      fill="none"
                      stroke="var(--ivory-ink-muted)"
                      strokeWidth="0.9"
                    />
                  ))}
                  {/* Gallery Balustrade */}
                  <rect
                    x="-25"
                    y="-291"
                    width="50"
                    height="17"
                    rx="1.5"
                    fill="var(--ivory-paper)"
                    fillOpacity="0.88"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                  />
                  {[-20, -15, -10, -5, 0, 5, 10, 15, 20].map((rx) => (
                    <line
                      key={`rail-${rx}`}
                      x1={rx}
                      y1="-291"
                      x2={rx}
                      y2="-274"
                      stroke="var(--ivory-ink-muted)"
                      strokeWidth="0.9"
                    />
                  ))}

                  {/* Arched Belfry Lantern Cupola */}
                  <path
                    d="M -13.5 -291 L -13.5 -346 L 13.5 -346 L 13.5 -291 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.45"
                  />
                  <path d="M 5 -291 L 5 -346 L 13.5 -346 L 13.5 -291 Z" fill="var(--ivory-ink)" fillOpacity="0.07" />
                  <path d="M -4.5 -314 Q 0 -324 4.5 -314 L 4.5 -295 L -4.5 -295 Z" fill="var(--ivory-ink)" fillOpacity="0.58" />
                  <path d="M -9.5 -338 Q -6.5 -344 -3.5 -338 L -3.5 -323 L -9.5 -323 Z" fill="var(--ivory-ink)" fillOpacity="0.48" />
                  <path d="M 3.5 -338 Q 6.5 -344 9.5 -338 L 9.5 -323 L 3.5 -323 Z" fill="var(--ivory-ink)" fillOpacity="0.48" />
                  <rect x="-15.5" y="-349" width="31" height="3.5" rx="1" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1.2" />

                  {/* Ogee / Onion Dome & Slender Finial Spire */}
                  <path
                    d="M -15.5 -349 Q -13 -368 0 -380 Q 13 -368 15.5 -349 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.5"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 4 -349 Q 8 -364 0 -380 Q 13 -368 15.5 -349 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.08"
                  />
                  <circle cx="0" cy="-382" r="2.2" fill="var(--ivory-ink)" />
                  <line
                    x1="0"
                    y1="-382"
                    x2="0"
                    y2="-412"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                  />
                </g>

                {/* Delicate Engraved Roots Draping Over Books */}
                {tree.rootPaths.map((d, idx) => (
                  <path
                    key={`root-${idx}`}
                    d={d}
                    fill="none"
                    stroke="var(--ivory-ink-muted)"
                    strokeWidth={idx < 4 ? 1.5 : 1.1}
                    strokeLinecap="round"
                  />
                ))}

                {/* Spiraling Botanical Vine Wrapping the Ivory Tower */}
                <path
                  d={tree.rootTrunkPath}
                  fill="none"
                  stroke="var(--ivory-ink)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeOpacity="0.82"
                />
                <path
                  d={tree.upperTrunkPath}
                  fill="none"
                  stroke="var(--ivory-ink)"
                  strokeWidth="1.95"
                  strokeLinecap="round"
                  strokeOpacity="0.78"
                />

                {/* Ambient Herbarium Leaflets at Crown Tip & Book Base */}
                {tree.ambientLeaves.map((lf, idx) => (
                  <g
                    key={`amb-${idx}`}
                    transform={`translate(${lf.cx}, ${lf.cy}) rotate(${lf.angleDeg}) scale(${lf.scale})`}
                    aria-hidden="true"
                  >
                    <path
                      d={lf.leafPath}
                      fill="var(--ivory-leaf-healthy)"
                      fillOpacity={0.2 * lf.opacityMul}
                      stroke="var(--ivory-ink-muted)"
                      strokeWidth="1.05"
                      strokeLinejoin="round"
                    />
                    <path
                      d={lf.veinPath}
                      fill="none"
                      stroke="var(--ivory-ink-muted)"
                      strokeWidth="0.65"
                      strokeOpacity="0.55"
                    />
                  </g>
                ))}

                {/* Core Spine Architectural Rings & Optional Leaf Branchlet Clusters */}
                {tree.spineNodes.map(renderSpineNode)}
                {tree.leafNodes.map(renderLeafNode)}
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

                {activeSnapshot?.summary ? (
                  <p
                    className="ivory-leaves-inspector-summary"
                    data-testid="ivory-leaves-inspector-summary"
                  >
                    {activeSnapshot.summary}
                  </p>
                ) : null}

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
        </div>
      </aside>
    </div>
  )

  if (typeof createPortal === 'function' && typeof document !== 'undefined' && document.body) {
    return createPortal(overlay, document.body)
  }
  return overlay
}
