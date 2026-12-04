# Disaster & Geo-Hazard Early Warning Hub

**GeoAlert AI** is a mission-control dashboard that fuses live hazard signals from sensors, satellites and citizens into one **prioritised, explainable incident picture**, so responders can verify threats, act and warn the public in minutes.

**Live demo:** <VERCEL_URL>

![Dashboard](screenshots/01-dashboard.png)

## Problem statement
Early warnings for floods, earthquakes, storms, chemical leaks and landslides depend on many disconnected sources: weather stations, river gauges, seismic networks, satellite imagery, industrial sensors and citizen reports. Each source is noisy on its own and uses different units. Operators get flooded with raw readings instead of clear signals, which leads to duplicate alerts, missed escalations, slow verification and late public warnings.

## Solution overview
The hub ingests every report, **normalizes** it against configurable thresholds and **clusters** reports of the same hazard that are close in space and time into a single incident. Each incident gets a **0–100 severity score** and a Green/Yellow/Orange/Red level that you can trace back to individual readings. Sensors weigh more than unverified citizen reports, and corroboration from independent sources raises confidence. Operators triage on a live map and a ranked alert feed, run a response workflow and draft a public warning with one click.

## Features
- **Simulated multi-source feeds**: a new report every 3–5 s from Weather Stations, River Gauges, Seismic Sensors, Satellite, Chemical/Industrial Sensors and Citizen Reports, with 15 realistic seed reports. Pause/Resume, and click a source chip to simulate an outage.
- **Fusion & severity engine**: reports of the same hazard within 10 km and 30 min merge into one incident with a severity score, an alert level and "Confirmed by N sources".
- **Auto-escalation**: when a new confirming report pushes an incident up an alert level, it gets a pulsing **▲ Escalated** badge. A Red escalation also triggers a toast.
- **Live map** (react-leaflet + Esri Dark Gray Canvas tiles, no API key): markers coloured by level and sized by severity, with pulsing Red markers. Popups have an "Open details" button. The selected incident shows its **warning-zone circle**, with targeted and excluded neighborhoods and each contributing report.
- **Alert feed**: sorted by severity or recency. Filter by hazard, level, source and status, combined with free-text search. Includes an empty state and a clear-filters button.
- **Incident detail drawer** (slides in from the right, with Overview, Evidence and Activity tabs):
  - a severity gauge
  - a **"Why this severity?"** table showing each source's latest reading, normalized score and **reliability weight**
  - the score formula, and a score sparkline over time
  - a **timeline of contributing reports** with source icons and weights
- **Response workflow**: Acknowledge → Dispatch Team (choose a unit) → Resolve / Mark False Alarm, plus Reopen. Every action is timestamped in an action log.
- **Citizen report form**:
  - validated fields: location name, lat/lng, hazard type and a 10–300 character description
  - set the location by picking it on the map, using GPS or quick-filling a monitored location
  - the report is fused immediately and its incident opens automatically
- **Threshold settings**: Yellow/Orange/Red values for 8 metrics (river level m, rainfall mm/h, inundation %, magnitude, wind km/h, gas ppm, ground displacement mm, citizen severity). Values must stay in order (Yellow < Orange < Red), and every incident is re-scored as you type. Includes Sensitive (−20%) and Conservative (+20%) presets.
- **KPI row**: Active Alerts (with Red count and suppressed repeats), Hazard Types, Data Sources (online count, reports/min, average credibility) and People at Risk (an estimate based on targeted neighborhoods in Orange/Red zones).
- **AI Insight card**: a one-sentence summary of the current top incident with a score sparkline. It is rule-based and uses no external AI API.
- **Sidebar navigation**: Overview, Live Map, Alerts, Data Sources, Analytics and Settings jump to each section. On screens narrower than 768 px it collapses to a top bar.
- **CSV export** of the filtered incident list.
- **Problem requirements made visible**:
  - **Source credibility**: a reliability % chip on every source (feed header, cards, "Why this severity?" table, evidence timeline).
  - **Duplicate filtering**: each incident shows "N duplicates merged".
  - **Faulty-sensor detection**: a sensor reading more than 45 points from the median of the other sensors in the same incident is flagged **Suspect sensor** and left out of the score. A malfunctioning Guwahati river gauge is seeded to demonstrate this.
  - **Geo-targeted warnings**: broadcasts target only the neighborhoods inside the 10 km incident radius ("X neighborhoods targeted"). Zones outside the radius are shown as excluded on the map and in the modal.
  - **Alert-fatigue control**: an incident notifies once when it first reaches Red. Later updates are suppressed and counted in the KPI row ("N repeat alerts suppressed").
- **Broadcast Warning** modal: a full bulletin or a 160-character SMS, auto-drafted from incident data with hazard-specific safety advice. You can edit it, pick channels, copy it and send it after a confirmation step. Each send is logged on the incident.
- **Persistence**: reports, statuses, thresholds, source states and broadcasts are saved in `localStorage`. **Reset demo** restores the seed scenario.
- **Responsive and accessible**: works at 375 px mobile width, and buttons and inputs have aria labels. You can deep-link to an incident or tab with `?incident=INC-SEED01&tab=thresholds`.

## How the fusion & severity engine works
All logic is in [`src/lib/fusion.js`](src/lib/fusion.js).

1. **Normalize**: each raw reading is mapped to 0–100 using its metric's thresholds (piecewise linear):
   - 0 up to the Yellow threshold maps to 0–35
   - Yellow to Orange maps to 35–60
   - Orange to Red maps to 60–80
   - above Red maps to 80–100
2. **Cluster**: reports are processed in time order. A report joins the nearest incident with the **same hazard** whose centroid is **≤ 10 km** away and whose latest report is **≤ 30 min** old. Otherwise it starts a new incident. A report that arrives after an incident was resolved or marked a false alarm opens a fresh incident.
3. **Score**: using each source's latest reading:

   | Term | Formula |
   |------|---------|
   | `peak` | highest score × (0.7 + 0.3 × reliability) |
   | `weighted` | reliability-weighted mean score |
   | `confidence` | 0.55 + 0.45 × min(1, Σ reliability of distinct sources / 1.5) |
   | `bonus` | +5 per extra confirming source (max +15) |
   | **severity** | (0.6 × peak + 0.4 × weighted) × confidence + bonus |

   Source reliability weights:

   | Seismic | River gauge | Chemical | Weather | Satellite | Citizen |
   |---|---|---|---|---|---|
   | 0.95 | 0.9 | 0.9 | 0.85 | 0.8 | 0.4 |

   A single citizen report therefore tops out around Orange, and a Red alert normally needs a sensor reading or corroboration from more than one source.
4. **Faulty sensors**: before scoring, each sensor reading is compared with the median score of the other sensor readings in the incident (at least 2 needed). If it differs by more than 45 points it is marked *suspect* and excluded. Citizen reports are never flagged; they are already down-weighted.
5. **Level**: Red ≥ 75, Orange ≥ 55, Yellow ≥ 30, otherwise Green. Changing thresholds re-runs every step instantly.
6. **Escalation**: if adding the newest report raised the incident's level, the incident is flagged *Escalated*.

## Tech stack
- **Vite + React 19**: single-page app with no backend and no API keys
- **Tailwind CSS v4**: styling (deep-space glassmorphism theme in Inter, with a CSS-only animated background that honours `prefers-reduced-motion`)
- **react-leaflet / Leaflet**: map, using Esri Dark Gray Canvas tiles (keyless). CARTO Dark Matter now returns an "API key required" placeholder, so it isn't used.
- **lucide-react**: icons
- **localStorage**: persistence

## How to run
```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```
To deploy on Vercel, use the Vite preset with build command `npm run build` and output directory `dist`.

## Project structure
```
src/
  lib/config.js        sources & reliability, hazards, metrics, default thresholds, hotspots
  lib/generator.js     mock data engine (mean-reverting intensity + escalation events) and seed data
  lib/fusion.js        normalization, clustering, suspect-sensor detection, severity & escalation
  lib/zones.js         neighborhood zones for geo-targeted warnings
  lib/utils.js         localStorage, CSV export, warning drafting, time helpers
  components/          Sidebar, TopBar, Hero, StatsBar, AiInsight, MapView, AlertFeed, LiveFeed, Drawer,
                       IncidentDetail, CitizenForm, ThresholdSettings, BroadcastModal,
                       Toasts, Badges, icons
  App.jsx              state, live feed loop, persistence, layout
```

## Screenshots
| Dashboard | Incident detail & fusion breakdown |
|---|---|
| ![](screenshots/01-dashboard.png) | ![](screenshots/02-incident-detail.png) |
| **Evidence timeline with suspect sensor** | **Geo-targeted broadcast** |
| ![](screenshots/03-evidence.png) | ![](screenshots/04-broadcast.png) |
| **Citizen report validation** | |
| ![](screenshots/06-citizen-validation.png) | |

Mobile (375 px):

<img src="screenshots/05-mobile.png" width="260" alt="Mobile view" /> <img src="screenshots/07-mobile-drawer.png" width="260" alt="Mobile incident drawer" />

## Notes
All data is simulated for demonstration. Locations are real Indian hazard hotspots, including Assam floods, Uttarakhand landslides and earthquakes, Gujarat industrial estates and the Odisha coast.

## Credits
- **AI assistance:** this project was built with AI assistance from **Claude** (Anthropic), which helped write the code, design the UI and write this README.
- **Starter / template:** a standard Vite + React + Tailwind starter.
- **Libraries:** [React](https://react.dev), [Vite](https://vitejs.dev), [Tailwind CSS](https://tailwindcss.com), [Leaflet](https://leafletjs.com) and [react-leaflet](https://react-leaflet.js.org), [lucide-react](https://lucide.dev) icons.
- **Fonts:** [Inter](https://rsms.me/inter/) via Google Fonts.
- **Map data:** basemap tiles © [Esri](https://www.esri.com) (World Dark Gray Canvas); map data © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors.

Built with AI assistance (Claude) and a Vite + React + Tailwind starter.
