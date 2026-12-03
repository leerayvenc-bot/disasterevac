import { useEffect, useMemo } from 'react'
import { MapContainer, Marker, Polyline, TileLayer, useMap } from 'react-leaflet'
import L from 'leaflet'
import StatusIcon from './StatusIcon'
import { alertTitle, shortId } from '../utils/labels'
import './MapView.css'

const alertIcon = (alert, selected) =>
  L.divIcon({
    className: '',
    iconSize: [32, 32],
    iconAnchor: [16, 16],
    html: `<div class="mk mk--alert ${alert.urgent ? '' : 'mk--alert-normal'} ${selected ? 'mk--selected' : ''}">!</div>`,
  })

const STATUS_SVG = {
  pending: '<circle cx="12" cy="12" r="10" fill="#B91C1C" stroke="#fff" stroke-width="2.4"/><path d="M12 7v6M12 16v1" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>',
  acknowledged: '<rect x="3" y="3" width="18" height="18" rx="3" fill="#B45309" stroke="#fff" stroke-width="2.4"/>',
  responding: '<path d="M12 2l10 10-10 10L2 12z" fill="#1D4ED8" stroke="#fff" stroke-width="2.4" stroke-linejoin="round"/>',
  resolved: '<circle cx="12" cy="12" r="10" fill="#0F766E" stroke="#fff" stroke-width="2.4"/><path d="M7 12l4 4 6-8" stroke="#fff" stroke-width="2.5" fill="none" stroke-linecap="round"/>',
}

const statusIcon = (alert, selected) =>
  L.divIcon({
    className: '',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `<div class="mk mk--status ${selected ? 'mk--selected' : ''}"><svg width="34" height="34" viewBox="0 0 24 24">${STATUS_SVG[alert.status]}</svg></div>`,
  })

const teamIcon = (team) =>
  L.divIcon({
    className: '',
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    html: `<div class="mk mk--team ${team.status === 'available' ? '' : 'mk--muted'}">${team.name.slice(0, 1)}</div>`,
  })

function Recenter({ target, offsetX = 0 }) {
  const map = useMap()
  useEffect(() => {
    if (!target || !Number.isFinite(target.lat) || !Number.isFinite(target.lng)) return
    const size = map.getSize()
    if (!size.x || !size.y) return // map not laid out yet: skip instead of crashing
    const zoom = Math.max(map.getZoom() || 0, 15)
    // offsetX shifts the view so the marker is not hidden behind a docked card on the right
    const point = map.project([target.lat, target.lng], zoom)
    point.x += Number(offsetX) || 0
    map.setView(map.unproject(point, zoom), zoom, { animate: true })
  }, [target, map, offsetX])
  return null
}

export default function MapView({
  alerts, teams = [], selectedId, routeTeam = null, onSelectAlert, center,
  markerMode = 'priority', showTeams = true, offsetX = 0,
}) {
  const selected = alerts.find((a) => a.id === selectedId) || null
  const focus = useMemo(() => (selected ? { lat: selected.lat, lng: selected.lng } : null), [selected])

  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <MapContainer center={center} zoom={14} className="map" scrollWheelZoom>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <Recenter target={focus} offsetX={offsetX} />
        {routeTeam && selected && (
          <Polyline
            positions={[[routeTeam.lat, routeTeam.lng], [selected.lat, selected.lng]]}
            pathOptions={{ color: '#1D4ED8', weight: 5, dashArray: '12 8', lineCap: 'round' }}
          />
        )}
        {showTeams && teams.filter((t) => t.status !== 'off_duty').map((t) => (
          <Marker key={t.id} position={[t.lat, t.lng]} icon={teamIcon(t)} title={`Team ${t.name}`} />
        ))}
        {alerts.map((a) => (
          <Marker
            key={a.id}
            position={[a.lat, a.lng]}
            icon={markerMode === 'status' ? statusIcon(a, a.id === selectedId) : alertIcon(a, a.id === selectedId)}
            title={`${shortId(a.id)} ${alertTitle(a)}`}
            eventHandlers={{ click: () => onSelectAlert(a.id) }}
          />
        ))}
      </MapContainer>
      <div className="card map-legend" aria-hidden="true">
        {markerMode === 'status' ? (
          <>
            <span><StatusIcon status="pending" size={16} />Pending</span>
            <span><StatusIcon status="acknowledged" size={16} />Acknowledged</span>
            <span><StatusIcon status="responding" size={16} />Responding</span>
            <span><StatusIcon status="resolved" size={16} />Resolved</span>
          </>
        ) : (
          <>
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
          </>
        )}
      </div>
    </div>
  )
}
