import { useState } from 'react'
import Button from './Button'
import { addDemoAlert, makeAllTeamsBusy, resetDemo } from '../data/service'
import './DemoControls.css'

// Presenter tools for the demo only. Remove this component before real use.
export default function DemoControls() {
  const [open, setOpen] = useState(true)

  if (!open) {
    return (
      <div className="card demo">
        <Button variant="secondary" className="demo__toggle" onClick={() => setOpen(true)}>Demo controls</Button>
      </div>
    )
  }

  return (
    <div className="card demo" role="group" aria-label="Demo controls">
      <div className="demo__title">Demo controls</div>
      <Button onClick={() => addDemoAlert(true)}>Add urgent alert</Button>
      <Button variant="secondary" onClick={() => addDemoAlert(false)}>Add normal alert</Button>
      <Button variant="secondary" onClick={makeAllTeamsBusy}>Make all teams busy</Button>
      <Button variant="secondary" onClick={resetDemo}>Reset demo</Button>
      <Button variant="link" onClick={() => setOpen(false)}>Hide</Button>
    </div>
  )
}
