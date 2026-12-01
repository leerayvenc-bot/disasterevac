import { NavLink } from 'react-router-dom'
import { MapPin } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useLive } from '../hooks/useLive'
import './AppHeader.css'

const STATUS_TEXT = { ready: 'Live', loading: 'Connecting…', offline: 'Offline', error: 'Connection problem' }
const STATUS_CLASS = { ready: 'live', loading: 'connecting', offline: 'offline', error: 'offline' }

export default function AppHeader() {
  const { profile, signOut } = useAuth()
  const { status } = useLive()
  const link = ({ isActive }) => `hdr__link${isActive ? ' active' : ''}`

  return (
    <header className="hdr">
      <div className="hdr__brand">
        <MapPin size={28} aria-hidden="true" />
        DisasterEvac
        <span className="hdr__sub">Dispatch Center</span>
      </div>
      <nav className="hdr__nav" aria-label="Main">
        <NavLink to="/app/alerts" className={link}>Alerts</NavLink>
        <NavLink to="/app/dispatch" className={link}>Dispatch</NavLink>
        <NavLink to="/app/teams" className={link}>Teams</NavLink>
      </nav>
      <div className="hdr__right">
        <span className={`hdr__status hdr__status--${STATUS_CLASS[status]}`} role="status">
          <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <circle cx="5" cy="5" r="5" fill="currentColor" />
          </svg>
          {STATUS_TEXT[status]}
        </span>
        <span className="hdr__user">{profile?.name || 'Signed in'}</span>
        <button className="hdr__signout" onClick={signOut}>Sign out</button>
      </div>
    </header>
  )
}
