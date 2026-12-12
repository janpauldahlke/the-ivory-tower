/**
 * Abstract pixel-sprite Ivory Tower totem (`40×96`, `crispEdges`) mounted in
 * DSH's official `sidebar.footer.action` slot — stacks directly above `···` / `··· Mehr`
 * in BOTH expanded (`wide: true`, aligned full-left) and collapsed (`wide: false`, centered
 * in the 44px rail) sidebar widths!
 *
 * Subtly tapered/stepped pixel architecture with larger organic stepped pixel-leaf sprigs
 * and zero background `setInterval` polling (single-shot mount probe + modal/toggle refresh).
 */
import { useEffect, useMemo, useState } from 'react'
import type { Context } from '@deepseek-ai/cordis'
import {
  DEFAULT_STUDIO_LEAVES,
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
import { useIvoryLocale } from './deskClient.ts'
import {
  StudioLeavesModal,
  getLeafWashStyle,
  probeAllStudioLeaves,
} from './StudioLeavesModal.tsx'

export interface IvoryTowerSvgProps {
  readonly descriptors: readonly StudioLeafDescriptor[]
  readonly snapshotsById: Readonly<Record<string, StudioLeafSnapshot>>
  readonly locale: IvoryLocale
  readonly selectedId?: string | null
  readonly onSelectLeaf: (id: string) => void
}

function resolveLabel(locale: IvoryLocale, key: string): string {
  if (key in EN_MESSAGES) {
    return translate(locale, key as IvoryMessageKey)
  }
  return key
}

function statusLabel(locale: IvoryLocale, status: StudioLeafHealthStatus | null): string {
  if (status === 'healthy') return translate(locale, 'leavesStatusHealthy')
  if (status === 'degraded') return translate(locale, 'leavesStatusDegraded')
  if (status === 'fault') return translate(locale, 'leavesStatusFault')
  if (status === 'paused') return translate(locale, 'leavesStatusPaused')
  if (status === 'silent') return translate(locale, 'leavesStatusSilent')
  return translate(locale, 'leavesStatusChecking')
}

export function IvoryTowerSvg({
  descriptors,
  snapshotsById,
  locale,
  selectedId,
  onSelectLeaf,
}: IvoryTowerSvgProps) {
  const spineItems = descriptors.filter((d) => d.group === 'spine')
  const leafItems = descriptors.filter((d) => d.group !== 'spine')

  const shaftTop = 28
  const shaftBottom = 78

  return (
    <svg
      className="ivory-leaves-tower-svg"
      data-testid="ivory-leaves-svg"
      viewBox="0 0 40 96"
      shapeRendering="crispEdges"
      role="img"
      aria-label={translate(locale, 'leavesDrawerTitle')}
    >
      {/* Subtly skewed / stepped abstract pixel-sprite Ivory Tower */}
      <g data-testid="ivory-tower-architecture">
        {/* Slight 1px organic spire offset */}
        <rect x="20" y="3" width="2" height="6" fill="var(--ivory-ink)" fillOpacity="0.82" />
        {/* Stepped dome & cupola */}
        <rect x="18" y="9" width="6" height="3" fill="var(--ivory-ink)" fillOpacity="0.72" />
        <rect x="16" y="12" width="9" height="7" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        <rect x="20" y="14" width="2" height="3" fill="var(--ivory-ink)" fillOpacity="0.48" />
        {/* Gallery ledge (slightly proud left/right) */}
        <rect x="14" y="19" width="13" height="3" fill="var(--ivory-ink)" fillOpacity="0.82" />

        {/* Gently tapered 3-tier stepped shaft (narrower at crown, slightly wider at base) */}
        <rect x="17" y="22" width="7" height="20" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        <rect x="16" y="42" width="9" height="20" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        <rect x="15" y="62" width="11" height="21" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        {/* Soft architectural side shadow */}
        <rect x="22" y="23" width="1" height="19" fill="var(--ivory-ink)" fillOpacity="0.1" />
        <rect x="22" y="43" width="2" height="19" fill="var(--ivory-ink)" fillOpacity="0.1" />
        <rect x="23" y="63" width="2" height="19" fill="var(--ivory-ink)" fillOpacity="0.1" />
        {/* Subtle skewed diagonal climbing pixel-vine across the shaft */}
        <rect x="16" y="74" width="2" height="2" fill="var(--ivory-ink)" fillOpacity="0.32" />
        <rect x="18" y="68" width="2" height="2" fill="var(--ivory-ink)" fillOpacity="0.32" />
        <rect x="21" y="59" width="2" height="2" fill="var(--ivory-ink)" fillOpacity="0.32" />
        <rect x="18" y="48" width="2" height="2" fill="var(--ivory-ink)" fillOpacity="0.32" />
        <rect x="17" y="36" width="2" height="2" fill="var(--ivory-ink)" fillOpacity="0.32" />
        <rect x="21" y="28" width="2" height="2" fill="var(--ivory-ink)" fillOpacity="0.32" />
        {/* Minimal doorway */}
        <rect x="19" y="78" width="3" height="5" fill="var(--ivory-ink)" fillOpacity="0.55" />
      </g>

      {/* Subtly skewed 2-tome stacked book plinth */}
      <g data-testid="ivory-tower-books">
        <rect x="11" y="83" width="18" height="3" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        <rect x="9" y="87" width="23" height="3" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        <rect x="12" y="90" width="19" height="1" fill="var(--ivory-ink)" fillOpacity="0.18" />
      </g>

      {/* Core Spine Pixel Blocks embedded along the gently tapered shaft */}
      {spineItems.map((desc, idx) => {
        const snap = snapshotsById[desc.id] ?? null
        const status = snap?.status ?? null
        const wash = getLeafWashStyle(status)
        const isSelected = selectedId === desc.id
        const label = resolveLabel(locale, desc.labelKey)
        const tip = `${label} · ${statusLabel(locale, status)}`
        const frac = spineItems.length <= 1 ? 0.5 : idx / (spineItems.length - 1)
        const y = Math.round(70 - frac * 40)
        const isDormant = status === 'paused' || status === 'silent'

        return (
          <g
            key={desc.id}
            className="ivory-leaf-node"
            role="button"
            tabIndex={0}
            aria-label={tip}
            data-testid={`ivory-leaf-node-${desc.id}`}
            data-leaf-id={desc.id}
            data-leaf-status={status ?? 'checking'}
            onClick={(ev: any) => {
              ev?.stopPropagation?.()
              onSelectLeaf(desc.id)
            }}
            onKeyDown={(ev: any) => {
              if (ev?.key === 'Enter' || ev?.key === ' ') {
                ev?.preventDefault?.()
                ev?.stopPropagation?.()
                onSelectLeaf(desc.id)
              }
            }}
          >
            <title>{tip}</title>
            <rect
              className="ivory-spine-ring"
              x="18"
              y={y}
              width="4"
              height="4"
              fill={isDormant ? 'var(--ivory-paper)' : wash.fill}
              fillOpacity={isDormant ? 1 : 0.85}
              stroke={isSelected ? 'var(--ivory-ink)' : wash.stroke}
              strokeWidth={isSelected ? 1.5 : 0.8}
            />
          </g>
        )
      })}

      {/* Slightly larger, organically angled stepped pixel-leaf clusters (left/right) */}
      {leafItems.map((desc, idx) => {
        const snap = snapshotsById[desc.id] ?? null
        const status = snap?.status ?? null
        const wash = getLeafWashStyle(status)
        const isSelected = selectedId === desc.id
        const label = resolveLabel(locale, desc.labelKey)
        const tip = `${label} · ${statusLabel(locale, status)}`
        const isLeft = idx % 2 === 0
        const frac = leafItems.length <= 1 ? 0.5 : idx / (leafItems.length - 1)
        const y = Math.round(shaftBottom - 6 - frac * (shaftBottom - shaftTop - 2))
        const isDormant = status === 'paused' || status === 'silent'

        // Angled 2-step pixel twig + larger 6×5 organic stepped pixel leaf blade
        const wallX = isLeft ? (y < 42 ? 17 : y < 62 ? 16 : 15) : (y < 42 ? 24 : y < 62 ? 25 : 26)
        const dir = isLeft ? -1 : 1
        const stem1X = isLeft ? wallX - 3 : wallX
        const stem2X = isLeft ? wallX - 6 : wallX + 3
        const bladeX = isLeft ? wallX - 11 : wallX + 5
        const tipX = isLeft ? wallX - 13 : wallX + 10
        const lowerX = isLeft ? wallX - 8 : wallX + 4

        return (
          <g
            key={desc.id}
            className="ivory-leaf-node"
            role="button"
            tabIndex={0}
            aria-label={tip}
            data-testid={`ivory-leaf-node-${desc.id}`}
            data-leaf-id={desc.id}
            data-leaf-status={status ?? 'checking'}
            onClick={(ev: any) => {
              ev?.stopPropagation?.()
              onSelectLeaf(desc.id)
            }}
            onKeyDown={(ev: any) => {
              if (ev?.key === 'Enter' || ev?.key === ' ') {
                ev?.preventDefault?.()
                ev?.stopPropagation?.()
                onSelectLeaf(desc.id)
              }
            }}
          >
            <title>{tip}</title>
            {/* Skewed upward-stepping pixel twig */}
            <rect x={stem1X} y={y + 1} width="3" height="1" fill="var(--ivory-ink-muted)" fillOpacity="0.72" />
            <rect x={stem2X} y={y} width="3" height="1" fill="var(--ivory-ink-muted)" fillOpacity="0.72" />

            {/* Larger organic stepped pixel leaf (5×4 core + diagonal 3×2 tip + 3×2 base) */}
            <rect
              className="ivory-leaf-blade"
              x={bladeX}
              y={y - 3}
              width="6"
              height="4"
              fill={isDormant ? 'var(--ivory-paper)' : wash.fill}
              fillOpacity={isDormant ? 1 : 0.88}
              stroke={isSelected ? 'var(--ivory-ink)' : wash.stroke}
              strokeWidth={isSelected ? 1.4 : 0.9}
            />
            <rect
              x={tipX}
              y={y - 5}
              width="3"
              height="3"
              fill={isDormant ? 'var(--ivory-paper)' : wash.fill}
              fillOpacity={isDormant ? 0.5 : 0.72}
              stroke={wash.stroke}
              strokeWidth="0.75"
            />
            <rect
              x={lowerX + (dir < 0 ? 1 : 0)}
              y={y + 1}
              width="3"
              height="2"
              fill={isDormant ? 'none' : wash.fill}
              fillOpacity={isDormant ? 0 : 0.55}
            />
          </g>
        )
      })}
    </svg>
  )
}

export interface StudioLeavesFooterProps {
  readonly wide?: boolean
}

export function createStudioLeavesFooter(ctx: Context) {
  return function IvoryStudioLeavesFooter(props: StudioLeavesFooterProps) {
    const locale = useIvoryLocale(ctx)
    const [leavesOpen, setLeavesOpen] = useState(false)
    const [selectedLeafId, setSelectedLeafId] = useState<string | null>(null)
    const [leafSnapshots, setLeafSnapshots] = useState<
      Readonly<Record<string, StudioLeafSnapshot>>
    >({})

    // Single-shot mount probe (zero background setInterval polling)
    useEffect(() => {
      if (typeof globalThis.fetch !== 'function') return undefined
      let cancelled = false
      void probeAllStudioLeaves(DEFAULT_STUDIO_LEAVES, globalThis.fetch).then((next) => {
        if (!cancelled) setLeafSnapshots(next)
      })
      return () => {
        cancelled = true
      }
    }, [])

    const activeLeavesCount = useMemo(() => {
      let count = 0
      for (const desc of DEFAULT_STUDIO_LEAVES) {
        const snap = leafSnapshots[desc.id]
        if (snap && (snap.status === 'healthy' || snap.status === 'degraded')) {
          count += 1
        }
      }
      return count
    }, [leafSnapshots])
    const hasLeafSnapshots = Object.keys(leafSnapshots).length > 0
    const isCollapsed = props.wide === false

    return (
      <>
        <div
          className={
            isCollapsed
              ? 'ivory-leaves-tower-plaque ivory-leaves-tower-plaque-collapsed'
              : 'ivory-leaves-tower-plaque'
          }
          data-testid="ivory-leaves-btn"
          title={translate(locale, 'leavesButtonTooltip')}
          onClick={() => setLeavesOpen(true)}
        >
          <IvoryTowerSvg
            descriptors={DEFAULT_STUDIO_LEAVES}
            snapshotsById={leafSnapshots}
            locale={locale}
            selectedId={leavesOpen ? selectedLeafId : null}
            onSelectLeaf={(id) => {
              setSelectedLeafId(id)
              setLeavesOpen(true)
            }}
          />
          {!isCollapsed ? (
            <button
              type="button"
              className="ivory-leaves-tower-caption"
              aria-label={translate(locale, 'leavesDrawerTitle')}
              onClick={(ev: any) => {
                ev?.stopPropagation?.()
                setLeavesOpen(true)
              }}
            >
              <span className="ivory-leaves-footer-count" data-testid="ivory-leaves-footer-count">
                {hasLeafSnapshots
                  ? `${activeLeavesCount}/${DEFAULT_STUDIO_LEAVES.length}`
                  : `–/${DEFAULT_STUDIO_LEAVES.length}`}
              </span>
            </button>
          ) : null}
        </div>

        <StudioLeavesModal
          ctx={ctx}
          open={leavesOpen}
          locale={locale}
          initialSelectedId={selectedLeafId}
          onClose={() => setLeavesOpen(false)}
          initialSnapshots={leafSnapshots}
          onSnapshotsChange={setLeafSnapshots}
        />
      </>
    )
  }
}
