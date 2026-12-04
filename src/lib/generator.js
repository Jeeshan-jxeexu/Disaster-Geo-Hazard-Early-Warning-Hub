// Mock multi-source data engine. Simulates hazard "intensity" per hotspot that random-walks
// (with occasional escalation events) and emits readings from whichever sources can observe it.
import { HOTSPOTS, SOURCE_HAZARD_METRIC, METRICS } from './config.js'

let counter = 0
export function makeId(prefix = 'R') {
  counter = (counter + 1) % 1000
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${counter.toString().padStart(3, '0')}`
}

const rand = (a, b) => a + Math.random() * (b - a)
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)]
const clamp01 = (x) => Math.max(0, Math.min(1, x))

function roundFor(metric, v) {
  const step = METRICS[metric].step
  return Math.round(v / step) * step
}

export function valueFromIntensity(metric, intensity) {
  const [min, max] = METRICS[metric].range
  return +roundFor(metric, min + (max - min) * clamp01(intensity)).toFixed(2)
}

const CITIZEN_TEXT = {
  flood: ['Water entering homes, road submerged knee-deep', 'River overflowing near the ghat', 'Drains backing up, cars stuck', 'Embankment showing seepage'],
  earthquake: ['Strong shaking felt, people ran outside', 'Cracks in walls of old buildings', 'Mild tremor, utensils rattled', 'Glass windows broke at market'],
  storm: ['Very strong winds, trees uprooted', 'Power lines down on main road', 'Tin roofs blown off', 'Heavy rain and gusts, boats returning'],
  chemical: ['Strong pungent smell near factory gate', 'People coughing, eyes burning', 'White vapour cloud seen over plant', 'Alarm sirens heard from industrial estate'],
  landslide: ['Debris and boulders on highway', 'Cracks widening on slope behind houses', 'Mud flow blocked the road', 'Small rockfall near the bridge'],
}

export function citizenText(hazard) { return pick(CITIZEN_TEXT[hazard]) }

// intensity state per "hotspotIndex:hazard"
export function createIntensityState() {
  const state = {}
  HOTSPOTS.forEach((h, i) => h.hazards.forEach((hz) => { state[`${i}:${hz}`] = rand(0.1, 0.6) }))
  return state
}

function jitter(h) {
  // ~±4 km so related reports cluster but are not identical
  return { lat: +(h.lat + rand(-0.035, 0.035)).toFixed(4), lng: +(h.lng + rand(-0.035, 0.035)).toFixed(4) }
}

/** Generate one report. enabledSources: array of source ids currently online. */
export function generateReport(intensity, enabledSources, now = Date.now()) {
  // every hotspot slowly relaxes back toward a calm baseline
  for (const k in intensity) intensity[k] += (0.25 - intensity[k]) * 0.025
  for (let attempt = 0; attempt < 12; attempt++) {
    const hi = Math.floor(Math.random() * HOTSPOTS.length)
    const h = HOTSPOTS[hi]
    const hazard = pick(h.hazards)
    const key = `${hi}:${hazard}`
    // random walk + occasional escalation / de-escalation
    let it = intensity[key] ?? 0.4
    it += (0.25 - it) * 0.1 + rand(-0.08, 0.08) // mean-reverting drift
    if (Math.random() < 0.06) it += rand(0.25, 0.45) // escalation event
    if (Math.random() < 0.04) it -= rand(0.15, 0.3)
    intensity[key] = clamp01(it)

    const candidates = Object.keys(SOURCE_HAZARD_METRIC[hazard]).filter((s) => enabledSources.includes(s))
    if (!candidates.length) continue
    // citizens report less often than automated sensors
    const weighted = candidates.flatMap((s) => (s === 'citizen' ? [s] : [s, s, s]))
    const source = pick(weighted)
    const metric = SOURCE_HAZARD_METRIC[hazard][source]
    const noisy = clamp01(intensity[key] + rand(-0.08, 0.08))
    // ~4% of automated readings come from a malfunctioning sensor (stuck low or spiking)
    const faulty = source !== 'citizen' && Math.random() < 0.04
    const value = faulty
      ? (Math.random() < 0.5 ? METRICS[metric].range[0] : +(METRICS[metric].range[1] * 1.3).toFixed(1))
      : valueFromIntensity(metric, noisy)
    const report = {
      id: makeId('R'),
      source,
      hazard,
      ...jitter(h),
      value,
      unit: METRICS[metric].unit,
      timestamp: now,
      locationName: `${pick(h.subs)}, ${h.name}`,
    }
    if (source === 'citizen') report.description = citizenText(hazard)
    return report
  }
  return null
}

/** 15 realistic seed reports spread over the last ~25 minutes. */
export function seedReports(now = Date.now()) {
  const m = (min) => now - min * 60 * 1000
  const H = Object.fromEntries(HOTSPOTS.map((h) => [h.name.split(',')[0], h]))
  const at = (h, sub, dLat = 0, dLng = 0) => ({ lat: +(h.lat + dLat).toFixed(4), lng: +(h.lng + dLng).toFixed(4), locationName: `${sub}, ${h.name}` })
  let i = 0
  const r = (source, hazard, value, unit, minAgo, loc, extra = {}) => ({ id: `R-SEED${String(++i).padStart(2, '0')}`, source, hazard, value, unit, timestamp: m(minAgo), ...loc, ...extra })
  return [
    // Guwahati flood: multi-source -> high severity
    r('river', 'flood', 8.4, 'm', 24, at(H.Guwahati, 'Pandu Ghat', 0.01, -0.02)),
    r('weather', 'flood', 58, 'mm/h', 21, at(H.Guwahati, 'Maligaon', 0.005, -0.03)),
    r('satellite', 'flood', 38, '%', 14, at(H.Guwahati, 'Fancy Bazar', -0.004, 0.006)),
    r('citizen', 'flood', 4.5, '/5', 9, at(H.Guwahati, 'Fancy Bazar', -0.002, 0.004), { description: 'Water entering shops, knee-deep on main road' }),
    // Uttarkashi earthquake
    r('seismic', 'earthquake', 5.4, 'M', 18, at(H.Uttarkashi, 'Maneri', 0.01, 0.01)),
    r('citizen', 'earthquake', 3.5, '/5', 16, at(H.Uttarkashi, 'Gangori', -0.01, 0.02), { description: 'Strong shaking, cracks in old houses' }),
    // Vadodara chemical leak
    r('chemical', 'chemical', 72, 'ppm', 12, at(H.Vadodara, 'Nandesari GIDC', 0.12, -0.02)),
    r('chemical', 'chemical', 96, 'ppm', 6, at(H.Vadodara, 'Nandesari GIDC', 0.115, -0.015)),
    r('citizen', 'chemical', 4, '/5', 5, at(H.Vadodara, 'Nandesari GIDC', 0.118, -0.01), { description: 'Pungent smell, people coughing near plant gate' }),
    // Puri storm
    r('weather', 'storm', 98, 'km/h', 20, at(H.Puri, 'Swargadwar Beach', 0, 0.01)),
    r('satellite', 'storm', 112, 'km/h', 11, at(H.Puri, 'Penthakata', 0.01, 0.02)),
    // Joshimath landslide
    r('satellite', 'landslide', 22, 'mm', 22, at(H.Joshimath, 'Sunil Village', 0.005, 0)),
    r('weather', 'landslide', 28, 'mm/h', 8, at(H.Joshimath, 'Marwari', -0.01, 0.01)),
    // Mumbai flood (citizen only, low confidence)
    r('citizen', 'flood', 3, '/5', 7, at(H.Mumbai, 'Andheri Subway', 0.04, -0.03), { description: 'Subway waterlogged, traffic diverted' }),
    // Faulty river gauge at Guwahati stuck near zero: flagged "Suspect sensor" by the fusion engine
    r('river', 'flood', 1.2, 'm', 3, at(H.Guwahati, 'Uzan Bazar', 0.012, 0.01)),
  ]
}
