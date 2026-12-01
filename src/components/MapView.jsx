import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import { alertTitle, shortId } from '../utils/labels'
import './MapView.css'

const alertIcon = (alert, selected) =>
  L.divIcon({
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `<div class="mk mk--alert ${alert.urgent ? '' : 'mk--alert-normal'} ${selected ? 'mk--selected' : ''}">!</div>`,
  })

const teamIcon = (team) =>
  L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<div class="mk mk--team ${team.status === 'available' ? '' : 'mk--muted'}">${team.name.slice(0, 1)}</div>`,
  })

function Recenter({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 15), { duration: 0.6 })
  }, [target, map])
  return null
}

export default function MapView({ alerts, teams, selectedId, routeTeam, onSelectAlert, center }) {
  const selected = alerts.find((a) => a.id === selectedId) || null
  const focus = useMemo(() => (selected ? { lat: selected.lat, lng: selected.lng } : null), [selected])

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <MapContainer center={center} zoom={14} className="map" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter target={focus} />
        {routeTeam && selected && (
          <Polyline
            positions={[[routeTeam.lat, routeTeam.lng], [selected.lat, selected.lng]]}
            pathOptions={{ color: '#1D4ED8', weight: 5, dashArray: '12 8', lineCap: 'round' }}
          />
        )}
        {teams.filter((t) => t.status !== 'off_duty').map((t) => (
          <Marker key={t.id} position={[t.lat, t.lng]} icon={teamIcon(t)} title={`Team ${t.name}`} />
        ))}
        {alerts.map((a) => (
          <Marker
            key={a.id}
            position={[a.lat, a.lng]}
            icon={alertIcon(a, a.id === selectedId)}
            title={`${shortId(a.id)} ${alertTitle(a)}`}
            eventHandlers={{ click: () => onSelectAlert(a.id) }}
          />
        ))}
      </MapContainer>
      <div className="card map-legend" aria-hidden="true">
        <span>
          <svg width="18" height="18" viewBox="0 0 24 24"><path d="M12 1l9 5v12l-9 5-9-5V6z" fill="#0F172A" /></svg>
          Field team
        </span>
        <span>
          <svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#B91C1C" /></svg>
          Urgent alert
        </span>
        <span>
          <svg width="16" height="16" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#475569" /></svg>
          Normal alert
        </span>
        {routeTeam && (
          <span>
            <svg width="22" height="6" viewBox="0 0 22 6"><path d="M1 3h20" stroke="#1D4ED8" strokeWidth="3" strokeDasharray="5 3" /></svg>
            Suggested route
          </span>
        )}
      </div>
    </div>
  )
}
