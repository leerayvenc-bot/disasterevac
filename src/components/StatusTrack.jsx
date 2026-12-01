import './StatusTrack.css'

const STEPS = [
  ['pending', 'Pending'],
  ['acknowledged', 'Ack.'],
  ['responding', 'Responding'],
  ['resolved', 'Resolved'],
]

export default function StatusTrack({ current, inline = false }) {
  const at = STEPS.findIndex(([key]) => key === current)
  return (
    <ol className={`track${inline ? ' track--inline' : ''}`} aria-label="Alert status">
      {STEPS.map(([key, label], i) => (
        <li key={key} className={`track__step${i === at ? ' track__step--current' : ''}`}
          aria-current={i === at ? 'step' : undefined}>
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            {i <= at
              ? <circle cx="5" cy="5" r="5" fill="currentColor" />
              : <circle cx="5" cy="5" r="4" fill="none" stroke="currentColor" strokeWidth="2" />}
          </svg>
          {label}
        </li>
      ))}
    </ol>
  )
}
