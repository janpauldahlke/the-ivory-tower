import type { CSSProperties, ReactNode } from 'react'

export interface PlatesIconProps {
  size?: number
  className?: string
  style?: CSSProperties
}

/** Minimal engraved-frame chart-line icon for the Plates sidebar tab & guide capsule. */
export function PlatesIcon({ size = 16, className, style }: PlatesIconProps = {}): ReactNode {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <rect x="1.5" y="1.5" width="13" height="13" rx="2" stroke="currentColor" strokeWidth="1.2" />
      <path d="M4 11 L7 7 L9.5 9.5 L12 5" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
    </svg>
  )
}
