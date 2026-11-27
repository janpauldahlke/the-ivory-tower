/**
 * Studio brand slots (`sidebar.brand.mark`, `sidebar.brand.name`, `conversation.hero.brand.mark`).
 */
import type { IvoryDeskStore } from './deskClient.ts'
import { useIvoryStoreSnapshot } from './deskClient.ts'

export interface BrandMarkProps {
  readonly size?: number
}

export function IvoryBrandMark(props: BrandMarkProps) {
  const size = typeof props.size === 'number' && props.size > 0 ? props.size : 20
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      data-ivory-brand-mark="true"
    >
      <path d="M5 20H19" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M7 17.2H17" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path
        d="M9 8.2V17.2M12 8.2V17.2M15 8.2V17.2"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M6.5 8.2H17.5L15.8 5H8.2L6.5 8.2Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function IvoryHeroBrandMark(props: BrandMarkProps) {
  const size = typeof props.size === 'number' && props.size > 0 ? props.size : 32
  return <IvoryBrandMark size={size} />
}

export function createIvoryBrandName(deskStore: IvoryDeskStore) {
  return function IvoryBrandName() {
    const snap = useIvoryStoreSnapshot(deskStore)
    return (
      <span className="ivory-brand-name" data-testid="ivory-brand-name">
        {snap.brandTitle || 'IVORY TOWER'}
      </span>
    )
  }
}
