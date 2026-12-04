// Neighborhood zones used for geo-targeted warnings. Each monitored city's localities are
// placed at fixed, deterministic offsets (2.5-12.5 km) from the city centre, so a warning
// can target only the zones inside an incident's radius instead of the whole city.
import { HOTSPOTS } from './config.js'
import { haversineKm, CLUSTER_RADIUS_KM } from './fusion.js'

const RINGS_KM = [2.5, 5.5, 8.5, 12.5, 15.5]

export const ZONES = HOTSPOTS.flatMap((h, hi) =>
  h.subs.map((name, k) => {
    const d = RINGS_KM[k % RINGS_KM.length]
    const a = ((k * 137.5 + hi * 40) * Math.PI) / 180
    return {
      id: `Z${hi}-${k}`,
      name,
      city: h.name,
      lat: +(h.lat + (d / 111) * Math.sin(a)).toFixed(4),
      lng: +(h.lng + (d / (111 * Math.cos((h.lat * Math.PI) / 180))) * Math.cos(a)).toFixed(4),
    }
  }),
)

/** Zones inside the warning radius are targeted; zones a little further out are listed as excluded. */
export function zonesFor(incident, radiusKm = CLUSTER_RADIUS_KM) {
  const withDist = ZONES.map((z) => ({ ...z, km: +haversineKm(incident, z).toFixed(1) })).filter((z) => z.km <= radiusKm * 2.5)
  return {
    targeted: withDist.filter((z) => z.km <= radiusKm).sort((a, b) => a.km - b.km),
    excluded: withDist.filter((z) => z.km > radiusKm).sort((a, b) => a.km - b.km),
  }
}
