import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, MapPin, Minus } from 'lucide-react'
import Badge from '../components/Badge'
import Button from '../components/Button'
import Snack, { useSnack } from '../components/Snack'
import AddTeamDialog from '../components/AddTeamDialog'
import { addTeam, callInTeam, messageTeam } from '../data/service'
import { useLive } from '../hooks/useLive'
import { useNow } from '../hooks/useNow'
import { NEED_LABELS, shortId } from '../utils/labels'
import { formatAgo } from '../utils/time'
import './TeamsRoster.css'

const icon = (Icon) => <Icon size={14} strokeWidth={2.5} aria-hidden="true" />
const STATUS = {
  available: { label: 'Available', icon: icon(Check) },
  dispatched: { label: 'Dispatched', icon: icon(ArrowRight) },
  en_route: { label: 'En route', icon: icon(ArrowRight) },
  on_scene: { label: 'On scene', icon: icon(MapPin) },
  off_duty: { label: 'Off duty', icon: icon(Minus) },
}

function MessageDialog({ team, onClose, onSend }) {
  const ref = useRef(null)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { ref.current?.showModal() }, [])

  async function submit(e) {
    e.preventDefault()
    setBusy(true)
    const ok = await onSend(text)
    setBusy(false)
    if (ok) ref.current.close()
  }

  return (
    <dialog ref={ref} className="dlg card" aria-labelledby="dlg-title" onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id="dlg-title">Message Team {team.name}</h2>
        <label htmlFor="dlg-text">Message</label>
        <textarea id="dlg-text" value={text} maxLength={200} onChange={(e) => setText(e.target.value)}
          placeholder="e.g. Report your status" />
        <div className="dlg__actions">
          <Button variant="secondary" type="button" onClick={() => ref.current.close()}>Cancel</Button>
          <Button type="submit" loading={busy} disabled={!text.trim()}>Send</Button>
        </div>
      </form>
    </dialog>
  )
}

export default function TeamsRoster() {
  const { teams, alerts, status } = useLive()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const now = useNow()
  const [snack, notify] = useSnack()
  const [messaging, setMessaging] = useState(null)
  const [busyId, setBusyId] = useState(null)
  const [adding, setAdding] = useState(false)

  const target = alerts.find((a) => a.id === params.get('alert') && a.status === 'pending') || null

  const counts = useMemo(() => {
    const c = { available: 0, enRoute: 0, onScene: 0, offDuty: 0 }
    teams.forEach((t) => {
      if (t.status === 'available') c.available += 1
      else if (t.status === 'on_scene') c.onScene += 1
      else if (t.status === 'off_duty') c.offDuty += 1
      else c.enRoute += 1 // dispatched and en route both mean "heading to an alert"
    })
    return c
  }, [teams])

  function assignmentText(t) {
    const a = alerts.find((x) => x.id === t.alertId)
    if (!t.alertId) return '—'
    return a ? `${shortId(a.id)} · ${NEED_LABELS[a.needs?.[0]] || 'Alert'}` : shortId(t.alertId)
  }

  function goDispatch(t) {
    const q = new URLSearchParams()
    if (target) q.set('alert', target.id)
    q.set('team', t.id)
    navigate(`/app/dispatch?${q.toString()}`)
  }

  async function onCallIn(t) {
    setBusyId(t.id)
    try {
      await callInTeam(t.id)
      notify(`Team ${t.name} called in. They are now available.`)
    } catch {
      notify('Could not call in that team. Try again.', 'error')
    } finally {
      setBusyId(null)
    }
  }

  // returns true on success, or an error message for the dialog to show
  async function onAdd(form) {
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

  async function onSend(text) {
    try {
      await messageTeam(messaging.id, text)
      notify(`Message sent to Team ${messaging.name}.`)
      return true
    } catch {
      notify('Could not send the message. Try again.', 'error')
      return false
    }
  }

  const badge = (label, n, ic) => (
    <Badge variant="team" icon={ic}>{n} {label}</Badge>
  )

  return (
    <div className="tr" aria-busy={status === 'loading' || undefined}>
      <div className="tr__head">
        <div className="tr__title">
          <h1>Field teams</h1>
          <Button onClick={() => setAdding(true)}>Add field responder</Button>
        </div>
        <div className="tr__counts" aria-label="Team counts">
          {badge('Available', counts.available, STATUS.available.icon)}
          {badge('En route', counts.enRoute, STATUS.en_route.icon)}
          {badge('On scene', counts.onScene, STATUS.on_scene.icon)}
          {badge('Off duty', counts.offDuty, STATUS.off_duty.icon)}
        </div>
      </div>

      {target && (
        <div className="tr__notice">
          <strong>Assigning to {shortId(target.id)}</strong>
          {' · '}{(target.needs || []).map((n) => NEED_LABELS[n]).join(', ')} · {target.headcount} people · {target.urgent ? 'Urgent' : 'Normal'}. Pick an available team.
        </div>
      )}

      <div className="card tr__tablewrap">
        <table role="table">
          <thead role="rowgroup">
            <tr role="row">
              <th scope="col" role="columnheader">Team</th><th scope="col" role="columnheader">Status</th><th scope="col" role="columnheader">Members</th>
              <th scope="col" role="columnheader">Skills</th><th scope="col" role="columnheader">Assignment</th><th scope="col" role="columnheader">Last update</th>
              <th scope="col" role="columnheader"><span className="visually-hidden">Action</span></th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {status === 'loading'
              ? [0, 1, 2, 3, 4].map((i) => (
                  <tr key={i} role="row" aria-hidden="true">
                    <td role="cell" colSpan={7}><div className="skeleton" style={{ height: 24 }} /></td>
                  </tr>
                ))
              : teams.map((t) => {
                  const st = STATUS[t.status] || STATUS.available
                  return (
                    <tr key={t.id} role="row">
                      <td role="cell" data-label="Team"><strong>{t.name}</strong></td>
                      <td role="cell" data-label="Status"><Badge variant="team" icon={st.icon}>{st.label}</Badge></td>
                      <td role="cell" data-label="Members">{t.members}</td>
                      <td role="cell" data-label="Skills">{(t.skills || []).join(', ')}</td>
                      <td role="cell" data-label="Assignment">{assignmentText(t)}</td>
                      <td role="cell" data-label="Last update" className="tr__muted">{formatAgo(t.updatedAt, now)}</td>
                      <td role="cell" className="tr__action">
                        {t.status === 'available' && (
                          <Button onClick={() => goDispatch(t)}>{target ? `Assign to ${shortId(target.id)}` : 'Dispatch'}</Button>
                        )}
                        {['dispatched', 'en_route', 'on_scene'].includes(t.status) && (
                          <Button variant="secondary" onClick={() => setMessaging(t)}>Message</Button>
                        )}
                        {t.status === 'off_duty' && (
                          <Button variant="secondary" loading={busyId === t.id} onClick={() => onCallIn(t)}>Call in</Button>
                        )}
                      </td>
                    </tr>
                  )
                })}
          </tbody>
        </table>
      </div>

      {messaging && <MessageDialog key={messaging.id} team={messaging} onClose={() => setMessaging(null)} onSend={onSend} />}
      {adding && <AddTeamDialog onClose={() => setAdding(false)} onAdd={onAdd} />}
      <Snack snack={snack} />
    </div>
  )
}
