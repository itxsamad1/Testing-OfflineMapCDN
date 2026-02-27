import { useState } from 'react'
import Map from './components/Map'

export default function App() {
  const [routeStats, setRouteStats] = useState(null)

  return (
    <div className="app-wrapper">
      {/* ── Top navigation bar ── */}
      <header className="top-bar">
        <div className="top-bar__logo">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <div>
            <div className="top-bar__title">Pakistan Offline Map</div>
            <div className="top-bar__subtitle">Vehicle Tracker · AWD-472</div>
          </div>
        </div>

        <div className="top-bar__status">
          <span className="status-dot" />
          Offline CDN · localhost:3000
        </div>
      </header>

      {/* ── Full-screen map ── */}
      <Map onRouteStats={setRouteStats} />

      {/* ── Route info panel ── */}
      <aside className="info-panel">
        <div className="info-panel__header">
          <div className="pin-icon-small" style={{ background: 'linear-gradient(135deg,#22c55e,#15803d)' }}>
            {/* Car icon */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="white" stroke="white" strokeWidth="0.3">
              <path d="M5 17H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v9a2 2 0 0 1-2 2h-2" />
              <circle cx="7.5" cy="17.5" r="2.5" /><circle cx="17.5" cy="17.5" r="2.5" />
            </svg>
          </div>
          <div>
            <div className="info-panel__title">Vehicle AWD-472 Route</div>
            <div className="info-panel__location" style={{ color: '#22c55e' }}>
              {routeStats ? routeStats.date : 'Loading route…'}
            </div>
          </div>
        </div>

        <div className="info-panel__divider" />

        <div className="coord-row">
          <span className="coord-row__label">Checkpoints</span>
          <span className="coord-row__value">{routeStats ? routeStats.count : '—'}</span>
        </div>

        {routeStats?.first && (
          <div className="coord-row">
            <span className="coord-row__label">First seen</span>
            <span className="coord-row__value" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textAlign: 'right', maxWidth: 160 }}>
              {routeStats.first.time.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true })}
            </span>
          </div>
        )}

        {routeStats?.last && (
          <div className="coord-row">
            <span className="coord-row__label">Last seen</span>
            <span className="coord-row__value" style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', textAlign: 'right', maxWidth: 160 }}>
              {routeStats.last.time.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true })}
            </span>
          </div>
        )}

        <div className="info-panel__divider" />

        {/* Legend */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 4 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 22, height: 4, borderRadius: 2, background: 'linear-gradient(90deg,#22c55e,#86efac)' }} />
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Route path</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'linear-gradient(135deg,#22c55e,#16a34a)', border: '1.5px solid #86efac' }} />
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Start</span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <div style={{ width: 12, height: 12, borderRadius: '50%', background: 'linear-gradient(135deg,#ef4444,#b91c1c)', border: '1.5px solid #fca5a5' }} />
            <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>End</span>
          </div>
        </div>

        <div>
          <span className="info-panel__tag" style={{ color: '#22c55e', background: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.2)' }}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" /><polyline points="17 6 23 6 23 12" />
            </svg>
            Click markers for time &amp; location
          </span>
        </div>
      </aside>
    </div>
  )
}
