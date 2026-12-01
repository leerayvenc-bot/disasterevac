import { Clock } from 'lucide-react'
import { useNow } from '../hooks/useNow'
import { formatElapsed, waitTier } from '../utils/time'
import './WaitTimer.css'

export default function WaitTimer({ since }) {
  const now = useNow()
  const ms = Math.max(0, now - since)
  const tier = waitTier(ms)
  return (
    <span className={`wait wait--${tier}`}>
      <Clock size={14} strokeWidth={2.5} aria-hidden="true" />
      {formatElapsed(ms)}
      {tier === 'late' && <span> Late</span>}
    </span>
  )
}
