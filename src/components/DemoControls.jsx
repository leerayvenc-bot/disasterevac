import Button from './Button'
import { addDemoAlert, makeAllTeamsBusy, resetDemo } from '../data/service'
import './DemoControls.css'

// Presenter tools for the demo only. Delete this component (and its line in App.jsx) for a clean demo.
export default function DemoControls() {
  return (
    <>
      <div className="demo-spacer" />
      <div className="demo" role="group" aria-label="Demo controls">
        <span className="demo__title">Demo controls</span>
        <Button onClick={() => addDemoAlert(true)}>Add urgent alert</Button>
        <Button variant="secondary" onClick={() => addDemoAlert(false)}>Add normal alert</Button>
        <Button variant="secondary" onClick={makeAllTeamsBusy}>Make all teams busy</Button>
        <Button variant="secondary" onClick={resetDemo}>Reset demo</Button>
      </div>
    </>
  )
}
