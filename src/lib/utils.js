import { HAZARDS, LEVELS, STATUSES, SOURCES } from './config.js'

const PREFIX = 'ewhub.v1.'
export function load(key, fallback) {
  try {
    const raw = localStorage.getItem(PREFIX + key)
    return raw == null ? fallback : JSON.parse(raw)
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try { localStorage.setItem(PREFIX + key, JSON.stringify(value)) } catch { /* quota / private mode */ }
}
export function clearAll() {
  Object.keys(localStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => localStorage.removeItem(k))
}

export function timeAgo(ts, now = Date.now()) {
  const s = Math.max(0, Math.round((now - ts) / 1000))
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  return `${h}h ago`
}
export const clock = (ts) => new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })

function csvCell(v) {
  const s = v == null ? '' : String(v)
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

export function incidentsToCsv(incidents) {
  const header = ['Incident ID', 'Hazard', 'Location', 'Latitude', 'Longitude', 'Severity', 'Alert Level', 'Status', 'Confirming Sources', 'Sources', 'Report Count', 'First Report', 'Last Update', 'Assigned Team']
  const rows = incidents.map((i) => [
    i.id, HAZARDS[i.hazard].label, i.locationName, i.lat.toFixed(4), i.lng.toFixed(4), i.severity, LEVELS[i.level].label,
    STATUSES[i.status].label, i.sources.length, i.sources.map((s) => SOURCES[s].label).join('; '), i.reports.length,
    new Date(i.firstTs).toISOString(), new Date(i.lastTs).toISOString(), i.team || '',
  ])
  return [header, ...rows].map((r) => r.map(csvCell).join(',')).join('\n')
}

export function downloadText(filename, text, mime = 'text/csv') {
  const blob = new Blob([text], { type: mime + ';charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

const ADVICE = {
  flood: ['Move to higher ground immediately; do not walk or drive through flood water.', 'Switch off electricity at the mains if water enters your home.', 'Keep drinking water, medicines and documents in a waterproof bag.'],
  earthquake: ['Expect aftershocks: Drop, Cover and Hold On.', 'Stay away from damaged buildings, walls and power lines.', 'Check for gas leaks; do not use open flames.'],
  storm: ['Stay indoors away from windows; secure loose objects.', 'Fishermen must not venture into the sea.', 'Keep phones charged and follow official updates.'],
  chemical: ['Stay indoors, close all doors, windows and ventilation.', 'Cover nose and mouth with a wet cloth if you smell gas.', 'Move upwind / away from the industrial area if instructed to evacuate.'],
  landslide: ['Evacuate slopes and areas below them; avoid valleys and stream beds.', 'Watch for cracks, tilting trees or sudden muddy water.', 'Do not travel on hill roads until cleared.'],
}

export function draftWarning(incident, tone = 'standard') {
  const hz = HAZARDS[incident.hazard]
  const lvl = LEVELS[incident.level]
  const time = new Date().toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
  if (tone === 'sms') {
    return `${lvl.label.toUpperCase()} ALERT: ${hz.label} near ${incident.locationName}. ${ADVICE[incident.hazard][0]} Helpline 112. -Disaster Mgmt Authority ${time}`
  }
  const lines = [
    `⚠️ ${lvl.label.toUpperCase()} ALERT — ${hz.label.toUpperCase()} WARNING`,
    `Area: ${incident.locationName} and surroundings (≈10 km radius)`,
    `Issued: ${time}  ·  Severity ${incident.severity}/100 (${lvl.meaning})`,
    `Confirmed by ${incident.sources.length} independent source${incident.sources.length > 1 ? 's' : ''}: ${incident.sources.map((s) => SOURCES[s].label).join(', ')}.`,
    '',
    'What you should do:',
    ...ADVICE[incident.hazard].map((a) => `• ${a}`),
    '',
    'Emergency helpline: 112  ·  Follow only official channels for updates.',
  ]
  return lines.join('\n')
}
