import { useEffect, useRef, useState } from 'react'
import Button from './Button'
import './AddTeamDialog.css'

const SKILLS = ['Medical', 'Rescue', 'Boat', 'Evacuation', 'Heavy equipment']

// Form for adding a new field responder team.
// onAdd(team) must resolve to true when it worked, so the dialog knows to close.
export default function AddTeamDialog({ onClose, onAdd }) {
  const ref = useRef(null)
  const [name, setName] = useState('')
  const [members, setMembers] = useState(4)
  const [skills, setSkills] = useState([])
  const [status, setStatus] = useState('available')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { ref.current?.showModal() }, [])

  const toggle = (s) => setSkills((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]))

  async function submit(e) {
    e.preventDefault()
    if (!name.trim() || busy) return
    setBusy(true)
    setError('')
    const result = await onAdd({ name, members, skills, status })
    setBusy(false)
    if (result === true) ref.current?.close()
    else if (result) setError(result) // a message to show next to the form
  }

  return (
    <dialog ref={ref} className="atd card" aria-labelledby="atd-title" onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id="atd-title">Add field responder</h2>

        <label htmlFor="atd-name" className="atd__label">Team name</label>
        <input id="atd-name" className="atd__input" value={name} maxLength={20} required autoFocus
          placeholder="e.g. Foxtrot" onChange={(e) => { setName(e.target.value); setError('') }}
          aria-invalid={error ? 'true' : undefined} aria-describedby={error ? 'atd-error' : undefined} />
        {error && <div id="atd-error" className="atd__error" role="alert">{error}</div>}

        <label htmlFor="atd-members" className="atd__label">Members</label>
        <input id="atd-members" className="atd__input atd__input--short" type="number" min={1} max={20}
          value={members} onChange={(e) => setMembers(e.target.value)} />

        <fieldset className="atd__group">
          <legend>Skills <span className="atd__muted">(optional)</span></legend>
          <div className="atd__chips">
            {SKILLS.map((s) => (
              <label key={s} className={`atd__chip${skills.includes(s) ? ' atd__chip--sel' : ''}`}>
                <input type="checkbox" checked={skills.includes(s)} onChange={() => toggle(s)} />
                {s}
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="atd__group">
          <legend>Starting status</legend>
          <div className="atd__chips">
            {[['available', 'Available now'], ['off_duty', 'Off duty']].map(([v, label]) => (
              <label key={v} className={`atd__chip${status === v ? ' atd__chip--sel' : ''}`}>
                <input type="radio" name="atd-status" checked={status === v} onChange={() => setStatus(v)} />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="atd__actions">
          <Button variant="secondary" type="button" onClick={() => ref.current?.close()}>Cancel</Button>
          <Button type="submit" loading={busy} disabled={!name.trim()}>Add responder</Button>
        </div>
      </form>
    </dialog>
  )
}
