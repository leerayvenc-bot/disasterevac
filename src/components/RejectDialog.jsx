import { useEffect, useRef, useState } from 'react'
import Button from './Button'
import { alertTitle, shortId } from '../utils/labels'
import './RejectDialog.css'

const REASONS = [
  'Duplicate of another alert',
  'False alarm or test',
  'Not enough information to locate',
  'Outside our service area',
  'Other',
]

// Asks the dispatcher why an alert is being rejected. A reason is required.
// onConfirm(reasonText) must resolve to true when it worked, so the dialog knows to close.
export default function RejectDialog({ alert, onClose, onConfirm }) {
  const ref = useRef(null)
  const [reason, setReason] = useState('')
  const [detail, setDetail] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => { ref.current?.showModal() }, [])

  const isOther = reason === 'Other'
  const valid = reason && (!isOther || detail.trim())

  async function submit(e) {
    e.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    const text = isOther ? detail.trim() : detail.trim() ? `${reason}: ${detail.trim()}` : reason
    const ok = await onConfirm(text)
    setBusy(false)
    if (ok) ref.current?.close()
  }

  return (
    <dialog ref={ref} className="rdlg card" aria-labelledby="rdlg-title" onClose={onClose}>
      <form onSubmit={submit}>
        <h2 id="rdlg-title">Reject {shortId(alert.id)}?</h2>
        <p className="rdlg__sub">{alertTitle(alert)}. The alert leaves the queue and no team is sent.</p>

        <fieldset className="rdlg__reasons">
          <legend>Reason <span aria-hidden="true">(required)</span></legend>
          {REASONS.map((r) => (
            <label key={r} className={`rdlg__opt${reason === r ? ' rdlg__opt--sel' : ''}`}>
              <input type="radio" name="reject-reason" value={r} checked={reason === r}
                onChange={() => setReason(r)} />
              {r}
            </label>
          ))}
        </fieldset>

        <label htmlFor="rdlg-detail" className="rdlg__label">
          {isOther ? 'Describe the reason' : 'Details'} {!isOther && <span className="rdlg__muted">(optional)</span>}
        </label>
        <textarea id="rdlg-detail" rows={2} maxLength={200} value={detail} required={isOther}
          placeholder={isOther ? 'Required' : 'e.g. Same location as A-0139'}
          onChange={(e) => setDetail(e.target.value)} />

        <div className="rdlg__actions">
          <Button variant="secondary" type="button" onClick={() => ref.current?.close()}>Keep alert</Button>
          <Button variant="critical" type="submit" loading={busy} disabled={!valid}>Reject alert</Button>
        </div>
      </form>
    </dialog>
  )
}
