import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Check } from 'lucide-react'
import Badge from '../components/Badge'
import Button from '../components/Button'
import MapView from '../components/MapView'
import StatusIcon, { STATUS_LABEL } from '../components/StatusIcon'
import StatusTrack from '../components/StatusTrack'
import { useLive } from '../hooks/useLive'
import { useMediaQuery } from '../hooks/useMediaQuery'
import { useNow } from '../hooks/useNow'
import { formatCoords } from '../utils/geo'
import { alertTitle, shortId } from '../utils/labels'
import { formatAgo } from '../utils/time'
import './AlertsDashboard.css'

const MAP_CENTER = [
  Number(import.meta.env.VITE_MAP_CENTER_LAT) || 10.3157,
  Number(import.meta.env.VITE_MAP_CENTER_LNG) || 123.8854,
]
const KPI_ORDER = ['pending', 'acknowledged', 'responding', 'resolved']
const FILTERS = [['all', 'All'], ['pending', 'Pending'], ['responding', 'Responding']]

function LoadingView() {
  return (
    <div className="alerts" aria-busy="true">
      <div className="alerts__kpis">
        {KPI_ORDER.map((k) => (
          <div key={k} className="card kpi" aria-hidden="true">
            <div className="skeleton" style={{ width: 24, height: 24, borderRadius: '50%' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div className="skeleton" style={{ width: 40, height: 24 }} />
              <div className="skeleton" style={{ width: 90, height: 12 }} />
            </div>
          </div>
        ))}
      </div>
      <div className="alerts__main">
        <section className="alerts__list">
          <div className="alerts__head"><h2>Active alerts</h2></div>
          {[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ height: 68, borderRadius: 14 }} aria-hidden="true" />)}
        </section>
        <section className="alerts__map" style={{ alignItems: 'center', justifyContent: 'center', background: 'var(--color-map-bg)' }}>
          <div className="card" role="status" style={{ padding: '16px 20px', display: 'flex', gap: 12, alignItems: 'center', fontWeight: 600 }}>
            <div className="spinner" />Loading map and live alerts…
          </div>
        </section>
      </div>
    </div>
  )
}

export default function AlertsDashboard() {
  const { alerts, status } = useLive()
  const navigate = useNavigate()
  const now = useNow()
  const phone = useMediaQuery('(max-width: 767px)')
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)

  const counts = useMemo(() => {
    const c = { pending: 0, acknowledged: 0, responding: 0, resolved: 0 }
    alerts.forEach((a) => { if (a.status in c) c[a.status] += 1 })
    return c
  }, [alerts])

  // rejected alerts are closed out by the dispatcher, so they stay off the dashboard
  const shown = useMemo(() => alerts.filter((a) => a.status !== 'rejected'), [alerts])
  const active = useMemo(
    () => shown.filter((a) => a.status !== 'resolved').sort((a, b) => b.createdAt - a.createdAt),
    [shown],
  )
  const visible = active.filter((a) => filter === 'all' || a.status === filter)
  const selected = visible.find((a) => a.id === selectedId) || visible[0] || null

  if (status === 'loading') return <LoadingView />

  return (
    <div className="alerts">
      <div className="alerts__kpis">
        {KPI_ORDER.map((k) => (
          <div key={k} className="card kpi">
            <StatusIcon status={k} />
            <div>
              <div className="kpi__count">{counts[k]}</div>
              <div className="kpi__label">{STATUS_LABEL[k]}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="alerts__main">
        <section className="alerts__list" aria-label="Active alerts">
          <div className="alerts__head">
            <h2>Active alerts</h2>
            <span className="alerts__muted">Newest first</span>
          </div>
          <div className="chips" role="group" aria-label="Filter alerts">
            {FILTERS.map(([key, label]) => (
              <button key={key} className="chip" aria-pressed={filter === key} onClick={() => setFilter(key)}>{label}</button>
            ))}
          </div>

          {visible.length === 0 ? (
            <div className="card alerts__empty">
              <div className="alerts__empty-icon"><Check size={28} aria-hidden="true" /></div>
              <strong style={{ fontSize: 18 }}>No active alerts</strong>
              <span className="alerts__muted">
                {filter === 'all' ? 'New alerts appear here instantly.' : 'Nothing matches this filter.'}
              </span>
            </div>
          ) : (
            visible.map((a) => {
              const isSel = a.id === selected?.id
              return (
                <button key={a.id} className={`ar${isSel ? ' ar--sel' : ''}`} aria-current={isSel ? 'true' : undefined}
                  onClick={() => setSelectedId(a.id)}>
                  <span className="ar__icon"><StatusIcon status={a.status} size={28} /></span>
                  <span className="ar__body">
                    <span className="ar__title" title={alertTitle(a)}>{alertTitle(a)}</span>
                    <span className="ar__meta">
                      {shortId(a.id)} · {formatAgo(a.createdAt, now)}
                      {a.groupedWith?.length ? ` · ${a.groupedWith.length} grouped` : ''}
                    </span>
                  </span>
                  <Badge variant={a.status}>{STATUS_LABEL[a.status]}</Badge>
                </button>
              )
            })
          )}
        </section>

        <section className="alerts__map" aria-label="Alert map">
          <MapView alerts={shown} selectedId={selected?.id} onSelectAlert={setSelectedId}
            center={MAP_CENTER} markerMode="status" showTeams={false} offsetX={phone ? 0 : 180} />
          {selected && (
            <aside className="card detail" aria-label="Alert details">
              <div className="detail__top">
                <h3>Alert {shortId(selected.id)}</h3>
                <Badge variant={selected.status}>{STATUS_LABEL[selected.status]}</Badge>
              </div>
              <div>
                <strong>{alertTitle(selected)}</strong>
                <div className="detail__coords mono">
                  {formatCoords(selected.lat, selected.lng)}{selected.accuracyM ? ` · ±${Math.round(selected.accuracyM)} m` : ''}
                </div>
                {selected.note && <div className="detail__note" style={{ marginTop: 6 }}>Note: {selected.note}</div>}
              </div>
              <StatusTrack current={selected.status} />
              <Button onClick={() => navigate(`/app/dispatch?alert=${selected.id}`)}>Open in Dispatch</Button>
              <p className="alerts__muted">View only. Dispatchers assign teams and update status, which only moves forward.</p>
            </aside>
          )}
        </section>
      </div>
    </div>
  )
}
