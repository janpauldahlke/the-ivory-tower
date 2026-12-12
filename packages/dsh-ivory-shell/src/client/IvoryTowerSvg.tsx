/**
 * Minimalist, stylistic 130×390 (exact 3H:1W) Ivory Tower & Spiraling Vine SVG.
 * Lives directly at the bottom of the left sidebar (above `··· Mehr`), showing
 * live module health at a glance with zero clipped text clutter. Clicking any
 * leaf or spine ring opens the Studio Leaves inspector pre-selected to that module.
 */
import {
  buildBotanicalTreeLayout,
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
  const tree = buildBotanicalTreeLayout(descriptors)

  return (
    <svg
      className="ivory-leaves-tower-svg"
      data-testid="ivory-leaves-svg"
      viewBox={`0 0 ${tree.width} ${tree.height}`}
      role="img"
      aria-label={translate(locale, 'leavesDrawerTitle')}
    >
      {/* Minimalist Two-Stroke Stacked Book Base */}
      <g
        data-testid="ivory-tower-books"
        transform={`translate(${tree.towerCenterX}, ${tree.towerBaseY})`}
      >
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

      {/* Slender Minimalist Architectural Ivory Tower Silhouette */}
      <g
        data-testid="ivory-tower-architecture"
        transform={`translate(${tree.towerCenterX}, ${tree.towerBaseY})`}
      >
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
        <path
          d="M -3.2 2 L -3.2 -8 Q 0 -13 3.2 -8 L 3.2 2 Z"
          fill="var(--ivory-ink)"
          fillOpacity="0.18"
          stroke="var(--ivory-ink)"
          strokeWidth="0.9"
        />
        <line
          x1="0"
          y1="-102"
          x2="0"
          y2="-112"
          stroke="var(--ivory-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
        <line
          x1="0"
          y1="-168"
          x2="0"
          y2="-178"
          stroke="var(--ivory-ink)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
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
        <rect
          x="-6"
          y="-266"
          width="12"
          height="31"
          fill="var(--ivory-paper)"
          stroke="var(--ivory-ink)"
          strokeWidth="1.05"
        />
        <line
          x1="0"
          y1="-256"
          x2="0"
          y2="-244"
          stroke="var(--ivory-ink)"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeOpacity="0.5"
        />
        <path
          d="M -7 -266 Q -6 -279 0 -286 Q 6 -279 7 -266 Z"
          fill="var(--ivory-paper)"
          stroke="var(--ivory-ink)"
          strokeWidth="1.1"
          strokeLinejoin="round"
        />
        <line
          x1="0"
          y1="-286"
          x2="0"
          y2="-308"
          stroke="var(--ivory-ink)"
          strokeWidth="1.05"
          strokeLinecap="round"
        />
      </g>

      {/* Two Quiet Engraved Roots */}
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

      {/* Single Graceful Spiraling Botanical Vine */}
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

      {/* Minimal 2-Bud Crown Accent */}
      {tree.ambientLeaves.map((lf, idx) => (
        <g
          key={`amb-${idx}`}
          transform={`translate(${lf.cx}, ${lf.cy}) rotate(${lf.angleDeg}) scale(${lf.scale})`}
          aria-hidden="true"
        >
          <path
            d={lf.leafPath}
            fill="var(--ivory-leaf-healthy)"
            fillOpacity={0.22 * lf.opacityMul}
            stroke="var(--ivory-ink-muted)"
            strokeWidth="0.95"
            strokeLinejoin="round"
          />
        </g>
      ))}

      {/* Core Spine Nodes (clickable, tooltip on hover, zero clipped labels) */}
      {tree.spineNodes.map((node) => {
        const snap = snapshotsById[node.descriptor.id] ?? null
        const status = snap?.status ?? null
        const wash = getLeafWashStyle(status)
        const isSelected = selectedId === node.descriptor.id
        const label = resolveLabel(locale, node.descriptor.labelKey)
        const tip = `${label} · ${statusLabel(locale, status)}`

        return (
          <g
            key={node.descriptor.id}
            className="ivory-leaf-node"
            role="button"
            tabIndex={0}
            aria-label={tip}
            data-testid={`ivory-leaf-node-${node.descriptor.id}`}
            data-leaf-id={node.descriptor.id}
            data-leaf-status={status ?? 'checking'}
            onClick={(ev: any) => {
              ev?.stopPropagation?.()
              onSelectLeaf(node.descriptor.id)
            }}
            onKeyDown={(ev: any) => {
              if (ev?.key === 'Enter' || ev?.key === ' ') {
                ev?.preventDefault?.()
                ev?.stopPropagation?.()
                onSelectLeaf(node.descriptor.id)
              }
            }}
          >
            <title>{tip}</title>
            <circle
              className="ivory-spine-ring"
              cx={node.cx}
              cy={node.cy}
              r={node.ringRadius}
              fill="var(--ivory-paper)"
              stroke={isSelected ? 'var(--ivory-ink)' : wash.stroke}
              strokeWidth={isSelected ? 1.8 : 1.3}
            />
            <circle
              cx={node.cx}
              cy={node.cy}
              r={1.7}
              fill={wash.fill}
              fillOpacity={Math.min(1, wash.fillOpacity + 0.5)}
            />
          </g>
        )
      })}

      {/* Optional Leaves (alternating twigs + calm watercolor leaves, clickable, tooltip on hover) */}
      {tree.leafNodes.map((node) => {
        const snap = snapshotsById[node.descriptor.id] ?? null
        const status = snap?.status ?? null
        const wash = getLeafWashStyle(status)
        const isSelected = selectedId === node.descriptor.id
        const label = resolveLabel(locale, node.descriptor.labelKey)
        const tip = `${label} · ${statusLabel(locale, status)}`

        return (
          <g
            key={node.descriptor.id}
            className="ivory-leaf-node"
            role="button"
            tabIndex={0}
            aria-label={tip}
            data-testid={`ivory-leaf-node-${node.descriptor.id}`}
            data-leaf-id={node.descriptor.id}
            data-leaf-status={status ?? 'checking'}
            onClick={(ev: any) => {
              ev?.stopPropagation?.()
              onSelectLeaf(node.descriptor.id)
            }}
            onKeyDown={(ev: any) => {
              if (ev?.key === 'Enter' || ev?.key === ' ') {
                ev?.preventDefault?.()
                ev?.stopPropagation?.()
                onSelectLeaf(node.descriptor.id)
              }
            }}
          >
            <title>{tip}</title>
            <path
              d={node.twigPath}
              fill="none"
              stroke={isSelected ? 'var(--ivory-ink)' : 'var(--ivory-ink-muted)'}
              strokeWidth={isSelected ? 1.4 : 1.05}
              strokeLinecap="round"
            />
            {node.subTwigPaths.map((subPath, idx) => (
              <path
                key={`sub-${idx}`}
                d={subPath}
                fill="none"
                stroke={isSelected ? 'var(--ivory-ink)' : 'var(--ivory-ink-muted)'}
                strokeWidth="0.85"
                strokeLinecap="round"
              />
            ))}
            {node.leaflets.map((lf, idx) => (
              <g
                key={`lf-${idx}`}
                transform={`translate(${lf.cx}, ${lf.cy}) rotate(${lf.angleDeg}) scale(${lf.scale})`}
              >
                <path
                  className="ivory-leaf-blade"
                  d={lf.leafPath}
                  fill={wash.fill}
                  fillOpacity={Math.min(0.65, Math.max(0.06, wash.fillOpacity * lf.opacityMul))}
                  stroke={isSelected ? 'var(--ivory-ink)' : wash.stroke}
                  strokeWidth={isSelected ? 1.45 : 1.05}
                  strokeLinejoin="round"
                />
                <path
                  d={lf.veinPath}
                  fill="none"
                  stroke={isSelected ? 'var(--ivory-ink)' : wash.veinStroke}
                  strokeWidth="0.6"
                  strokeOpacity="0.65"
                  strokeLinecap="round"
                />
              </g>
            ))}
          </g>
        )
      })}
    </svg>
  )
}
