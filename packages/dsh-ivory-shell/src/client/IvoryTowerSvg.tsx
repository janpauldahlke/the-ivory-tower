/**
 * Abstract pixel-sprite Ivory Tower totem (`32×96`, exact 3H:1W, `crispEdges`).
 *
 * Fits identically in both the collapsed 44px left rail and the expanded left sidebar,
 * anchored cleanly right above `···` / `··· Mehr`. Every Core Spine stone block and
 * flanking Optional Leaf pixel sprig reflects real live `/health` status at a glance;
 * clicking any pixel or the tower opens the Studio Leaves inspector drawer.
 */
import type {
  StudioLeafDescriptor,
  StudioLeafHealthStatus,
  StudioLeafSnapshot,
} from '../core/leaves.ts'
import {
  EN_MESSAGES,
  translate,
  type IvoryLocale,
  type IvoryMessageKey,
} from '../shared/i18n.ts'
import { getLeafWashStyle } from './StudioLeavesModal.tsx'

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

  // Dynamic vertical spacing across the shaft (y = 26..78) so any N spine/leaf modules fit cleanly
  const shaftTop = 28
  const shaftBottom = 78

  return (
    <svg
      className="ivory-leaves-tower-svg"
      data-testid="ivory-leaves-svg"
      viewBox="0 0 32 96"
      width={32}
      height={96}
      shapeRendering="crispEdges"
      role="img"
      aria-label={translate(locale, 'leavesDrawerTitle')}
    >
      {/* Abstract Pixel-Sprite Ivory Tower Silhouette (100% crisp geometric blocks) */}
      <g data-testid="ivory-tower-architecture">
        {/* Finial spire */}
        <rect x="15" y="4" width="2" height="6" fill="var(--ivory-ink)" fillOpacity="0.82" />
        {/* Stepped dome / cupola */}
        <rect x="13" y="10" width="6" height="3" fill="var(--ivory-ink)" fillOpacity="0.72" />
        <rect x="12" y="13" width="8" height="7" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        {/* Gallery balcony bar */}
        <rect x="10" y="20" width="12" height="3" fill="var(--ivory-ink)" fillOpacity="0.82" />
        {/* Slender vertical tower shaft */}
        <rect
          x="12"
          y="23"
          width="8"
          height="61"
          fill="var(--ivory-paper)"
          stroke="var(--ivory-ink)"
          strokeWidth="1"
        />
        {/* Subtle right-side architectural shade */}
        <rect x="17" y="24" width="2" height="59" fill="var(--ivory-ink)" fillOpacity="0.08" />
        {/* Minimal pixel doorway */}
        <rect x="15" y="79" width="2" height="5" fill="var(--ivory-ink)" fillOpacity="0.55" />
      </g>

      {/* Minimal 2-bar stacked book plinth */}
      <g data-testid="ivory-tower-books">
        <rect x="8" y="84" width="16" height="3" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
        <rect x="6" y="88" width="20" height="3" fill="var(--ivory-paper)" stroke="var(--ivory-ink)" strokeWidth="1" />
      </g>

      {/* Core Spine Pixel Blocks embedded cleanly inside the shaft (bottom -> top) */}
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
              x="14"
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

      {/* Flanking Optional Leaf Pixel Sprigs (alternating left/right up the tower) */}
      {leafItems.map((desc, idx) => {
        const snap = snapshotsById[desc.id] ?? null
        const status = snap?.status ?? null
        const wash = getLeafWashStyle(status)
        const isSelected = selectedId === desc.id
        const label = resolveLabel(locale, desc.labelKey)
        const tip = `${label} · ${statusLabel(locale, status)}`
        const isLeft = idx % 2 === 0
        const frac = leafItems.length <= 1 ? 0.5 : idx / (leafItems.length - 1)
        const y = Math.round(shaftBottom - 6 - frac * (shaftBottom - shaftTop - 4))
        const isDormant = status === 'paused' || status === 'silent'

        // Pixel stem connecting tower wall to the 2-pixel leaf sprig
        const stemX = isLeft ? 8 : 21
        const leafX1 = isLeft ? 4 : 24
        const leafX2 = isLeft ? 2 : 27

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
            {/* 1px crisp pixel twig */}
            <rect
              x={stemX}
              y={y + 1}
              width="3"
              height="1"
              fill="var(--ivory-ink-muted)"
              fillOpacity="0.7"
            />
            {/* Primary 4×4 pixel leaf block */}
            <rect
              className="ivory-leaf-blade"
              x={leafX1}
              y={y - 1}
              width="4"
              height="4"
              fill={isDormant ? 'var(--ivory-paper)' : wash.fill}
              fillOpacity={isDormant ? 1 : 0.85}
              stroke={isSelected ? 'var(--ivory-ink)' : wash.stroke}
              strokeWidth={isSelected ? 1.4 : 0.9}
            />
            {/* Tiny 2×2 upper pixel bud for organic sprig silhouette */}
            <rect
              x={leafX2}
              y={y - 3}
              width="2"
              height="2"
              fill={isDormant ? 'none' : wash.fill}
              fillOpacity={isDormant ? 0 : 0.6}
              stroke={wash.stroke}
              strokeWidth="0.7"
            />
          </g>
        )
      })}
    </svg>
  )
}
