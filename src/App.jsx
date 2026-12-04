import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { DEFAULT_THRESHOLDS, SOURCE_IDS, CLOSED_STATUSES, HAZARDS, LEVELS } from './lib/config.js'
import { fuseReports } from './lib/fusion.js'
import { createIntensityState, generateReport, seedReports } from './lib/generator.js'
import { load, save, clearAll, incidentsToCsv, downloadText } from './lib/utils.js'
import Header from './components/Header.jsx'
import StatsBar from './components/StatsBar.jsx'
import MapView from './components/MapView.jsx'
import AlertFeed from './components/AlertFeed.jsx'
import LiveFeed from './components/LiveFeed.jsx'
import IncidentDetail from './components/IncidentDetail.jsx'
import CitizenForm from './components/CitizenForm.jsx'
import ThresholdSettings from './components/ThresholdSettings.jsx'
import BroadcastModal from './components/BroadcastModal.jsx'
import Toasts from './components/Toasts.jsx'

const MAX_REPORTS = 600

export default function App() {
  const [reports, setReports] = useState(() => load('reports', null) ?? seedReports())
  const [thresholds, setThresholds] = useState(() => ({ ...DEFAULT_THRESHOLDS, ...load('thresholds', {}) }))
  const [statusMap, setStatusMap] = useState(() => load('statuses', {}))
  const [enabledSources, setEnabledSources] = useState(() => load('sources', SOURCE_IDS))
  const [paused, setPaused] = useState(() => load('paused', false))
  const [broadcasts, setBroadcasts] = useState(() => load('broadcasts', []))
  const [selectedId, setSelectedId] = useState(() => new URLSearchParams(location.search).get('incident'))
  const [tab, setTab] = useState(() => new URLSearchParams(location.search).get('tab') || 'incident')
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

  // Clock tick for "x s ago" and reports/min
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

  // Toast when an active incident newly escalates to Red
  const prevLevels = useRef(null)
  useEffect(() => {
    const map = Object.fromEntries(active.map((i) => [i.id, i.level]))
    if (prevLevels.current) {
      active.forEach((i) => {
        if (i.level === 'red' && prevLevels.current[i.id] !== 'red') toast(`🔴 RED ALERT: ${HAZARDS[i.hazard].label} — ${i.locationName} (severity ${i.severity})`, 'red')
      })
    }
    prevLevels.current = map
  }, [active, toast])

  const stats = useMemo(() => {
    const perMin = reports.filter((r) => now - r.timestamp <= 60000).length
    return {
      active: active.length,
      red: active.filter((i) => i.level === 'red').length,
      orange: active.filter((i) => i.level === 'orange').length,
      perMin,
      sourcesOnline: enabledSources.length,
      sourcesTotal: SOURCE_IDS.length,
      totalReports: reports.length,
    }
  }, [active, reports, now, enabledSources])

  const selectIncident = useCallback((id) => {
    setSelectedId(id)
    setTab('incident')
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
      setTab('incident')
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

  const sendBroadcast = useCallback((incident, text, channels) => {
    const entry = { id: 'BC-' + Date.now().toString(36).toUpperCase(), incidentId: incident.id, ts: Date.now(), text, channels, level: incident.level }
    setBroadcasts((b) => [entry, ...b].slice(0, 50))
    updateStatus(incident, incident.status, `Public warning broadcast via ${channels.join(', ')}`)
    setBroadcastFor(null)
  }, [updateStatus])

  const resetDemo = useCallback(() => {
    if (!confirm('Reset all reports, statuses, thresholds and settings to the demo defaults?')) return
    clearAll()
    intensityRef.current = createIntensityState()
    setReports(seedReports())
    setThresholds(DEFAULT_THRESHOLDS)
    setStatusMap({})
    setEnabledSources(SOURCE_IDS)
    setBroadcasts([])
    setSelectedId(null)
    setPaused(false)
    toast('Demo reset to seed data', 'ok')
  }, [toast])

  const onMapClick = useCallback((latlng) => {
    if (!pickMode) return
    setPickedPoint({ lat: +latlng.lat.toFixed(4), lng: +latlng.lng.toFixed(4) })
    setPickMode(false)
    setTab('report')
  }, [pickMode])

  const toggleSource = (id) => setEnabledSources((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]))

  return (
    <div className="min-h-full bg-slate-950 text-slate-200 flex flex-col">
      <Header paused={paused} onTogglePause={() => setPaused((p) => !p)} onReset={resetDemo} onReport={() => setTab('report')} />
      <StatsBar stats={stats} />

      <main className="flex-1 grid gap-3 p-3 lg:grid-cols-12 min-h-0">
        <section className="lg:col-span-3 min-h-[420px] lg:h-[calc(100vh-230px)] lg:min-h-[560px]">
          <AlertFeed incidents={incidents} selectedId={selectedId} onSelect={selectIncident} onExport={exportCsv} now={now} />
        </section>

        <section className="lg:col-span-5 flex flex-col gap-3 lg:h-[calc(100vh-230px)] lg:min-h-[560px]">
          <div className="relative flex-[3] min-h-[340px] rounded-xl overflow-hidden border border-slate-800">
            <MapView incidents={active} selected={selected} onSelect={selectIncident} pickMode={pickMode} onMapClick={onMapClick} pickedPoint={pickedPoint} />
            {pickMode && (
              <div className="absolute top-2 left-1/2 -translate-x-1/2 z-[500] bg-emerald-600 text-white text-sm px-3 py-1.5 rounded-full shadow-lg">
                Click on the map to set the report location · <button className="underline" onClick={() => setPickMode(false)}>cancel</button>
              </div>
            )}
            <Legend />
          </div>
          <div className="flex-[2] min-h-[220px]">
            <LiveFeed reports={reports} incidents={incidents} enabledSources={enabledSources} onToggleSource={toggleSource} paused={paused} onTogglePause={() => setPaused((p) => !p)} onSelect={selectIncident} flashId={flashId} now={now} />
          </div>
        </section>

        <section className="lg:col-span-4 flex flex-col rounded-xl border border-slate-800 bg-slate-900/60 min-h-[480px] lg:h-[calc(100vh-230px)] lg:min-h-[560px]">
          <div className="flex border-b border-slate-800 text-sm" role="tablist">
            {[['incident', 'Incident Detail'], ['report', 'Citizen Report'], ['thresholds', 'Thresholds']].map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                className={`flex-1 px-3 py-2.5 font-medium transition ${tab === id ? 'text-white border-b-2 border-orange-500 bg-slate-800/50' : 'text-slate-400 hover:text-slate-200'}`}>
                {label}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-y-auto scroll-thin p-4">
            {tab === 'incident' && (
              <IncidentDetail incident={selected} now={now} onStatus={updateStatus} onBroadcast={() => setBroadcastFor(selected?.id)} broadcasts={broadcasts.filter((b) => b.incidentId === selected?.id)} topIncidents={active.slice().sort((a, b) => b.severity - a.severity).slice(0, 3)} onSelect={selectIncident} />
            )}
            {tab === 'report' && (
              <CitizenForm onSubmit={submitCitizen} pickedPoint={pickedPoint} onPickOnMap={() => setPickMode(true)} pickMode={pickMode} />
            )}
            {tab === 'thresholds' && (
              <ThresholdSettings thresholds={thresholds} onChange={setThresholds} incidents={active} onReset={() => setThresholds(DEFAULT_THRESHOLDS)} />
            )}
          </div>
        </section>
      </main>

      <footer className="px-4 py-3 text-xs text-slate-500 border-t border-slate-900 flex flex-wrap gap-x-4 gap-y-1 justify-between">
        <span>Simulated data for demonstration · all state stored locally in your browser (localStorage)</span>
        <span>Map © OpenStreetMap contributors</span>
      </footer>

      {broadcastFor && selected && <BroadcastModal incident={selected} onClose={() => setBroadcastFor(null)} onSend={sendBroadcast} />}
      <Toasts toasts={toasts} />
    </div>
  )
}

function Legend() {
  return (
    <div className="absolute bottom-2 left-2 z-[400] bg-slate-900/90 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] flex gap-3">
      {Object.values(LEVELS).map((l) => (
        <span key={l.id} className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full" style={{ background: l.color }} />{l.label} ≥{l.min}</span>
      ))}
    </div>
  )
}
