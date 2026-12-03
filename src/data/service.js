// Hard-coded demo data. Everything lives in memory and resets when you reload the page.
// The functions below keep the same names a real backend would use, so the screens
// don't need to change if you add one later.

const CENTER = { lat: 10.3157, lng: 123.8854 }
const near = (dLat, dLng) => ({
  lat: +(CENTER.lat + dLat).toFixed(5),
  lng: +(CENTER.lng + dLng).toFixed(5),
})
const minutesAgo = (m) => Date.now() - m * 60 * 1000
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/* ---------- hard-coded seed data ---------- */
function seed() {
  const data = {
    alerts: [
      { id: 'A-0142', ...near(0.002, 0.001), accuracyM: 5, headcount: 4, needs: ['medical'], urgent: true,
        note: 'Second floor, water rising.', phone: '09XX XXX XXXX', status: 'pending', createdAt: minutesAgo(3) },
      { id: 'A-0145', ...near(0.007, -0.004), accuracyM: 8, headcount: 2, needs: ['trapped'], urgent: true,
        status: 'pending', createdAt: minutesAgo(6) },
      { id: 'A-0147', ...near(-0.006, 0.008), accuracyM: 12, headcount: 9, needs: ['food_water'], urgent: false,
        status: 'pending', createdAt: minutesAgo(11) },
      { id: 'A-0139', ...near(0.006, 0.010), headcount: 2, needs: ['trapped'], urgent: true,
        status: 'acknowledged', assignedTeamId: 'team-charlie', groupedWith: ['A-0143', 'A-0144'], createdAt: minutesAgo(25) },
      { id: 'A-0131', ...near(-0.010, -0.007), headcount: 6, needs: ['evacuation'], urgent: false,
        status: 'responding', assignedTeamId: 'team-delta', createdAt: minutesAgo(40) },
      { id: 'A-0120', ...near(0.010, 0.013), headcount: 3, needs: ['food_water'], urgent: false,
        status: 'resolved', assignedTeamId: 'team-alpha', createdAt: minutesAgo(95) },
    ],
    teams: [
      { id: 'team-alpha', name: 'Alpha', members: 4, skills: ['Medical', 'Boat'], status: 'available', ...near(0.012, -0.010) },
      { id: 'team-bravo', name: 'Bravo', members: 5, skills: ['Medical', 'Rescue'], status: 'available', ...near(-0.004, 0.003) },
      { id: 'team-charlie', name: 'Charlie', members: 4, skills: ['Evacuation'], status: 'dispatched', alertId: 'A-0139', freeInMin: 12, ...near(0.006, 0.011) },
      { id: 'team-delta', name: 'Delta', members: 6, skills: ['Rescue', 'Heavy equipment'], status: 'on_scene', alertId: 'A-0131', freeInMin: 20, ...near(-0.011, -0.008) },
      { id: 'team-echo', name: 'Echo', members: 3, skills: ['Medical'], status: 'off_duty', ...near(0.003, -0.015) },
    ],
  }
  const ago = { 'team-alpha': 1, 'team-bravo': 2, 'team-charlie': 1, 'team-delta': 4, 'team-echo': 38 }
  data.teams = data.teams.map((t) => ({ ...t, updatedAt: minutesAgo(ago[t.id]) }))
  return data
}

let state = seed()
let nextNumber = 148
const alertSubs = new Set()
const teamSubs = new Set()

function emit() {
  alertSubs.forEach((cb) => cb(state.alerts))
  teamSubs.forEach((cb) => cb(state.teams))
}

/* ---------- fake sign-in (any email and password works) ---------- */
const DEMO_PROFILE = { id: 'demo', name: 'Maria Santos', role: 'dispatcher', status: 'active' }
const authSubs = new Set()
const currentProfile = () => (sessionStorage.getItem('demo-signed-in') ? DEMO_PROFILE : null)

export function subscribeAuth(cb) {
  authSubs.add(cb)
  cb(currentProfile())
  return () => authSubs.delete(cb)
}

export async function signIn(email, password) {
  await delay(500)
  if (!email || !password) throw { code: 'auth/invalid-credential' }
  sessionStorage.setItem('demo-signed-in', '1')
  authSubs.forEach((cb) => cb(DEMO_PROFILE))
}

export async function signOutUser() {
  sessionStorage.removeItem('demo-signed-in')
  authSubs.forEach((cb) => cb(null))
}

/* ---------- "realtime" listeners (each returns an unsubscribe function) ---------- */
// The first delivery waits 800 ms so the loading state is visible in the demo.
export function subscribeAlerts(onData) {
  const first = setTimeout(() => onData(state.alerts), 800)
  alertSubs.add(onData)
  return () => { clearTimeout(first); alertSubs.delete(onData) }
}

export function subscribeTeams(onData) {
  const first = setTimeout(() => onData(state.teams), 800)
  teamSubs.add(onData)
  return () => { clearTimeout(first); teamSubs.delete(onData) }
}

/* ---------- actions ---------- */
// teamIds can be one id or an array, so several responder teams can go to the same alert.
export async function dispatchTeam(alertId, teamIds, message = '') {
  await delay(600)
  const ids = [].concat(teamIds)
  const alert = state.alerts.find((a) => a.id === alertId)
  if (!alert || alert.status !== 'pending') throw new Error('ALREADY_DISPATCHED')
  if (!ids.length) throw new Error('TEAM_UNAVAILABLE')
  // check every team first so a failure never leaves the dispatch half done
  const bad = ids.find((id) => state.teams.find((t) => t.id === id)?.status !== 'available')
  if (bad) {
    const err = new Error('TEAM_UNAVAILABLE')
    err.teamId = bad
    throw err
  }
  state = {
    alerts: state.alerts.map((a) =>
      a.id === alertId
        ? { ...a, status: 'acknowledged', assignedTeamId: ids[0], assignedTeamIds: ids, dispatchedAt: Date.now(), dispatchMessage: message.trim() }
        : a),
    teams: state.teams.map((t) => (ids.includes(t.id) ? { ...t, status: 'dispatched', alertId, updatedAt: Date.now() } : t)),
  }
  emit()
}

// Reject a pending alert instead of dispatching a team (false alarm, duplicate, ...).
// A reason is required and is stored with the alert. Rejected is a final status.
export async function rejectAlert(alertId, reason) {
  await delay(500)
  const alert = state.alerts.find((a) => a.id === alertId)
  if (!alert || alert.status !== 'pending') throw new Error('ALREADY_HANDLED')
  if (!reason || !reason.trim()) throw new Error('REASON_REQUIRED')
  state = {
    ...state,
    alerts: state.alerts.map((a) =>
      a.id === alertId
        ? { ...a, status: 'rejected', rejectedReason: reason.trim(), rejectedAt: Date.now(), rejectedBy: DEMO_PROFILE.name }
        : a),
  }
  emit()
}

// Add a new field responder team to the roster. It appears at a random spot near the map center.
export async function addTeam({ name, members, skills = [], status = 'available' }) {
  await delay(500)
  const clean = (name || '').trim()
  if (!clean) throw new Error('NAME_REQUIRED')
  if (state.teams.some((t) => t.name.toLowerCase() === clean.toLowerCase())) throw new Error('DUPLICATE_NAME')
  const jitter = () => (Math.random() - 0.5) * 0.02
  const team = {
    id: `team-${clean.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`,
    name: clean,
    members: Math.max(1, Math.min(20, Number(members) || 1)),
    skills,
    status: status === 'off_duty' ? 'off_duty' : 'available',
    ...near(jitter(), jitter()),
    updatedAt: Date.now(),
  }
  state = { ...state, teams: [...state.teams, team] }
  emit()
  return team
}

export async function callInTeam(teamId) {
  await delay(400)
  const team = state.teams.find((t) => t.id === teamId)
  if (!team || team.status !== 'off_duty') throw new Error('TEAM_UNAVAILABLE')
  state = { ...state, teams: state.teams.map((t) => (t.id === teamId ? { ...t, status: 'available', updatedAt: Date.now() } : t)) }
  emit()
}

/* ---------- demo controls (used by the Demo panel) ---------- */
export function addDemoAlert(urgent) {
  const needs = ['medical', 'trapped', 'food_water', 'evacuation']
  const jitter = () => (Math.random() - 0.5) * 0.02
  const alert = {
    id: `A-${String(nextNumber++).padStart(4, '0')}`,
    ...near(jitter(), jitter()),
    accuracyM: 10,
    headcount: 1 + Math.floor(Math.random() * 6),
    needs: [needs[Math.floor(Math.random() * needs.length)]],
    urgent,
    status: 'pending',
    createdAt: Date.now(),
  }
  state = { ...state, alerts: [...state.alerts, alert] }
  emit()
}

export function makeAllTeamsBusy() {
  state = {
    ...state,
    teams: state.teams.map((t) =>
      t.status === 'available'
        ? { ...t, status: 'on_scene', alertId: 'A-0120', freeInMin: t.name === 'Alpha' ? 12 : 15, updatedAt: Date.now() }
        : t),
  }
  emit()
}

export function resetDemo() {
  state = seed()
  nextNumber = 148
  emit()
}

export async function messageTeam(teamId, text) {
  await delay(400)
  if (!state.teams.some((t) => t.id === teamId) || !text.trim()) throw new Error('INVALID')
  // Demo only: the message is not stored anywhere.
}
