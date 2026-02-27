import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'

// Coordinates for the pin (lat, lng)
const PIN_LAT = 24.86374523727699
const PIN_LNG = 67.06372540985093

// The offline map CDN URL — change this if your server runs on a different IP
// If using Vite proxy as configured, keep this empty so requests route through Vite.
const CDN_BASE = ''

function createPinElement() {
    const wrapper = document.createElement('div')
    wrapper.className = 'custom-pin'

    wrapper.innerHTML = `
    <div class="pin-pulse"></div>
    <div class="pin-pulse pin-pulse-2"></div>
    <div class="pin-body"></div>
    <div class="pin-shadow"></div>
  `
    return wrapper
}

export default function Map({ onMapLoad }) {
    const containerRef = useRef(null)
    const mapRef = useRef(null)
    const markerRef = useRef(null)
    const [loaded, setLoaded] = useState(false)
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
                // Background
                { id: 'background', type: 'background', paint: { 'background-color': '#0d1326' } },

                // Water
                { id: 'water', type: 'fill', source: 'pk', 'source-layer': 'water', paint: { 'fill-color': '#0ea5e9', 'fill-opacity': 0.15 } },
                { id: 'waterway', type: 'line', source: 'pk', 'source-layer': 'waterway', paint: { 'line-color': '#0ea5e9', 'line-width': 1, 'line-opacity': 0.3 } },

                // Land cover
                { id: 'landcover', type: 'fill', source: 'pk', 'source-layer': 'landcover', paint: { 'fill-color': '#111827', 'fill-opacity': 0.5 } },
                { id: 'landuse', type: 'fill', source: 'pk', 'source-layer': 'landuse', paint: { 'fill-color': '#1f2937', 'fill-opacity': 0.5 } },
                { id: 'park', type: 'fill', source: 'pk', 'source-layer': 'park', paint: { 'fill-color': '#064e3b', 'fill-opacity': 0.3 } },

                // Boundaries
                {
                    id: 'boundary-country', type: 'line', source: 'pk', 'source-layer': 'boundary', filter: ['==', 'admin_level', 2],
                    paint: { 'line-color': '#475569', 'line-width': 1.5, 'line-dasharray': [4, 2] },
                },
                {
                    id: 'boundary-province', type: 'line', source: 'pk', 'source-layer': 'boundary', filter: ['==', 'admin_level', 4],
                    minzoom: 5, paint: { 'line-color': '#334155', 'line-width': 0.8, 'line-dasharray': [3, 3] },
                },

                // Buildings
                {
                    id: 'building', type: 'fill', source: 'pk', 'source-layer': 'building',
                    minzoom: 13, paint: { 'fill-color': '#334155', 'fill-outline-color': '#1e293b' },
                },

                // Roads — minor
                {
                    id: 'road-minor', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['in', 'class', 'minor', 'path', 'track', 'service'],
                    minzoom: 11,
                    paint: { 'line-color': '#334155', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.5, 16, 2], 'line-opacity': 0.5 },
                },

                // Roads — secondary/tertiary
                {
                    id: 'road-secondary', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['in', 'class', 'secondary', 'tertiary'],
                    paint: {
                        'line-color': '#475569', 'line-width': ['interpolate', ['linear'], ['zoom'], 7, 0.5, 14, 2, 18, 6],
                        'line-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0, 8, 0.8],
                    },
                },

                // Roads — primary
                {
                    id: 'road-primary', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['==', 'class', 'primary'],
                    paint: { 'line-color': '#64748b', 'line-width': ['interpolate', ['linear'], ['zoom'], 6, 0.5, 14, 3, 18, 8] },
                },

                // Roads — motorway / trunk
                {
                    id: 'road-motorway', type: 'line', source: 'pk', 'source-layer': 'transportation',
                    filter: ['in', 'class', 'motorway', 'trunk'],
                    paint: { 'line-color': '#f97316', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.8, 10, 2.5, 14, 5], 'line-opacity': 0.7 },
                },

                // City labels
                {
                    id: 'label-city', type: 'symbol', source: 'pk', 'source-layer': 'place',
                    filter: ['in', 'class', 'city', 'capital'],
                    minzoom: 3,
                    layout: {
                        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
                        'text-font': ['Open Sans Bold'],
                        'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 8, 15, 12, 18],
                        'text-anchor': 'center', 'text-max-width': 8, 'text-offset': [0, 0.2],
                    },
                    paint: { 'text-color': '#f1f5f9', 'text-halo-color': '#020617', 'text-halo-width': 2 },
                },

                // Town / village labels
                {
                    id: 'label-town', type: 'symbol', source: 'pk', 'source-layer': 'place',
                    filter: ['in', 'class', 'town', 'village', 'suburb'],
                    minzoom: 7,
                    layout: {
                        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
                        'text-font': ['Open Sans Regular'],
                        'text-size': ['interpolate', ['linear'], ['zoom'], 7, 9, 12, 13],
                        'text-anchor': 'center', 'text-max-width': 7,
                    },
                    paint: { 'text-color': '#cbd5e1', 'text-halo-color': '#020617', 'text-halo-width': 1.5 },
                },

                // Road name labels
                {
                    id: 'label-road', type: 'symbol', source: 'pk', 'source-layer': 'transportation_name',
                    filter: ['in', 'class', 'primary', 'motorway', 'trunk', 'secondary'],
                    minzoom: 10,
                    layout: {
                        'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name']],
                        'text-font': ['Open Sans Regular'],
                        'text-size': 11, 'symbol-placement': 'line', 'text-max-angle': 30,
                    },
                    paint: { 'text-color': '#94a3b8', 'text-halo-color': '#0f172a', 'text-halo-width': 1.5 },
                },
            ],
        }

        const map = new maplibregl.Map({
            container: containerRef.current,
            style: mapStyle,
            center: [PIN_LNG, PIN_LAT],
            zoom: 14,
            attributionControl: false,
        })

        mapRef.current = map

        // Navigation controls (zoom / compass)
        map.addControl(
            new maplibregl.NavigationControl({ showCompass: true }),
            'top-right'
        )

        // Attribution
        map.addControl(
            new maplibregl.AttributionControl({ compact: true }),
            'bottom-right'
        )

        map.on('load', () => {
            setLoaded(true)
            if (onMapLoad) onMapLoad(map)

            // Add the custom animated pin marker
            const el = createPinElement()
            const marker = new maplibregl.Marker({ element: el, anchor: 'bottom' })
                .setLngLat([PIN_LNG, PIN_LAT])
                .addTo(map)

            markerRef.current = marker
        })

        map.on('error', (e) => {
            console.error('MapLibre error:', e)
            setError('Failed to load map tiles. Is the CDN server running at localhost:3000?')
        })

        return () => {
            markerRef.current?.remove()
            map.remove()
            mapRef.current = null
        }
    }, [])

    return (
        <div style={{ position: 'relative', width: '100%', height: '100%' }}>
            <div ref={containerRef} className="map-container" />
            {error && (
                <div style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    background: 'rgba(10,14,26,0.95)',
                    zIndex: 20,
                    gap: 16,
                    padding: 32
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
