// The four alert-status shapes. Shape carries meaning, so never swap them for color-only dots.
export default function StatusIcon({ status, size = 24 }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', 'aria-hidden': true, focusable: 'false' }
  if (status === 'pending') {
    return (
      <svg {...common}>
        <circle cx="12" cy="12" r="10" fill="var(--status-pending)" />
        <path d="M12 7v6M12 16v1" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    )
  }
  if (status === 'acknowledged') {
    return <svg {...common}><rect x="3" y="3" width="18" height="18" rx="3" fill="var(--status-acknowledged)" /></svg>
  }
  if (status === 'responding') {
    return <svg {...common}><path d="M12 2l10 10-10 10L2 12z" fill="var(--status-responding)" /></svg>
  }
  return (
    <svg {...common}>
      <circle cx="12" cy="12" r="10" fill="var(--status-resolved)" />
      <path d="M7 12l4 4 6-8" stroke="#fff" strokeWidth="2.5" fill="none" strokeLinecap="round" />
    </svg>
  )
}

export const STATUS_LABEL = {
  pending: 'Pending', acknowledged: 'Acknowledged', responding: 'Responding', resolved: 'Resolved',
}
