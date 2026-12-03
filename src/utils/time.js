const pad = (n) => String(n).padStart(2, '0')

// MM:SS, or H:MM:SS from 60 minutes
export function formatElapsed(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`
}

// normal under 5:00, amber 5:00 to 9:59, late from 10:00
export function waitTier(ms) {
  if (ms >= 10 * 60 * 1000) return 'late'
  if (ms >= 5 * 60 * 1000) return 'amber'
  return 'normal'
}

// 'N min ago' under an hour, then the clock time
export function formatAgo(ts, now = Date.now()) {
  const min = Math.floor(Math.max(0, now - ts) / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min} min ago`
  return new Intl.DateTimeFormat([], { hour: '2-digit', minute: '2-digit' }).format(ts)
}
