// Fusion & severity engine: normalize readings -> cluster into incidents -> score.
import { SOURCES, SOURCE_HAZARD_METRIC, LEVELS, CLOSED_STATUSES } from './config.js'

export const CLUSTER_RADIUS_KM = 10
export const CLUSTER_WINDOW_MIN = 30

export function haversineKm(a, b) {
  const R = 6371
  const toRad = (d) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

/**
 * Normalize a raw reading to a 0-100 hazard score using the metric's thresholds.
 * Piecewise linear: 0..yellow -> 0..35, yellow..orange -> 35..60, orange..red -> 60..80, beyond red -> 80..100.
 */
export function normalizeReading(value, t) {
  if (!t || !Number.isFinite(value)) return 0
  const { yellow: y, orange: o, red: r } = t
  let s
  if (value <= y) s = (Math.max(0, value) / y) * 35
  else if (value <= o) s = 35 + ((value - y) / (o - y || 1)) * 25
  else if (value <= r) s = 60 + ((value - o) / (o === r ? 1 : r - o)) * 20
  else s = 80 + Math.min(1, (value - r) / ((r - o || 1) * 1.5)) * 20
  return Math.max(0, Math.min(100, s))
}

export const LEVEL_RANK = { green: 0, yellow: 1, orange: 2, red: 3 }

// A sensor reading whose normalized score differs from the median of the other sensor
// readings in the same incident by more than this is flagged "suspect" and left out of scoring.
export const OUTLIER_DELTA = 45

export function levelFor(score) {
  if (score >= LEVELS.red.min) return 'red'
  if (score >= LEVELS.orange.min) return 'orange'
  if (score >= LEVELS.yellow.min) return 'yellow'
  return 'green'
}

export function metricFor(report) {
  return SOURCE_HAZARD_METRIC[report.hazard]?.[report.source] ?? 'citizenSeverity'
}

/**
 * Severity model (explainable):
 *  peak      = highest reliability-adjusted score among each source's LATEST reading (so incidents de-escalate)
 *  weighted  = reliability-weighted mean of every source's latest score
 *  base      = 0.6*peak + 0.4*weighted
 *  confidence= 0.55 + 0.45 * min(1, Σ reliability of distinct sources / 1.5)   (sensors count more than citizens)
 *  bonus     = +5 per extra confirming source (max +15)
 *  severity  = clamp(base*confidence + bonus, 0, 100)
 */
function scoreIncident(reports) {
  // latest report per source counts for the weighted mean; peak considers all
  const latestBySource = {}
  for (const r of reports) {
    if (!latestBySource[r.source] || r.timestamp > latestBySource[r.source].timestamp) latestBySource[r.source] = r
  }
  const distinct = Object.keys(latestBySource)
  const relOf = (s) => SOURCES[s]?.reliability ?? 0.5
  const latest = Object.values(latestBySource)
  const peakReport = latest.reduce((best, r) => (!best || r.score * (0.7 + 0.3 * relOf(r.source)) > best.score * (0.7 + 0.3 * relOf(best.source)) ? r : best), null)
  const peak = peakReport ? peakReport.score * (0.7 + 0.3 * relOf(peakReport.source)) : 0
  const relSum = distinct.reduce((a, s) => a + relOf(s), 0)
  const weighted = relSum ? distinct.reduce((a, s) => a + latestBySource[s].score * relOf(s), 0) / relSum : 0
  const base = 0.6 * peak + 0.4 * weighted
  const confidence = 0.55 + 0.45 * Math.min(1, relSum / 1.5)
  const bonus = Math.min(15, 5 * (distinct.length - 1))
  const severity = Math.round(Math.max(0, Math.min(100, base * confidence + bonus)))
  const sensorCount = distinct.filter((s) => s !== 'citizen').length
  return {
    severity,
    breakdown: { peak: Math.round(peak), weighted: Math.round(weighted), base: Math.round(base), confidence: +confidence.toFixed(2), bonus, relSum: +relSum.toFixed(2) },
    sources: distinct,
    sensorCount,
    citizenOnly: sensorCount === 0,
  }
}

/**
 * Group reports into incidents. Same hazard, within CLUSTER_RADIUS_KM of the incident centroid
 * and within CLUSTER_WINDOW_MIN of its latest report. A report that arrives after an incident was
 * closed (resolved / false alarm) starts a new incident instead.
 * Incident id = id of its first report (stable across recomputation).
 */
export function fuseReports(reports, thresholds, statusMap = {}) {
  const sorted = [...reports].sort((a, b) => a.timestamp - b.timestamp || (a.id < b.id ? -1 : 1))
  const windowMs = CLUSTER_WINDOW_MIN * 60 * 1000
  const clusters = []

  for (const raw of sorted) {
    const metric = metricFor(raw)
    const score = normalizeReading(raw.value, thresholds[metric])
    const r = { ...raw, metric, score: Math.round(score), level: levelFor(score) }
    let best = null
    let bestDist = Infinity
    for (const c of clusters) {
      if (c.hazard !== r.hazard) continue
      if (r.timestamp - c.lastTs > windowMs) continue
      const st = statusMap[c.id]
      if (st && CLOSED_STATUSES.includes(st.status) && r.timestamp > st.updatedAt) continue
      const d = haversineKm(c, r)
      if (d <= CLUSTER_RADIUS_KM && d < bestDist) { best = c; bestDist = d }
    }
    if (best) {
      best.reports.push(r)
      const n = best.reports.length
      best.lat += (r.lat - best.lat) / n
      best.lng += (r.lng - best.lng) / n
      best.lastTs = Math.max(best.lastTs, r.timestamp)
    } else {
      clusters.push({ id: 'INC-' + r.id.replace(/^R-/, ''), hazard: r.hazard, lat: r.lat, lng: r.lng, firstTs: r.timestamp, lastTs: r.timestamp, reports: [r] })
    }
  }

  return clusters.map((c) => {
    flagSuspectSensors(c.reports)
    const trusted = (list) => (list.some((r) => !r.suspect) ? list.filter((r) => !r.suspect) : list)
    const s = scoreIncident(trusted(c.reports))
    const level = levelFor(s.severity)
    const st = statusMap[c.id]
    // Auto-escalation rule: if the newest report (typically a new confirming source) pushed the
    // incident up at least one alert level, flag it as escalated so operators notice the change.
    let escalated = false
    let escalatedFrom = null
    if (c.reports.length > 1) {
      const prevLevel = levelFor(scoreIncident(trusted(c.reports.slice(0, -1))).severity)
      if (LEVEL_RANK[level] > LEVEL_RANK[prevLevel]) { escalated = true; escalatedFrom = prevLevel }
    }
    // Name after the most common location among its reports
    const counts = {}
    c.reports.forEach((r) => { counts[r.locationName] = (counts[r.locationName] || 0) + 1 })
    const locationName = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0]
    return {
      ...c,
      ...s,
      level,
      duplicatesMerged: c.reports.length - 1,
      suspectCount: c.reports.filter((r) => r.suspect).length,
      escalated,
      escalatedFrom,
      locationName,
      status: st?.status ?? 'new',
      history: st?.history ?? [],
      team: st?.team,
      reports: [...c.reports].sort((a, b) => b.timestamp - a.timestamp),
    }
  })
}

/**
 * Faulty-sensor detection: compare each sensor reading with the median score of the other
 * sensor readings in the same incident (needs at least 2 to compare against). Citizen reports
 * are never flagged; they are already down-weighted by reliability.
 */
function flagSuspectSensors(reports) {
  const sensors = reports.filter((r) => r.source !== 'citizen')
  for (const r of sensors) {
    const others = sensors.filter((o) => o !== r).map((o) => o.score).sort((a, b) => a - b)
    if (others.length < 2) continue
    const mid = others.length / 2
    const median = others.length % 2 ? others[Math.floor(mid)] : (others[mid - 1] + others[mid]) / 2
    if (Math.abs(r.score - median) > OUTLIER_DELTA) {
      r.suspect = true
      r.suspectReason = `Reads ${r.score} vs median ${Math.round(median)} of ${others.length} nearby sensors`
    }
  }
}
