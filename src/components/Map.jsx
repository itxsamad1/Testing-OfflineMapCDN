import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import trackData from '../../AWD472-Track-Record-SC.json'

// ── Route Data Processing ─────────────────────────────────────────────────────
// Filter to a single day: Feb 7, 2026 — has the most sightings (16 checkpoints)
const ROUTE_DATE = '2026-02-07'

function buildRoute() {
    const all = trackData.data ?? []
    const dayPoints = all
        .filter(entry => {
            const t = entry.passTime
            if (!t) return false
            const { latitude, longitude } = entry.crossing ?? {}
            if (!latitude || !longitude) return false
            return t.startsWith(ROUTE_DATE)
        })
        .map(entry => ({
            lng: parseFloat(entry.crossing.longitude),
            lat: parseFloat(entry.crossing.latitude),
            time: new Date(entry.passTime),
            name: entry.crossing.name ?? 'Unknown',
            direction: entry.directionName ?? '',
        }))
        .sort((a, b) => a.time - b.time)

    // Deduplicate consecutive identical locations
    return dayPoints.filter(
        (pt, i) => i === 0 || pt.name !== dayPoints[i - 1].name
    )
}

const ROUTE_POINTS = buildRoute()
const ROUTE_COORDS = ROUTE_POINTS.map(p => [p.lng, p.lat])
const ROUTE_CENTER = ROUTE_COORDS.length
    ? ROUTE_COORDS[Math.floor(ROUTE_COORDS.length / 2)]
    : [67.064, 24.864]

// ── Road-snapped route via local offline CDN server ───────────────────────────
// Requires: run PREPROCESS-ROUTING.bat inside OfflineMap/ first.
// Falls back to straight crow-fly lines if the route endpoint isn't ready.
async function fetchRoadRoute(coords) {
    if (coords.length < 2) return coords

    const waypoints = coords.map(([lng, lat]) => `${lng},${lat}`).join(';')

    console.log(`📡 Asking Node proxy for route with ${coords.length} waypoints via POST...`);

    try {
        const res = await fetch("/route", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ waypoints }),
            signal: AbortSignal.timeout(15000)
        })
        if (!res.ok) throw new Error(`Route API responded with status: ${res.status}`)

        const json = await res.json()
        if (!json.routing || !json.coordinates) throw new Error('Routing not ready or missing coordinates field')

        console.log(`✅ Success! Node proxy returned ${json.coordinates.length} snapped coordinate points.`);
        return json.coordinates
    } catch (err) {
        console.error('❌ Routing fallback to straight lines. The fetch failed with error:', err)
        return coords
    }
}

// ── Pin / Marker helpers ──────────────────────────────────────────────────────
function createCheckpointEl(index, isFirst, isLast) {
    const el = document.createElement('div')
    el.className = 'checkpoint-marker'
    el.style.cssText = `
    width: 24px; height: 24px; border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-size: 10px; font-weight: 700; font-family: Inter, sans-serif;
    color: #fff; cursor: pointer; position: relative;
    box-shadow: 0 2px 8px rgba(0,0,0,0.5);
    border: 2px solid rgba(255,255,255,0.3);
    ${isFirst
            ? 'background: linear-gradient(135deg,#22c55e,#16a34a); width:30px;height:30px;font-size:11px;border:2px solid #86efac;'
            : isLast
                ? 'background: linear-gradient(135deg,#ef4444,#b91c1c); width:30px;height:30px;font-size:11px;border:2px solid #fca5a5;'
                : 'background: linear-gradient(135deg,#10b981,#059669);'}
  `
    el.textContent = isFirst ? '▶' : isLast ? '■' : String(index)
    return el
}

// ── Map component ─────────────────────────────────────────────────────────────
export default function Map({ onRouteStats }) {
    const containerRef = useRef(null)
    const mapRef = useRef(null)
    const markersRef = useRef([])
    const [error, setError] = useState(null)

    useEffect(() => {
        if (mapRef.current || !containerRef.current) return

        const TILES = `${window.location.origin}/tiles/{z}/{x}/{y}`
        const GLYPHS = `${window.location.origin}/fonts/{fontstack}/{range}.pbf`

        const mapStyle = {
            version: 8,
            glyphs: GLYPHS,
            sources: {
                pk: {
                    type: 'vector',
                    tiles: [TILES],
                    minzoom: 0,
                    maxzoom: 14,
                },
            },
            layers: [
                { id: 'background', type: 'background', paint: { 'background-color': '#0d1326' } },
                { id: 'water', type: 'fill', source: 'pk', 'source-layer': 'water', paint: { 'fill-color': '#0ea5e9', 'fill-opacity': 0.15 } },
                { id: 'waterway', type: 'line', source: 'pk', 'source-layer': 'waterway', paint: { 'line-color': '#0ea5e9', 'line-width': 1, 'line-opacity': 0.3 } },
                { id: 'landcover', type: 'fill', source: 'pk', 'source-layer': 'landcover', paint: { 'fill-color': '#111827', 'fill-opacity': 0.5 } },
                { id: 'landuse', type: 'fill', source: 'pk', 'source-layer': 'landuse', paint: { 'fill-color': '#1f2937', 'fill-opacity': 0.5 } },
                { id: 'park', type: 'fill', source: 'pk', 'source-layer': 'park', paint: { 'fill-color': '#064e3b', 'fill-opacity': 0.3 } },
                {
                    id: 'boundary-country', type: 'line', source: 'pk', 'source-layer': 'boundary', filter: ['==', 'admin_level', 2],
                    paint: { 'line-color': '#475569', 'line-width': 1.5, 'line-dasharray': [4, 2] },
                },
                {
                    id: 'boundary-province', type: 'line', source: 'pk', 'source-layer': 'boundary', filter: ['==', 'admin_level', 4],
                    minzoom: 5, paint: { 'line-color': '#334155', 'line-width': 0.8, 'line-dasharray': [3, 3] },
                },
                {
                    id: 'building', type: 'fill', source: 'pk', 'source-layer': 'building',
                    minzoom: 13, paint: { 'fill-color': '#334155', 'fill-outline-color': '#1e293b' },
                },
                {
                    id: 'road-minor', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['in', 'class', 'minor', 'path', 'track', 'service'], minzoom: 11,
                    paint: { 'line-color': '#334155', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.5, 16, 2], 'line-opacity': 0.5 },
                },
                {
                    id: 'road-secondary', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['in', 'class', 'secondary', 'tertiary'],
                    paint: { 'line-color': '#475569', 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.5, 14, 2, 18, 6], 'line-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0, 8, 0.8] },
                },
                {
                    id: 'road-primary', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['==', 'class', 'primary'],
                    paint: { 'line-color': '#64748b', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 14, 3, 18, 8] },
                },
                {
                    id: 'road-motorway', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['in', 'class', 'motorway', 'trunk'],
                    paint: { 'line-color': '#f97316', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.8, 10, 2.5, 14, 5], 'line-opacity': 0.7 },
                },
                {
                    id: 'label-city', type: 'symbol', source: 'pk', 'source-layer': 'place',
                    filter: ['in', 'class', 'city', 'capital'], minzoom: 3,
                    layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Open Sans Bold'], 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 15, 12, 18], 'text-anchor': 'center', 'text-max-width': 8, 'text-offset': [0, 0.2] },
                    paint: { 'text-color': '#f1f5f9', 'text-halo-color': '#020617', 'text-halo-width': 2 },
                },
                {
                    id: 'label-town', type: 'symbol', source: 'pk', 'source-layer': 'place',
                    filter: ['in', 'class', 'town', 'village', 'suburb'], minzoom: 7,
                    layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Open Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 7, 9, 12, 13], 'text-anchor': 'center', 'text-max-width': 7 },
                    paint: { 'text-color': '#cbd5e1', 'text-halo-color': '#020617', 'text-halo-width': 1.5 },
                },
                {
                    id: 'label-road', type: 'symbol', source: 'pk', 'source-layer': 'transportation_name',
                    filter: ['in', 'class', 'primary', 'motorway', 'trunk', 'secondary'], minzoom: 10,
                    layout: { 'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']], 'text-font': ['Open Sans Regular'], 'text-size': 11, 'symbol-placement': 'line', 'text-max-angle': 30 },
                    paint: { 'text-color': '#94a3b8', 'text-halo-color': '#0f172a', 'text-halo-width': 1.5 },
                },
            ],
        }

        const map = new maplibregl.Map({
            container: containerRef.current,
            style: mapStyle,
            center: ROUTE_CENTER,
            zoom: 13,
            attributionControl: false,
        })

        mapRef.current = map

        map.addControl(new maplibregl.NavigationControl({ showCompass: true }), 'top-right')
        map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')

        map.on('load', async () => {
            // ── Fit map to the entire route ────────────────────────────────────────
            if (ROUTE_COORDS.length > 1) {
                const lngs = ROUTE_COORDS.map(c => c[0])
                const lats = ROUTE_COORDS.map(c => c[1])
                map.fitBounds(
                    [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
                    { padding: 80, maxZoom: 14, duration: 1200 }
                )
            }

            // ── Fetch road-snapped route from GraphHopper ─────────────────────────
            const snappedCoords = await fetchRoadRoute(ROUTE_COORDS)
            console.log(`🗺️ Drawing route with ${snappedCoords.length} points (was ${ROUTE_COORDS.length} raw checkpoints)`)

            // ── Route line — outer glow ────────────────────────────────────────────
            map.addSource('route', {
                type: 'geojson',
                data: {
                    type: 'Feature',
                    geometry: { type: 'LineString', coordinates: snappedCoords },
                },
            })

            // Glow / halo under the route line
            map.addLayer({
                id: 'route-glow',
                type: 'line',
                source: 'route',
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: {
                    'line-color': '#4ade80',
                    'line-width': 10,
                    'line-opacity': 0.15,
                    'line-blur': 4,
                },
            })

            // Main green route line
            map.addLayer({
                id: 'route-line',
                type: 'line',
                source: 'route',
                layout: { 'line-cap': 'round', 'line-join': 'round' },
                paint: {
                    'line-color': '#22c55e',
                    'line-width': 3.5,
                    'line-opacity': 0.9,
                },
            })

            // Animated dashed overlay to give motion feel
            map.addLayer({
                id: 'route-dash',
                type: 'line',
                source: 'route',
                layout: { 'line-cap': 'butt', 'line-join': 'round' },
                paint: {
                    'line-color': '#86efac',
                    'line-width': 1.5,
                    'line-opacity': 0.6,
                    'line-dasharray': [4, 6],
                },
            })

            // ── Checkpoint markers with hover popups ──────────────────────────────
            ROUTE_POINTS.forEach((pt, i) => {
                const isFirst = i === 0
                const isLast = i === ROUTE_POINTS.length - 1
                const el = createCheckpointEl(i + 1, isFirst, isLast)

                const timeStr = pt.time.toLocaleTimeString('en-PK', { hour: '2-digit', minute: '2-digit', hour12: true })

                const popup = new maplibregl.Popup({
                    offset: 18,
                    closeButton: false,
                    closeOnClick: false,
                    className: 'route-popup',
                }).setHTML(`
          <div style="font-family:Inter,sans-serif;padding:2px 0;">
            <div style="font-size:11px;font-weight:700;color:#22c55e;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:4px;">
              Stop ${i + 1}${isFirst ? ' — START' : isLast ? ' — END' : ''}
            </div>
            <div style="font-size:13px;font-weight:600;color:#f1f5f9;margin-bottom:3px;">${pt.name}</div>
            <div style="font-size:11px;color:#94a3b8;">${timeStr}</div>
            ${pt.direction ? `<div style="font-size:10px;color:#475569;margin-top:2px;">${pt.direction}</div>` : ''}
          </div>
        `)

                const marker = new maplibregl.Marker({ element: el, anchor: 'center' })
                    .setLngLat([pt.lng, pt.lat])
                    .addTo(map)

                // Show popup on hover, hide on mouse leave
                el.addEventListener('mouseenter', () => {
                    popup.setLngLat([pt.lng, pt.lat]).addTo(map)
                })
                el.addEventListener('mouseleave', () => {
                    popup.remove()
                })

                markersRef.current.push(marker)
            })

            // Send route stats up to parent
            if (onRouteStats) {
                onRouteStats({
                    date: ROUTE_DATE,
                    count: ROUTE_POINTS.length,
                    first: ROUTE_POINTS[0],
                    last: ROUTE_POINTS[ROUTE_POINTS.length - 1],
                })
            }
        })

        map.on('error', (e) => {
            console.error('MapLibre error:', e)
            setError('Failed to load map tiles. Is the CDN server running at localhost:3000?')
        })

        return () => {
            markersRef.current.forEach(m => m.remove())
            markersRef.current = []
            map.remove()
            mapRef.current = null
        }
    }, [])

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <div ref={containerRef} className="map-container" />
            {error && (
                <div style={{
                    position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column',
                    alignItems: 'center', justifyContent: 'center',
                    background: 'rgba(10,14,26,0.95)', zIndex: 20, gap: 16, padding: 32,
                }}>
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="1.5">
                        <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                    </svg>
                    <p style={{ color: '#f1f5f9', textAlign: 'center', maxWidth: 400, lineHeight: 1.6 }}>{error}</p>
                    <p style={{ color: '#475569', fontSize: '0.8rem', textAlign: 'center' }}>
                        Start your CDN server first, then refresh this page.
                    </p>
                </div>
            )}
        </div>
    )
}
