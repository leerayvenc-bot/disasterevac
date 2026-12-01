import { useCallback, useRef, useState } from 'react'
import './Snack.css'

export function useSnack() {
  const [snack, setSnack] = useState(null)
  const timer = useRef(null)
  const notify = useCallback((text, tone = 'success') => {
    clearTimeout(timer.current)
    setSnack({ text, tone })
    timer.current = setTimeout(() => setSnack(null), 5000)
  }, [])
  return [snack, notify]
}

export default function Snack({ snack }) {
  if (!snack) return null
  return (
    <div className={`snack snack--${snack.tone}`} role={snack.tone === 'error' ? 'alert' : 'status'}>
      {snack.text}
    </div>
  )
}
