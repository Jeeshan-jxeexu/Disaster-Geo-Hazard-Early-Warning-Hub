import { useEffect, useState } from 'react'
import { MapPin, Crosshair, Send, LocateFixed } from 'lucide-react'
import { HAZARDS, HAZARD_IDS, HOTSPOTS } from '../lib/config.js'
import { makeId } from '../lib/generator.js'

const empty = { reporter: '', locationName: '', lat: '', lng: '', hazard: '', severity: 3, description: '' }
const SEV_LABEL = { 1: 'Minor', 2: 'Moderate', 3: 'Serious', 4: 'Severe', 5: 'Catastrophic' }

export function validate(f) {
  const e = {}
  if (f.locationName.trim().length < 3) e.locationName = 'Enter a location name (at least 3 characters).'
  const lat = parseFloat(f.lat), lng = parseFloat(f.lng)
  if (f.lat === '' || !Number.isFinite(lat) || lat < -90 || lat > 90) e.lat = 'Latitude must be a number between -90 and 90.'
  if (f.lng === '' || !Number.isFinite(lng) || lng < -180 || lng > 180) e.lng = 'Longitude must be a number between -180 and 180.'
  if (!HAZARD_IDS.includes(f.hazard)) e.hazard = 'Select the hazard type.'
  const d = f.description.trim()
  if (d.length < 10) e.description = 'Describe what you see (at least 10 characters).'
  else if (d.length > 300) e.description = 'Keep the description under 300 characters.'
  return e
}

export default function CitizenForm({ onSubmit, pickedPoint, onPickOnMap, pickMode }) {
  const [f, setF] = useState(empty)
  const [touched, setTouched] = useState({})
  const [submitted, setSubmitted] = useState(false)
  const [geoMsg, setGeoMsg] = useState('')

  useEffect(() => {
    if (pickedPoint) setF((p) => ({ ...p, lat: String(pickedPoint.lat), lng: String(pickedPoint.lng) }))
  }, [pickedPoint])

  const errors = validate(f)
  const show = (k) => (submitted || touched[k]) && errors[k]
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }))
  const blur = (k) => () => setTouched((t) => ({ ...t, [k]: true }))

  const fillHotspot = (name) => {
    const h = HOTSPOTS.find((x) => x.name === name)
    if (h) setF((p) => ({ ...p, locationName: h.name, lat: String(h.lat), lng: String(h.lng), hazard: p.hazard || h.hazards[0] }))
  }

  const useGps = () => {
    if (!navigator.geolocation) return setGeoMsg('Geolocation not supported by this browser.')
    setGeoMsg('Locating…')
    navigator.geolocation.getCurrentPosition(
      (pos) => { setF((p) => ({ ...p, lat: pos.coords.latitude.toFixed(4), lng: pos.coords.longitude.toFixed(4) })); setGeoMsg('Location set from GPS.') },
      () => setGeoMsg('Could not get your location — pick it on the map instead.'),
      { timeout: 8000 },
    )
  }

  const submit = (e) => {
    e.preventDefault()
    setSubmitted(true)
    if (Object.keys(errors).length) return
    onSubmit({
      id: makeId('R'),
      source: 'citizen',
      hazard: f.hazard,
      lat: +parseFloat(f.lat).toFixed(4),
      lng: +parseFloat(f.lng).toFixed(4),
      value: Number(f.severity),
      unit: '/5',
      timestamp: Date.now(),
      locationName: f.locationName.trim(),
      description: f.description.trim(),
      reporter: f.reporter.trim() || 'Anonymous citizen',
    })
    setF(empty)
    setTouched({})
    setSubmitted(false)
    setGeoMsg('')
  }

  const input = (k) => `w-full bg-slate-800 border rounded-md px-2.5 py-1.5 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-1 ${show(k) ? 'border-red-500 focus:ring-red-500' : 'border-slate-700 focus:ring-orange-500'}`
  const Err = ({ k }) => (show(k) ? <p className="text-[11px] text-red-400 mt-0.5" role="alert">{errors[k]}</p> : null)

  return (
    <form onSubmit={submit} noValidate className="space-y-3 text-sm">
      <div>
        <h3 className="font-semibold text-white">Report a hazard</h3>
        <p className="text-xs text-slate-400">Your report is fused with nearby sensor data instantly. Citizen reports carry lower weight (0.4) until a sensor confirms them.</p>
      </div>

      <div>
        <label className="text-xs text-slate-400">Your name (optional)</label>
        <input className={input('reporter')} value={f.reporter} onChange={set('reporter')} placeholder="Anonymous" maxLength={60} />
      </div>

      <div>
        <label className="text-xs text-slate-400" htmlFor="loc">Location name *</label>
        <input id="loc" className={input('locationName')} value={f.locationName} onChange={set('locationName')} onBlur={blur('locationName')} placeholder="e.g. Pandu Ghat, Guwahati" />
        <Err k="locationName" />
        <select className="mt-1.5 w-full bg-slate-800 border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-300" value="" onChange={(e) => fillHotspot(e.target.value)} aria-label="Quick-fill a monitored location">
          <option value="">Quick-fill a monitored location…</option>
          {HOTSPOTS.map((h) => <option key={h.name} value={h.name}>{h.name}</option>)}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="text-xs text-slate-400" htmlFor="lat">Latitude *</label>
          <input id="lat" inputMode="decimal" className={input('lat')} value={f.lat} onChange={set('lat')} onBlur={blur('lat')} placeholder="26.1445" />
          <Err k="lat" />
        </div>
        <div>
          <label className="text-xs text-slate-400" htmlFor="lng">Longitude *</label>
          <input id="lng" inputMode="decimal" className={input('lng')} value={f.lng} onChange={set('lng')} onBlur={blur('lng')} placeholder="91.7362" />
          <Err k="lng" />
        </div>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={onPickOnMap} className={`flex-1 text-xs rounded-md px-2 py-1.5 flex items-center justify-center gap-1 ${pickMode ? 'bg-emerald-700 text-white' : 'bg-slate-800 hover:bg-slate-700'}`}>
          <Crosshair className="w-3.5 h-3.5" />{pickMode ? 'Click the map…' : 'Pick on map'}
        </button>
        <button type="button" onClick={useGps} className="flex-1 text-xs rounded-md px-2 py-1.5 bg-slate-800 hover:bg-slate-700 flex items-center justify-center gap-1">
          <LocateFixed className="w-3.5 h-3.5" />Use my GPS
        </button>
      </div>
      {geoMsg && <p className="text-[11px] text-slate-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{geoMsg}</p>}

      <div>
        <label className="text-xs text-slate-400">Hazard type *</label>
        <div className="grid grid-cols-3 gap-1.5 mt-1" role="radiogroup" aria-label="Hazard type">
          {HAZARD_IDS.map((h) => (
            <button type="button" key={h} role="radio" aria-checked={f.hazard === h} onClick={() => { setF((p) => ({ ...p, hazard: h })); setTouched((t) => ({ ...t, hazard: true })) }}
              className={`rounded-md px-1.5 py-1.5 text-xs border transition ${f.hazard === h ? 'border-orange-500 bg-orange-500/15 text-white' : show('hazard') ? 'border-red-500/60 bg-slate-800' : 'border-slate-700 bg-slate-800 hover:bg-slate-700'}`}>
              {HAZARDS[h].emoji} {HAZARDS[h].label}
            </button>
          ))}
        </div>
        <Err k="hazard" />
      </div>

      <div>
        <label className="text-xs text-slate-400 flex justify-between"><span>How severe is it?</span><span className="text-slate-200">{f.severity} – {SEV_LABEL[Math.round(f.severity)]}</span></label>
        <input type="range" min="1" max="5" step="1" value={f.severity} onChange={set('severity')} className="w-full accent-orange-500" />
      </div>

      <div>
        <label className="text-xs text-slate-400 flex justify-between" htmlFor="desc"><span>Description *</span><span>{f.description.length}/300</span></label>
        <textarea id="desc" rows={3} className={input('description')} value={f.description} onChange={set('description')} onBlur={blur('description')} placeholder="What do you see? Water level, damage, smell, people affected…" />
        <Err k="description" />
      </div>

      <button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-md py-2 flex items-center justify-center gap-2">
        <Send className="w-4 h-4" />Submit report
      </button>
      {submitted && Object.keys(errors).length > 0 && <p className="text-xs text-red-400 text-center">Please fix {Object.keys(errors).length} field(s) above.</p>}
    </form>
  )
}
