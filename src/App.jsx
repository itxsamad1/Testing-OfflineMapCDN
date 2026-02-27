import Map from './components/Map'

const PIN_LAT = 24.86374523727699
const PIN_LNG = 67.06372540985093

export default function App() {
  return (
    <div className="app-wrapper">
      {/* ── Top navigation bar ── */}
      <header className="top-bar">
        <div className="top-bar__logo">
          {/* Globe icon */}
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none"
            stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="12" cy="12" r="10" />
            <line x1="2" y1="12" x2="22" y2="12" />
            <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
          </svg>
          <div>
            <div className="top-bar__title">Pakistan Offline Map</div>
            <div className="top-bar__subtitle">Local CDN · MapLibre GL</div>
          </div>
        </div>

        <div className="top-bar__status">
          <span className="status-dot" />
          Offline CDN · localhost:3000
        </div>
      </header>

      {/* ── Full-screen map ── */}
      <Map />

      {/* ── Info panel / coordinate card ── */}
      <aside className="info-panel">
        <div className="info-panel__header">
          <div className="pin-icon-small">
            {/* Map pin icon */}
            <svg width="16" height="16" viewBox="0 0 24 24" fill="white"
              stroke="white" strokeWidth="0.5">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
            </svg>
          </div>
          <div>
            <div className="info-panel__title">Pinned Location</div>
            <div className="info-panel__location">Karachi, Pakistan</div>
          </div>
        </div>

        <div className="info-panel__divider" />

        <div className="coord-row">
          <span className="coord-row__label">Latitude</span>
          <span className="coord-row__value">{PIN_LAT.toFixed(8)}°</span>
        </div>
        <div className="coord-row">
          <span className="coord-row__label">Longitude</span>
          <span className="coord-row__value">{PIN_LNG.toFixed(8)}°</span>
        </div>

        <div className="info-panel__divider" />

        <div className="coord-row" style={{ paddingTop: 4 }}>
          <span className="coord-row__label">Zoom</span>
          <span className="coord-row__value">14</span>
        </div>
        <div className="coord-row">
          <span className="coord-row__label">Source</span>
          <span className="coord-row__value" style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
            localhost:3000
          </span>
        </div>

        <div>
          <span className="info-panel__tag">
            {/* Wifi-off icon */}
            <svg width="11" height="11" viewBox="0 0 24 24" fill="none"
              stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="1" y1="1" x2="23" y2="23" />
              <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
              <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
              <path d="M10.71 5.05A16 16 0 0 1 22.56 9" />
              <path d="M1.42 9a16 16 0 0 1 4.7-2.88" />
              <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
              <line x1="12" y1="20" x2="12.01" y2="20" />
            </svg>
            Fully Offline · No internet required
          </span>
        </div>
      </aside>
    </div>
  )
}
