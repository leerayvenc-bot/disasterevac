import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowRight, Check, MapPin, Minus, Phone } from 'lucide-react'
import Badge from '../components/Badge'
import Button from '../components/Button'
import MapView from '../components/MapView'
import WaitTimer from '../components/WaitTimer'
import { useLive } from '../hooks/useLive'
import AddTeamDialog from '../components/AddTeamDialog'
import RejectDialog from '../components/RejectDialog'
import { addTeam, callInTeam, dispatchTeam, rejectAlert } from '../data/service'
import { etaMinutes, formatCoords, formatKm, haversineKm } from '../utils/geo'
import { alertTitle, byPriority, shortId } from '../utils/labels'
import './DispatchConsole.css'

const TEAM_STATUS = {
  dispatched: { label: 'Dispatched', icon: <ArrowRight size={14} strokeWidth={2.5} /> },
  en_route: { label: 'En route', icon: <ArrowRight size={14} strokeWidth={2.5} /> },
  on_scene: { label: 'On scene', icon: <MapPin size={14} strokeWidth={2.5} /> },
  off_duty: { label: 'Off duty', icon: <Minus size={14} strokeWidth={2.5} /> },
  available: { label: 'Available', icon: <Check size={14} strokeWidth={2.5} /> },
}

const MAP_CENTER = [
  Number(import.meta.env.VITE_MAP_CENTER_LAT) || 10.3157,
  Number(import.meta.env.VITE_MAP_CENTER_LNG) || 123.8854,
]

function WaitKey() {
  const chip = (tier, text) => (
    <span className={`wait wait--${tier}`}>{text}</span>
  )
  return (
    <div className="card wait-key">
      <strong style={{ color: 'var(--color-ink)' }}>Wait time</strong>
      <span>{chip('normal', '0–5')} normal</span>
      <span>{chip('amber', '5–10')} getting long</span>
      <span>{chip('late', '10+ Late')} overdue</span>
    </div>
  )
}

function LoadingView() {
  const row = (i) => (
    <div className="sk-row" key={i} aria-hidden="true">
      <div className="skeleton" style={{ width: 28, height: 28, borderRadius: '50%' }} />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="skeleton" style={{ width: '70%', height: 16 }} />
        <div className="skeleton" style={{ width: '45%', height: 12 }} />
      </div>
      <div className="skeleton" style={{ width: 64, height: 24, borderRadius: 99 }} />
    </div>
  )
  return (
    <div className="dc" aria-busy="true">
      <section className="dc__queue">
        <div className="dc__head"><h2>Needs dispatch</h2></div>
        {[0, 1, 2].map(row)}
      </section>
      <section className="dc__map" style={{ alignItems: 'center', justifyContent: 'center', background: 'var(--color-map-bg)' }}>
        <div className="card" role="status" style={{ padding: '16px 20px', display: 'flex', gap: 12, alignItems: 'center', fontWeight: 600 }}>
          <div className="spinner" />Loading map and live alerts…
        </div>
      </section>
      <aside className="card dc__panel" aria-hidden="true" style={{ minHeight: 500 }}>
        <div className="skeleton" style={{ width: '50%', height: 22 }} />
        <div className="skeleton" style={{ width: '85%', height: 16 }} />
        {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 64, borderRadius: 12 }} />)}
      </aside>
    </div>
  )
}

export default function DispatchConsole() {
  const { alerts, teams, status, error } = useLive()
  const [params] = useSearchParams()
  const queue = useMemo(() => alerts.filter((a) => a.status === 'pending').sort(byPriority), [alerts])

  const [selectedId, setSelectedId] = useState(null)
  // teamIds is null until the dispatcher touches the list; then the nearest team is preselected
  const [choice, setChoice] = useState({ alertId: null, teamIds: null })
  const [message, setMessage] = useState('')
  const [sending, setSending] = useState(false)
  const [snack, setSnack] = useState(null)
  const [banner, setBanner] = useState(null)
  const [rejecting, setRejecting] = useState(false)
  const [adding, setAdding] = useState(false)
  const ready = useRef(false)
  const seen = useRef(new Set())
  const snackTimer = useRef(null)

  // first load: select the top alert. After that: show a banner for each new urgent alert.
  useEffect(() => {
    if (status !== 'ready') return
    if (!ready.current) {
      ready.current = true
      queue.forEach((a) => seen.current.add(a.id))
      const pick = queue.find((a) => a.id === params.get('alert')) || queue[0]
      if (pick) {
        setSelectedId(pick.id)
        if (params.get('team')) setChoice({ alertId: pick.id, teamIds: [params.get('team')] })
      }
      return
    }
    queue.forEach((a) => {
      if (!seen.current.has(a.id)) {
        seen.current.add(a.id)
        if (a.urgent) setBanner(a)
      }
    })
  }, [status, queue, params])

  const selected = queue.find((a) => a.id === selectedId) || null

  const candidates = useMemo(() => {
    if (!selected) return []
    return teams
      .filter((t) => t.status === 'available')
      .map((t) => {
        const km = haversineKm(t.lat, t.lng, selected.lat, selected.lng)
        return { ...t, km, eta: etaMinutes(km) }
      })
      .sort((a, b) => a.km - b.km)
  }, [teams, selected])

  const touched = choice.alertId === selected?.id && choice.teamIds
  const pickedIds = touched
    ? candidates.filter((c) => choice.teamIds.includes(c.id)).map((c) => c.id)
    : candidates.length ? [candidates[0].id] : []
  // candidates are sorted nearest first, so chosenTeams[0] is the closest picked team
  const chosenTeams = candidates.filter((c) => pickedIds.includes(c.id))
  const chosen = chosenTeams[0] || null
  const chosenNames = chosenTeams.map((t) => t.name).join(' + ')

  function toggleTeam(id) {
    const next = pickedIds.includes(id) ? pickedIds.filter((x) => x !== id) : [...pickedIds, id]
    setChoice({ alertId: selected.id, teamIds: next })
  }
  const busyTeams = teams.filter((t) => t.status !== 'available')
  const offDuty = teams.find((t) => t.status === 'off_duty')
  const bannerAlert = banner && queue.find((a) => a.id === banner.id)

  function notify(text, tone = 'success') {
    clearTimeout(snackTimer.current)
    setSnack({ text, tone })
    snackTimer.current = setTimeout(() => setSnack(null), 5000)
  }

  async function onDispatch() {
    if (!selected || !chosenTeams.length) return
    setSending(true)
    try {
      await dispatchTeam(selected.id, chosenTeams.map((t) => t.id), message)
      const next = queue.find((a) => a.id !== selected.id)
      setSelectedId(next ? next.id : null)
      setMessage('')
      notify(`${chosenTeams.length > 1 ? 'Teams' : 'Team'} ${chosenNames} dispatched to ${shortId(selected.id)}.`)
    } catch (err) {
      if (err.message === 'ALREADY_DISPATCHED') notify('Already dispatched by another dispatcher.', 'error')
      else if (err.message === 'TEAM_UNAVAILABLE') notify('A selected team is no longer available. Review the list and try again.', 'error')
      else notify('Could not dispatch. Check your connection and try again.', 'error')
    } finally {
      setSending(false)
    }
  }

  // returns true when the alert was rejected, so the dialog can close itself
  async function onReject(reason) {
    if (!selected) return false
    try {
      await rejectAlert(selected.id, reason)
      const next = queue.find((a) => a.id !== selected.id)
      setSelectedId(next ? next.id : null)
      setMessage('')
      notify(`${shortId(selected.id)} rejected. Reason recorded.`)
      return true
    } catch (err) {
      if (err.message === 'ALREADY_HANDLED') notify('Another dispatcher already handled this alert.', 'error')
      else notify('Could not reject. Try again.', 'error')
      return false
    }
  }

  // returns true on success, or an error message for the dialog to show
  async function onAddTeam(form) {
    try {
      const team = await addTeam(form)
      notify(`Team ${team.name} added. ${team.status === 'available' ? 'They are available to dispatch.' : 'They are off duty.'}`)
      return true
    } catch (err) {
      if (err.message === 'DUPLICATE_NAME') return 'A team with that name already exists.'
      notify('Could not add the team. Try again.', 'error')
      return false
    }
  }

  async function onCallIn() {
    if (!offDuty) return
    setSending(true)
    try {
      await callInTeam(offDuty.id)
      notify(`Team ${offDuty.name} called in. They are now available.`)
    } catch {
      notify('Could not call in that team. Try again.', 'error')
    } finally {
      setSending(false)
    }
  }

  if (status === 'loading') return <LoadingView />

  if (status === 'error') {
    return (
      <div className="dc">
        <div className="card empty dc__full" role="alert">
          <AlertTriangle size={32} aria-hidden="true" />
          <div className="empty__title">Couldn’t load live data</div>
          <div className="empty__body">
            {error?.code === 'permission-denied'
              ? 'Your account isn’t allowed to read alerts. Check the Firestore rules and your user role.'
              : 'Check your connection and reload the page.'}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <div className="dc">
        {/* ---------- queue ---------- */}
        <section className="dc__queue" aria-label="Needs dispatch">
          <div className="dc__head">
            <h2>Needs dispatch</h2>
            <span className="dc__muted">{queue.length} unassigned</span>
          </div>
          <p className="dc__muted">Sorted by urgency, then longest wait.</p>

          {queue.length === 0 ? (
            <div className="card empty">
              <div className="empty__icon"><Check size={28} aria-hidden="true" /></div>
              <div className="empty__title">All caught up</div>
              <div className="empty__body">No alerts need dispatch right now. New alerts appear here instantly.</div>
            </div>
          ) : (
            queue.map((a) => {
              const isSel = a.id === selected?.id
              return (
                <button key={a.id} className={`al${isSel ? ' al--sel' : ''}`} aria-current={isSel ? 'true' : undefined}
                  onClick={() => setSelectedId(a.id)}>
                  <span className={`al__icon al__icon--${a.urgent ? 'urgent' : 'normal'}`} aria-hidden="true">
                    {a.urgent ? '!' : '–'}
                  </span>
                  <span className="al__body">
                    <span className="al__title" title={alertTitle(a)}>{alertTitle(a)}</span>
                    <span className="al__meta">
                      {shortId(a.id)} · <WaitTimer since={a.createdAt} />
                      {a.groupedWith?.length ? ` · ${a.groupedWith.length} grouped` : ''}
                    </span>
                  </span>
                  <Badge variant={a.urgent ? 'urgent' : 'normal'}>{a.urgent ? 'Urgent' : 'Normal'}</Badge>
                </button>
              )
            })
          )}
          <WaitKey />
        </section>

        {/* ---------- map ---------- */}
        <section className="dc__map" aria-label="Map">
          {bannerAlert && (
            <div className="card dc-alert" role="alert">
              <div>
                <strong>New urgent alert</strong>
                <div>{shortId(bannerAlert.id)} · {alertTitle(bannerAlert)} · just now</div>
              </div>
              <Button variant="secondary" onClick={() => { setSelectedId(bannerAlert.id); setBanner(null) }}>Review</Button>
            </div>
          )}
          <MapView alerts={queue} teams={teams} selectedId={selected?.id} routeTeam={chosen}
            onSelectAlert={setSelectedId} center={MAP_CENTER} />
        </section>

        {/* ---------- assign panel ---------- */}
        {!selected ? (
          <aside className="card dc__panel" aria-label="Assign team">
            <div className="empty empty--panel">
              <div className="empty__icon"><MapPin size={44} aria-hidden="true" /></div>
              <div className="empty__title">{queue.length ? 'Select an alert' : 'Nothing to assign'}</div>
              <div className="empty__body">
                {queue.length
                  ? 'Choose an alert from the queue to see nearby teams.'
                  : 'When an alert arrives, the nearest available teams will appear here with ETA and distance.'}
              </div>
            </div>
          </aside>
        ) : (
          <aside className="card dc__panel" aria-label="Assign team">
            <div className="panel__top">
              <h2>Assign team</h2>
              <Badge variant={selected.urgent ? 'urgent' : 'normal'}>{selected.urgent ? 'Urgent' : 'Normal'}</Badge>
            </div>
            <div className="panel__summary">
              <strong>{shortId(selected.id)}</strong> · {alertTitle(selected)}
              {selected.note && <div className="panel__note">Note: {selected.note}</div>}
              <div className="panel__coords mono">
                {formatCoords(selected.lat, selected.lng)}{selected.accuracyM ? ` · ±${Math.round(selected.accuracyM)} m` : ''}
              </div>
            </div>
            <div className="panel__row">
              <span>{selected.phone ? `Phone: ${selected.phone}` : 'No phone number'}</span>
              {selected.phone ? (
                <a className="btn btn--secondary" href={`tel:${selected.phone}`}><Phone size={16} aria-hidden="true" />Call citizen</a>
              ) : (
                <Button variant="secondary" disabled>Call citizen</Button>
              )}
            </div>

            {candidates.length > 0 ? (
              <>
                <fieldset className="teams">
                  <legend>Nearest available teams <span className="dc__muted">(select one or more)</span></legend>
                  {candidates.map((t) => (
                    <label key={t.id} className={`team${pickedIds.includes(t.id) ? ' team--sel' : ''}`}>
                      <input type="checkbox" name="team" checked={pickedIds.includes(t.id)}
                        onChange={() => toggleTeam(t.id)} />
                      <span className="team__body">
                        <span className="team__name">Team {t.name}</span>
                        <span className="team__sub">{(t.skills || []).join(', ')} · {t.members} members</span>
                      </span>
                      <span className="team__eta"><strong>{t.eta} min</strong>{formatKm(t.km)}</span>
                    </label>
                  ))}
                </fieldset>
                <div>
                  <label htmlFor="msg" className="panel__label">Message to team <span className="dc__muted">(optional)</span></label>
                  <textarea id="msg" className="panel__textarea" rows={2} maxLength={200} placeholder="e.g. Bring stretcher"
                    value={message} onChange={(e) => setMessage(e.target.value)} style={{ marginTop: 6 }} />
                </div>
                <div className="panel__links">
                  <Link className="dc__link" to={`/app/teams?alert=${selected.id}`}>View all teams</Link>
                  <button type="button" className="dc__link dc__linkbtn" onClick={() => setAdding(true)}>Add field responder</button>
                </div>
                <Button size="lg" loading={sending} disabled={!chosenTeams.length} onClick={onDispatch}>
                  {chosenTeams.length ? `Dispatch ${chosenTeams.length > 1 ? 'Teams' : 'Team'} ${chosenNames}` : 'Select a team'}
                </Button>
                <div className="panel__pair">
                  <Button variant="secondary" onClick={() => setSelectedId(null)}>Cancel</Button>
                  <Button variant="danger" onClick={() => setRejecting(true)}>Reject</Button>
                </div>
                <p className="dc__muted">
                  {chosenTeams.length > 1 ? `Teams ${chosenNames} are` : `Team ${chosenNames || '…'} is`} notified at once. The alert becomes Acknowledged, then Responding when they depart.
                </p>
              </>
            ) : (
              <>
                <div className="warn" role="alert">
                  <AlertTriangle size={24} aria-hidden="true" style={{ flex: 'none' }} />
                  <span><strong>No team is available.</strong> Every field team is busy or off duty.</span>
                </div>
                <div className="panel__label">Teams right now</div>
                {busyTeams.map((t) => (
                  <div key={t.id} className="team team--static">
                    <span className="team__body">
                      <span className="team__name">Team {t.name}</span>
                      <span className="team__sub">{(t.skills || []).join(', ')}{t.alertId ? ` · ${shortId(t.alertId)}` : ''}</span>
                    </span>
                    <span style={{ textAlign: 'right' }}>
                      <Badge variant="team" icon={TEAM_STATUS[t.status]?.icon}>{TEAM_STATUS[t.status]?.label || t.status}</Badge>
                      <span className="dc__muted" style={{ display: 'block', marginTop: 4 }}>
                        {t.status === 'off_duty' ? 'Can be called in' : t.freeInMin ? `Free in ~${t.freeInMin} min` : ''}
                      </span>
                    </span>
                  </div>
                ))}
                {offDuty && <Button size="lg" loading={sending} onClick={onCallIn}>Call in Team {offDuty.name}</Button>}
                <Button variant="secondary" onClick={() => setAdding(true)}>Add field responder</Button>
                <div className="panel__pair">
                  <Button variant="secondary" onClick={() => setSelectedId(null)}>Keep in queue</Button>
                  <Button variant="danger" onClick={() => setRejecting(true)}>Reject</Button>
                </div>
                <p className="dc__muted">
                  If you keep it in the queue, the alert stays Pending and its wait timer keeps running. You’ll be notified when a team is free.
                </p>
              </>
            )}
          </aside>
        )}
      </div>

      {rejecting && selected && (
        <RejectDialog alert={selected} onConfirm={onReject} onClose={() => setRejecting(false)} />
      )}

      {adding && <AddTeamDialog onClose={() => setAdding(false)} onAdd={onAddTeam} />}

      {snack && (
        <div className={`dc-snack dc-snack--${snack.tone}`} role={snack.tone === 'error' ? 'alert' : 'status'}>
          {snack.text}
        </div>
      )}
    </>
  )
}
