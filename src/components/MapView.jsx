import { useEffect, useMemo, useRef } from 'react'
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { HAZARDS, LEVELS, SOURCES, MAP_CENTER } from '../lib/config.js'
import { CLUSTER_RADIUS_KM } from '../lib/fusion.js'
import { zonesFor } from '../lib/zones.js'
import { StatusBadge, HazardIcon } from './Badges.jsx'

function ClickHandler({ onMapClick, pickMode }) {
  const map = useMap()
  useEffect(() => {
    map.getContainer().style.cursor = pickMode ? 'crosshair' : ''
  }, [pickMode, map])
  useMapEvents({ click: (e) => onMapClick(e.latlng) })
  return null
}

// Keep Leaflet's size in sync when the panel resizes (drawer push, responsive layout)
function AutoResize() {
  const map = useMap()
  useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(map.getContainer())
    return () => ro.disconnect()
  }, [map])
  return null
}

function FlyTo({ selected }) {
  const map = useMap()
  const id = selected?.id
  useEffect(() => {
    if (selected) map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 10), { duration: 0.8 })
    // only when selection changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, map])
  return null
}

export default function MapView({ incidents, selected, onSelect, pickMode, onMapClick, pickedPoint }) {
  const sorted = [...incidents].sort((a, b) => a.severity - b.severity) // draw red on top
  const zones = useMemo(() => (selected ? zonesFor(selected) : null), [selected])
  return (
    <MapContainer center={MAP_CENTER} zoom={5} minZoom={3} maxZoom={16} className="h-full w-full" worldCopyJump>
      {/* Esri Dark Gray Canvas: keyless dark basemap + label overlay (CARTO Dark Matter now requires an API key) */}
      <TileLayer
        className="tiles-night"
        attribution='Tiles &copy; <a href="https://www.esri.com">Esri</a> · HERE, Garmin, &copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}"
        maxZoom={16}
      />
      <TileLayer
        className="tiles-labels"
        url="https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}"
        maxZoom={16}
      />
      <AutoResize />
      <ClickHandler onMapClick={onMapClick} pickMode={pickMode} />
      <FlyTo selected={selected} />

      {selected && (
        <>
          {/* Geo-targeted warning zone = the incident radius */}
          <Circle center={[selected.lat, selected.lng]} radius={CLUSTER_RADIUS_KM * 1000}
            pathOptions={{ color: LEVELS[selected.level].color, weight: 1.5, dashArray: '6 6', fillColor: LEVELS[selected.level].color, fillOpacity: 0.08 }}>
            <Tooltip sticky>Warning zone · {CLUSTER_RADIUS_KM} km · {zones.targeted.length} neighborhoods targeted</Tooltip>
          </Circle>
          {zones.targeted.map((z) => (
            <CircleMarker key={z.id} center={[z.lat, z.lng]} radius={5} pathOptions={{ color: '#F59E0B', weight: 2, fillColor: '#0B0F17', fillOpacity: 1 }}>
              <Tooltip>{z.name} · {z.km} km · targeted</Tooltip>
            </CircleMarker>
          ))}
          {zones.excluded.map((z) => (
            <CircleMarker key={z.id} center={[z.lat, z.lng]} radius={4} pathOptions={{ color: '#475569', weight: 1.5, fillColor: '#0B0F17', fillOpacity: 1, dashArray: '2 2' }}>
              <Tooltip>{z.name} · {z.km} km · outside zone, not alerted</Tooltip>
            </CircleMarker>
          ))}
          {selected.reports.map((r) => (
            <CircleMarker key={r.id} center={[r.lat, r.lng]} radius={3}
              pathOptions={{ color: r.suspect ? '#F59E0B' : '#E2E8F0', fillColor: r.suspect ? '#F59E0B' : '#E2E8F0', fillOpacity: r.suspect ? 0.2 : 0.9, weight: 1, dashArray: r.suspect ? '2 2' : undefined }}>
              <Tooltip>{SOURCES[r.source].label}: {r.value} {r.unit}{r.suspect ? ' · suspect sensor' : ''}</Tooltip>
            </CircleMarker>
          ))}
        </>
      )}

      {sorted.map((i) => (
        <IncidentMarker key={i.id} incident={i} isSel={selected?.id === i.id} pickMode={pickMode} onSelect={onSelect} />
      ))}

      {pickedPoint && (
        <CircleMarker center={[pickedPoint.lat, pickedPoint.lng]} radius={8} pathOptions={{ color: '#F59E0B', weight: 3, fillOpacity: 0.25, dashArray: '3 3' }}>
          <Tooltip permanent direction="top">New citizen report</Tooltip>
        </CircleMarker>
      )}
    </MapContainer>
  )
}

// Keyed by incident id only, so an open popup survives live level changes.
// Leaflet applies `className` only at creation, so the Red pulse is toggled on the SVG path directly.
function IncidentMarker({ incident: i, isSel, pickMode, onSelect }) {
  const ref = useRef(null)
  const color = LEVELS[i.level].color
  useEffect(() => {
    const el = ref.current?.getElement?.()
    if (el) el.classList.toggle('pulse-red', i.level === 'red')
  }, [i.level])
  return (
    <CircleMarker ref={ref} center={[i.lat, i.lng]} radius={7 + i.severity / 9}
      pathOptions={{ color: isSel ? '#F8FAFC' : color, weight: isSel ? 3 : 2, fillColor: color, fillOpacity: 0.5 }}
      eventHandlers={{ click: () => !pickMode && onSelect(i.id) }}>
      <Popup>
        <div className="min-w-[220px] space-y-2">
          <div className="flex items-center gap-2.5">
            <HazardIcon hazard={i.hazard} level={i.level} />
            <div className="min-w-0">
              <div className="font-semibold text-[13px] text-white">{HAZARDS[i.hazard].label}</div>
              <div className="text-[11px] text-slate-400 truncate">{i.locationName}</div>
            </div>
          </div>
          <div className="flex items-center justify-between text-[12px]">
            <span style={{ color }} className="font-semibold">{LEVELS[i.level].label}</span>
            <span className="mono text-slate-200">{i.severity}<span className="text-slate-500">/100</span></span>
          </div>
          <div className="text-[11px] text-slate-400">Confirmed by <b className="text-slate-200">{i.sources.length}</b> source{i.sources.length > 1 ? 's' : ''} · {i.reports.length} reports</div>
          <StatusBadge status={i.status} />
          <button onClick={() => onSelect(i.id)} className="btn btn-primary w-full !h-8 !text-[12px]">Open details →</button>
        </div>
      </Popup>
    </CircleMarker>
  )
}
