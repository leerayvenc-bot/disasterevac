export const NEED_LABELS = {
  medical: 'Medical help',
  trapped: 'Trapped',
  food_water: 'Food & water',
  evacuation: 'Evacuation',
}

export function alertTitle(alert) {
  const need = (alert.needs || []).map((n) => NEED_LABELS[n] || n).join(', ') || 'Help needed'
  const n = alert.headcount || 1
  return `${need} · ${n} ${n === 1 ? 'person' : 'people'}`
}

export function shortId(id) {
  return /^A-/.test(id) ? id : `A-${id.slice(-4).toUpperCase()}`
}

// urgent first, then the oldest first
export function byPriority(a, b) {
  if (a.urgent !== b.urgent) return a.urgent ? -1 : 1
  return a.createdAt - b.createdAt
}
