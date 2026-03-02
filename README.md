# Pakistan Offline Map — Vehicle Route Tracker

A React + MapLibre application that visualizes GPS tracking data for vehicle AWD-472 on a fully offline Pakistan map. Routes are **road-snapped** using GraphHopper's offline routing engine.

## Features

- **Offline Map** — Vector tiles served from a local MBTiles file via the CDN server
- **Road-Snapped Routes** — GPS checkpoints are connected along actual roads (not straight lines) using GraphHopper
- **Numbered Markers** — Each checkpoint shows a numbered pin; hover to see location name, time, and direction
- **Dark Theme** — Glassmorphism UI with glowing green route lines
- **Zero Internet Required** — Everything runs on localhost after initial setup

## Architecture

```
Browser (localhost:5173)          CDN Server (localhost:3000)       GraphHopper (localhost:8989)
┌──────────────────────┐         ┌──────────────────────┐         ┌──────────────────────┐
│  React + MapLibre    │──tiles──│  Express + MBTiles   │         │  Java routing engine │
│  Route visualization │──route──│  POST /route proxy   │──POST──│  Pakistan OSM graph  │
│  Hover popups        │         │  Font serving        │         │  Offline CH routing  │
└──────────────────────┘         └──────────────────────┘         └──────────────────────┘
```

## Prerequisites

- **Node.js 22+** (for the React dev server)
- **Java 17+** (for GraphHopper routing)
- The **Pakistan-Offline-Map-CDN** server must be running (`localhost:3000`)

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Make sure the CDN server is running at localhost:3000
#    (see Pakistan-Offline-Map-CDN repo)

# 3. For road-snapped routing, start GraphHopper
#    (run START-ROUTING.bat in the CDN server directory)

# 4. Start the dev server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173)

## Project Structure

```
├── src/
│   ├── components/
│   │   └── Map.jsx          # MapLibre map + route drawing + markers
│   ├── App.jsx              # Layout + route info panel
│   ├── main.jsx             # React entry
│   └── index.css            # Dark theme + animations
├── AWD472-Track-Record-SC.json  # GPS tracking data
├── vite.config.js           # Vite proxy config (tiles, fonts, route)
└── package.json
```

## How It Works

1. `Map.jsx` loads GPS data from `AWD472-Track-Record-SC.json`
2. Filters to a single day (2026-02-07) and extracts 8 unique checkpoints
3. Sends the 8 waypoints via `POST /route` to the CDN server
4. CDN server proxies to GraphHopper which returns ~180 road-snapped coordinates
5. The route is drawn as a green glowing line following actual roads
6. Numbered markers are placed at each checkpoint with hover popups

## Related Repository

- **[Pakistan-Offline-Map-CDN](https://github.com/itxsamad1/Pakistan-Offline-Map-CDN)** — The backend CDN server that serves map tiles, fonts, and proxies routing requests to GraphHopper
