import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Crosshair } from 'lucide-react'
import { DEFAULT_THRESHOLDS, SOURCE_IDS, SOURCES, CLOSED_STATUSES, HAZARDS, LEVELS, LEVEL_IDS } from './lib/config.js'
import { fuseReports, LEVEL_RANK } from './lib/fusion.js'
import { createIntensityState, generateReport, seedReports } from './lib/generator.js'
import { load, save, clearAll, incidentsToCsv, downloadText } from './lib/utils.js'
import TopBar from './components/TopBar.jsx'
import Hero from './components/Hero.jsx'
import Sidebar from './components/Sidebar.jsx'
import AiInsight from './components/AiInsight.jsx'
import StatsBar from './components/StatsBar.jsx'
import MapView from './components/MapView.jsx'
import AlertFeed from './components/AlertFeed.jsx'
import LiveFeed from './components/LiveFeed.jsx'
import Drawer from './components/Drawer.jsx'
import IncidentDetail from './components/IncidentDetail.jsx'
import CitizenForm from './components/CitizenForm.jsx'
import ThresholdSettings from './components/ThresholdSettings.jsx'
import BroadcastModal from './components/BroadcastModal.jsx'
import Toasts from './components/Toasts.jsx'

const MAX_REPORTS = 600
const params = new URLSearchParams(location.search)

export default function App() {
  const [reports, setReports] = useState(() => load('reports', null) ?? seedReports())
  const [thresholds, setThresholds] = useState(() => ({ ...DEFAULT_THRESHOLDS, ...load('thresholds', {}) }))
  const [statusMap, setStatusMap] = useState(() => load('statuses', {}))
  const [enabledSources, setEnabledSources] = useState(() => load('sources', SOURCE_IDS))
  const [paused, setPaused] = useState(() => load('paused', false))
  const [broadcasts, setBroadcasts] = useState(() => load('broadcasts', []))
  const [suppressed, setSuppressed] = useState(() => load('suppressed', 0))
  const [selectedId, setSelectedId] = useState(() => params.get('incident'))
  // drawer: null | 'incident' | 'report' | 'thresholds'
  const [drawer, setDrawer] = useState(() => (params.get('incident') ? 'incident' : ['report', 'thresholds'].includes(params.get('tab')) ? params.get('tab') : null))
  const [broadcastFor, setBroadcastFor] = useState(null)
  const [pickMode, setPickMode] = useState(false)
  const [pickedPoint, setPickedPoint] = useState(null)
  const [toasts, setToasts] = useState([])
  const [now, setNow] = useState(Date.now())
  const [flashId, setFlashId] = useState(null)

  const intensityRef = useRef(null)
  if (!intensityRef.current) intensityRef.current = createIntensityState()

  // Persist
  useEffect(() => save('reports', reports), [reports])
  useEffect(() => save('thresholds', thresholds), [thresholds])
  useEffect(() => save('statuses', statusMap), [statusMap])
  useEffect(() => save('sources', enabledSources), [enabledSources])
  useEffect(() => save('paused', paused), [paused])
  useEffect(() => save('broadcasts', broadcasts), [broadcasts])
  useEffect(() => save('suppressed', suppressed), [suppressed])

  // Clock tick for the system clock, "x s ago" and reports/min
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])

  const toast = useCallback((msg, kind = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-3), { id, msg, kind }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500)
  }, [])

  const addReport = useCallback((r) => {
    setReports((prev) => [...prev, r].slice(-MAX_REPORTS))
    setFlashId(r.id)
  }, [])

  // Live feed: a new report every 3-5 s
  const enabledRef = useRef(enabledSources)
  enabledRef.current = enabledSources
  useEffect(() => {
    if (paused) return
    let timer
    const tick = () => {
      const r = generateReport(intensityRef.current, enabledRef.current)
      if (r) addReport(r)
      timer = setTimeout(tick, 3000 + Math.random() * 2000)
    }
    timer = setTimeout(tick, 1500)
    return () => clearTimeout(timer)
  }, [paused, addReport])

  // Fusion runs on every change of reports / thresholds / statuses
  const incidents = useMemo(() => fuseReports(reports, thresholds, statusMap), [reports, thresholds, statusMap])
  const active = useMemo(() => incidents.filter((i) => !CLOSED_STATUSES.includes(i.status)), [incidents])
  const selected = incidents.find((i) => i.id === selectedId) || null

  // Alert-fatigue control: an incident notifies once when it first reaches Red (or a higher
  // level than it last notified at). Later updates to an already-notified incident are
  // suppressed and counted instead of re-alerting operators.
  const notifiedRef = useRef(null) // incidentId -> level rank last notified
  const seenRef = useRef({}) // incidentId -> lastTs seen
  useEffect(() => {
    const first = notifiedRef.current === null
    if (first) notifiedRef.current = {}
    let repeats = 0
    active.forEach((i) => {
      const rank = LEVEL_RANK[i.level]
      const prev = notifiedRef.current[i.id]
      if (rank === LEVEL_RANK.red) {
        if (prev === undefined || rank > prev) {
          if (!first) toast(`RED ALERT · ${HAZARDS[i.hazard].label} at ${i.locationName} (severity ${i.severity})`, 'red')
          notifiedRef.current[i.id] = rank
        } else if (seenRef.current[i.id] && i.lastTs > seenRef.current[i.id]) {
          repeats++
        }
      }
      seenRef.current[i.id] = i.lastTs
    })
    if (repeats) setSuppressed((n) => n + repeats)
  }, [active, toast])

  const stats = useMemo(() => {
    const perMin = reports.filter((r) => now - r.timestamp <= 60000).length
    const prevMin = reports.filter((r) => now - r.timestamp > 60000 && now - r.timestamp <= 120000).length
    const topLevel = [...LEVEL_IDS].reverse().find((l) => active.some((i) => i.level === l))
    return {
      active: active.length,
      red: active.filter((i) => i.level === 'red').length,
      escalated: active.filter((i) => i.escalated).length,
      orange: active.filter((i) => i.level === 'orange').length,
      newRecent: active.filter((i) => now - i.firstTs <= 10 * 60000).length,
      topLevel,
      perMin,
      prevMin,
      sourcesOnline: enabledSources.length,
      sourcesTotal: SOURCE_IDS.length,
      avgReliability: Math.round((enabledSources.reduce((a, s) => a + SOURCES[s].reliability, 0) / (enabledSources.length || 1)) * 100),
      totalReports: reports.length,
      suppressed,
    }
  }, [active, reports, now, enabledSources, suppressed])

  const selectIncident = useCallback((id) => {
    setSelectedId(id)
    setDrawer('incident')
  }, [])

  const closeDrawer = useCallback(() => {
    setDrawer(null)
    setPickMode(false)
  }, [])

  const updateStatus = useCallback((incident, status, note, extra = {}) => {
    setStatusMap((m) => {
      const prev = m[incident.id] || { status: 'new', history: [] }
      return {
        ...m,
        [incident.id]: { ...prev, ...extra, status, updatedAt: Date.now(), history: [...prev.history, { ts: Date.now(), status, note }] },
      }
    })
    toast(`${incident.id}: ${note}`, status === 'false_alarm' ? 'info' : 'ok')
  }, [toast])

  const submitCitizen = useCallback((report) => {
    addReport(report)
    setPickedPoint(null)
    setPickMode(false)
    toast('Citizen report received and fused into the incident picture.', 'ok')
    // select the incident it joined (computed after state flush)
    setTimeout(() => {
      setSelectedId('__byReport:' + report.id)
      setDrawer('incident')
    }, 50)
  }, [addReport, toast])

  // Resolve pending "select incident containing report X"
  useEffect(() => {
    if (selectedId?.startsWith('__byReport:')) {
      const rid = selectedId.slice(11)
      const inc = incidents.find((i) => i.reports.some((r) => r.id === rid))
      if (inc) setSelectedId(inc.id)
    }
  }, [selectedId, incidents])

  const exportCsv = useCallback((list) => {
    downloadText(`incidents-${new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-')}.csv`, incidentsToCsv(list))
    toast(`Exported ${list.length} incidents to CSV`, 'ok')
  }, [toast])

  const sendBroadcast = useCallback((incident, text, channels, zones = []) => {
    const entry = { id: 'BC-' + Date.now().toString(36).toUpperCase(), incidentId: incident.id, ts: Date.now(), text, channels, zones, level: incident.level }
    setBroadcasts((b) => [entry, ...b].slice(0, 50))
    updateStatus(incident, incident.status, `Geo-targeted warning sent to ${zones.length} neighborhood${zones.length === 1 ? '' : 's'} via ${channels.join(', ')}`)
    setBroadcastFor(null)
  }, [updateStatus])

  const resetDemo = useCallback(() => {
    if (!confirm('Reset all reports, statuses, thresholds and settings to the demo defaults?')) return
    clearAll()
    intensityRef.current = createIntensityState()
    notifiedRef.current = null
    seenRef.current = {}
    setReports(seedReports())
    setThresholds(DEFAULT_THRESHOLDS)
    setStatusMap({})
    setEnabledSources(SOURCE_IDS)
    setBroadcasts([])
    setSuppressed(0)
    setSelectedId(null)
    setDrawer(null)
    setPaused(false)
    toast('Demo reset to seed data', 'ok')
  }, [toast])

  const onMapClick = useCallback((latlng) => {
    if (!pickMode) return
    setPickedPoint({ lat: +latlng.lat.toFixed(4), lng: +latlng.lng.toFixed(4) })
    setPickMode(false)
    setDrawer('report')
  }, [pickMode])

  const toggleSource = (id) => setEnabledSources((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  const drawerVisible = !!drawer && (drawer !== 'incident' || !!selected) && !pickMode

  const drawerMeta = {
    incident: { eyebrow: 'Incident', title: selected ? `${HAZARDS[selected.hazard].label} · ${selected.locationName}` : 'Incident' },
    report: { eyebrow: 'Citizen channel', title: 'Report an incident' },
    thresholds: { eyebrow: 'Configuration', title: 'Alert thresholds' },
  }[drawer] || { title: '' }

  return (
    <div className="min-h-full md:pl-[240px]">
      <div className="bg-fx" aria-hidden="true">
        <span className="bg-blob b1" /><span className="bg-blob b2" /><span className="bg-blob b3" />
        <span className="bg-stars" /><span className="bg-stars s2" />
        <span className="bg-grid" />
      </div>
      <Sidebar onSettings={() => setDrawer('thresholds')} />
      <div className="min-h-full flex flex-col">
      <TopBar paused={paused} now={now} onTogglePause={() => setPaused((p) => !p)} onReset={resetDemo} onReport={() => setDrawer('report')} onThresholds={() => setDrawer('thresholds')} />
      {/* On very wide screens the open drawer pushes the content instead of covering it */}
      <div className={`flex-1 w-full transition-[padding] duration-200 ${drawerVisible ? '2xl:pr-[500px]' : ''}`}>
        <Hero />

        <main className="w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-6 grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
          <section id="sec-map" className="panel relative overflow-hidden min-w-0 h-[380px] sm:h-[460px] lg:h-[620px] lg:col-span-8 scroll-mt-20" aria-label="Live threat map">
            <MapView incidents={active} selected={selected} onSelect={selectIncident} pickMode={pickMode} onMapClick={onMapClick} pickedPoint={pickedPoint} />
            <div className="pointer-events-none absolute top-4 right-4 z-[400] flex items-center gap-2 h-9 rounded-full bg-emerald-500/10 backdrop-blur-md border border-emerald-400/35 px-4 text-[13px] font-medium text-emerald-200 shadow-[0_0_20px_-6px_rgba(16,185,129,.6)]">
              <span className={`w-2 h-2 rounded-full ${paused ? 'bg-slate-500' : 'bg-emerald-400 live-dot'}`} />{paused ? 'Paused' : 'Live'}
            </div>
            {pickMode && (
              <div className="absolute top-16 left-1/2 -translate-x-1/2 z-[500] flex items-center gap-2 rounded-full btn-primary text-[12px] font-semibold px-4 py-2 shadow-lg whitespace-nowrap">
                <Crosshair className="w-4 h-4" />Click the map to set the location
                <button className="underline" onClick={() => { setPickMode(false); setDrawer('report') }}>Cancel</button>
              </div>
            )}
            <Legend selected={!!selected} />
          </section>

          <div className="min-w-0 lg:col-span-4 flex flex-col gap-4 sm:gap-5 lg:h-[620px]">
            <section id="sec-alerts" className="min-w-0 h-[560px] lg:h-auto lg:flex-1 lg:min-h-0 scroll-mt-20" aria-label="Alert feed">
              <AlertFeed incidents={incidents} selectedId={drawer === 'incident' ? selectedId : null} onSelect={selectIncident} onExport={exportCsv} now={now} />
            </section>
            <AiInsight incidents={active} onSelect={selectIncident} />
          </div>

          <div className="lg:col-span-12 min-w-0"><StatsBar stats={stats} incidents={active} /></div>

          <section id="sec-sources" className="min-w-0 h-[340px] lg:col-span-12 scroll-mt-20" aria-label="Incoming reports">
            <LiveFeed reports={reports} incidents={incidents} enabledSources={enabledSources} onToggleSource={toggleSource} paused={paused} onTogglePause={() => setPaused((p) => !p)} onSelect={selectIncident} flashId={flashId} now={now} />
          </section>
        </main>
      </div>

      <footer className="w-full px-4 sm:px-6 lg:px-8 py-5 text-[11px] text-slate-500 border-t border-ops-line flex flex-wrap gap-x-6 gap-y-1 justify-between">
        <span>Simulated data for demonstration · all state stored locally in your browser (localStorage)</span>
        <span>Basemap © Esri · map data © OpenStreetMap contributors</span>
      </footer>
      </div>

      <Drawer open={!!drawer && (drawer !== 'incident' || !!selected)} hidden={pickMode} onClose={closeDrawer} title={drawerMeta.title} eyebrow={drawerMeta.eyebrow} testId={`drawer-${drawer}`}>
        {drawer === 'incident' && selected && (
          <IncidentDetail key={selected.id} incident={selected} now={now} onStatus={updateStatus} onBroadcast={() => setBroadcastFor(selected.id)} broadcasts={broadcasts.filter((b) => b.incidentId === selected.id)} />
        )}
        {drawer === 'report' && (
          <div className="flex-1 min-h-0 overflow-y-auto scroll-thin">
            <CitizenForm onSubmit={submitCitizen} pickedPoint={pickedPoint} onPickOnMap={() => setPickMode(true)} pickMode={pickMode} />
          </div>
        )}
        {drawer === 'thresholds' && (
          <div className="flex-1 min-h-0 overflow-y-auto scroll-thin">
            <ThresholdSettings thresholds={thresholds} onChange={setThresholds} incidents={active} onReset={() => setThresholds(DEFAULT_THRESHOLDS)} />
          </div>
        )}
      </Drawer>

      {broadcastFor && selected && <BroadcastModal incident={selected} onClose={() => setBroadcastFor(null)} onSend={sendBroadcast} />}
      <Toasts toasts={toasts} />
    </div>
  )
}

const RISK = [['red', 'High'], ['orange', 'Moderate'], ['yellow', 'Low'], ['green', 'Normal']]

function Legend({ selected }) {
  return (
    <div className="absolute bottom-6 right-4 z-[400] rounded-2xl bg-[#0C1230]/75 backdrop-blur-md border border-ops-line-strong px-4 py-3 text-[12px] space-y-1.5 shadow-[0_0_24px_-8px_rgba(99,102,241,.6)]">
      <div className="text-[13px] font-semibold text-white mb-1">Risk Level</div>
      {RISK.map(([id, name]) => (
        <div key={id} className="flex items-center gap-2.5 text-slate-200"><span className="w-3.5 h-3.5 rounded-[4px]" style={{ background: LEVELS[id].color }} />{name}<span className="mono text-[10px] text-slate-500 ml-auto pl-2">≥{LEVELS[id].min}</span></div>
      ))}
      {selected && <div className="flex items-center gap-2.5 text-slate-200"><span className="w-3.5 h-3.5 rounded-full border-2 border-amber-400" />Targeted zone</div>}
    </div>
  )
}
