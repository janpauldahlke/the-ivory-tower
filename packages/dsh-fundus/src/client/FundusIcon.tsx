/** Minimal archive / index-card icon for the Fundus right-sidebar tab. */
export function FundusIcon(props: { size?: number; className?: string }) {
  const size = props.size ?? 18
  return (
    <svg
      className={props.className as string | undefined}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect x="3" y="4" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7 9h10M7 13h7M7 17h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}
