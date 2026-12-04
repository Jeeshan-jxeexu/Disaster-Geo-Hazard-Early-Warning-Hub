# Disaster & Geo-Hazard Early Warning Hub

A dark, command-center style dashboard that turns **scattered hazard signals** (weather stations, river gauges, seismic sensors, satellite, chemical/industrial sensors and citizen reports) into **one prioritised, explainable incident picture**, so responders can verify, act and warn the public fast.

> Fully client-side: Vite + React + Tailwind CSS. No backend, no API keys. All state is kept in `localStorage`. Map tiles: OpenStreetMap via react-leaflet.

## Quick start
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build -> dist/
```
Deploy: import the repo in Vercel (framework preset **Vite**, output `dist`).

## Features
| # | Feature | Where |
|---|---------|-------|
| 1 | **Simulated multi-source feeds**: a new report every 3–5 s from 6 source types, with 15 realistic seed reports. Pause/Resume, and click a source chip to simulate an outage. | Incoming Reports (bottom centre) |
| 2 | **Fusion & severity engine**: reports of the same hazard within **10 km and 30 min** merge into one incident with a 0–100 score, a Green/Yellow/Orange/Red level and "Confirmed by N sources". | `src/lib/fusion.js` |
| 3 | **Live map**: colour-coded, severity-sized markers (Red ones pulse), popups, click to open details. The selected incident shows its 10 km cluster radius and every contributing report. | Centre |
| 4 | **Alert feed**: sorted by severity or recency. Filter by hazard, level, source and status, plus free-text search. Exports to CSV. | Left |
| 5 | **Incident detail**: severity gauge, a "why this score" breakdown, a score sparkline, a timeline of contributing reports, the workflow **Acknowledge → Dispatch Team → Resolve / Mark False Alarm** (with Reopen) and an action/audit log. | Right, Incident tab |
| 6 | **Citizen report form**: validated location name, lat/lng (type it, pick it on the map, use GPS or quick-fill), hazard type, 1–5 severity and description. The report goes straight into the fusion engine and its incident opens automatically. | Right, Citizen Report tab |
| 7 | **Threshold settings**: editable Yellow/Orange/Red thresholds for 8 metrics (river level m, rainfall mm/h, magnitude, wind km/h, gas ppm, displacement mm, inundation %, citizen severity). Values are checked to stay in ascending order and every incident is re-scored as you type. Includes Sensitive and Conservative presets. | Right, Thresholds tab |
| 8 | **Top stats**: active incidents, Red alerts, reports/min, sources online and total reports. | Top |
| 9 | **Broadcast Warning**: a public bulletin or 160-char SMS auto-drafted from the incident (level, area, sources, hazard-specific safety advice). You can edit it, choose channels, copy it or send it with a confirmation step. Sends are logged on the incident. | Incident → Broadcast Warning |
| + | Toast when an incident escalates to Red, a one-click demo reset and persistence across reloads. | |

## How the severity score works
1. **Normalize**: every raw reading is mapped to 0–100 using its metric's thresholds (piecewise linear: Yellow = 35, Orange = 60, Red = 80, and up to 100 beyond Red).
2. **Cluster**: a report joins the nearest incident with the same hazard whose centroid is ≤ 10 km away and whose last report is ≤ 30 min old. If that incident is already resolved or marked a false alarm, the report starts a new incident instead.
3. **Score**: using the latest reading from each source:
   - `peak` = the highest score, adjusted for source reliability
   - `weighted` = the reliability-weighted mean
   - `confidence` = 0.55 + 0.45 · min(1, Σ reliability / 1.5)
   - `severity` = (0.6·peak + 0.4·weighted) · confidence + 5 per extra confirming source (max +15)

   Source reliability: Seismic 0.95, River 0.9, Chemical 0.9, Weather 0.85, Satellite 0.8, Citizen 0.4. A single citizen report alone tops out around Orange; sensor corroboration pushes an incident to Red.
4. **Level**: Red ≥ 75, Orange ≥ 55, Yellow ≥ 30, otherwise Green.

## Project structure
```
src/
  lib/config.js       sources, hazards, metrics, default thresholds, hotspots
  lib/generator.js    mock data engine (random-walk intensity + escalation events) and seed data
  lib/fusion.js       normalization, spatio-temporal clustering, severity scoring
  lib/utils.js        localStorage, CSV export, warning drafting, time helpers
  components/         Header, StatsBar, MapView, AlertFeed, LiveFeed, IncidentDetail,
                      CitizenForm, ThresholdSettings, BroadcastModal, Toasts, Badges
  App.jsx             state, live feed loop, persistence, layout
```

## Notes
All data is simulated for demonstration. Locations are real Indian hazard hotspots (Assam floods, Uttarakhand landslides and earthquakes, Gujarat industrial estates, the Odisha coast and others).
