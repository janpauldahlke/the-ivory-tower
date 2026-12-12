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
          r={1.9}
          fill={wash.fill}
          fillOpacity={Math.min(1, wash.fillOpacity + 0.48)}
        />
        <text
          x={node.labelX}
          y={node.labelY}
          textAnchor={node.labelAnchor}
          fill={isSelected ? 'var(--ivory-ink)' : 'var(--ivory-ink-muted)'}
          stroke="var(--ivory-desk)"
          strokeWidth="2.8"
          paintOrder="stroke"
          fontSize="8.5"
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
          strokeWidth="2.8"
          paintOrder="stroke"
          fontSize="8.5"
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
                {/* Minimalist Architectural Ivory Tower Silhouette (130×390, exact 3H:1W) */}
                <g
                  data-testid="ivory-tower-books"
                  transform={`translate(${tree.towerCenterX}, ${tree.towerBaseY})`}
                >
                  {/* Simple two-stroke stacked book plinth */}
                  <path
                    d="M -28 8 L 0 15 L 28 8 L 28 13 L 0 20 L -28 13 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.05"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M -22 2 L 0 8 L 22 2 L 22 6.5 L 0 12.5 L -22 6.5 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.05"
                    strokeLinejoin="round"
                  />
                </g>

                <g
                  data-testid="ivory-tower-architecture"
                  transform={`translate(${tree.towerCenterX}, ${tree.towerBaseY})`}
                >
                  {/* Slender tapered shaft */}
                  <path
                    d="M -11 2 L -7 -226 L 7 -226 L 11 2 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.15"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M 3 2 L 2 -226 L 7 -226 L 11 2 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.06"
                  />
                  {/* Minimal arched doorway & two lancet slits */}
                  <path
                    d="M -3.2 2 L -3.2 -8 Q 0 -13 3.2 -8 L 3.2 2 Z"
                    fill="var(--ivory-ink)"
                    fillOpacity="0.18"
                    stroke="var(--ivory-ink)"
                    strokeWidth="0.9"
                  />
                  <line x1="0" y1="-102" x2="0" y2="-112" stroke="var(--ivory-ink)" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.55" />
                  <line x1="0" y1="-168" x2="0" y2="-178" stroke="var(--ivory-ink)" strokeWidth="1.5" strokeLinecap="round" strokeOpacity="0.55" />

                  {/* Clean gallery lip */}
                  <rect
                    x="-11.5"
                    y="-235"
                    width="23"
                    height="9"
                    rx="1.2"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.1"
                  />

                  {/* Minimal lantern cupola, ogee dome & needle spire */}
                  <rect
                    x="-6"
                    y="-266"
                    width="12"
                    height="31"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.05"
                  />
                  <line x1="0" y1="-256" x2="0" y2="-244" stroke="var(--ivory-ink)" strokeWidth="1.6" strokeLinecap="round" strokeOpacity="0.5" />
                  <path
                    d="M -7 -266 Q -6 -279 0 -286 Q 6 -279 7 -266 Z"
                    fill="var(--ivory-paper)"
                    stroke="var(--ivory-ink)"
                    strokeWidth="1.1"
                    strokeLinejoin="round"
                  />
                  <line x1="0" y1="-286" x2="0" y2="-308" stroke="var(--ivory-ink)" strokeWidth="1.05" strokeLinecap="round" />
                </g>

                {/* Two quiet engraved roots */}
                {tree.rootPaths.map((d, idx) => (
                  <path
                    key={`root-${idx}`}
                    d={d}
                    fill="none"
                    stroke="var(--ivory-ink-muted)"
                    strokeWidth="0.95"
                    strokeLinecap="round"
                  />
                ))}

                {/* Single graceful spiraling botanical vine */}
                <path
                  d={tree.rootTrunkPath}
                  fill="none"
                  stroke="var(--ivory-ink)"
                  strokeWidth="1.45"
                  strokeLinecap="round"
                  strokeOpacity="0.78"
                />
                <path
                  d={tree.upperTrunkPath}
                  fill="none"
                  stroke="var(--ivory-ink)"
                  strokeWidth="1.15"
                  strokeLinecap="round"
                  strokeOpacity="0.72"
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
