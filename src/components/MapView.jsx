import { useEffect } from 'react'
import { MapContainer, TileLayer, CircleMarker, Circle, Popup, Tooltip, useMap, useMapEvents } from 'react-leaflet'
import { HAZARDS, LEVELS, SOURCES, MAP_CENTER } from '../lib/config.js'
import { CLUSTER_RADIUS_KM } from '../lib/fusion.js'
import { StatusBadge } from './Badges.jsx'

function ClickHandler({ onMapClick, pickMode }) {
  const map = useMap()
  useEffect(() => {
    map.getContainer().style.cursor = pickMode ? 'crosshair' : ''
  }, [pickMode, map])
  useMapEvents({ click: (e) => onMapClick(e.latlng) })
  return null
}

function FlyTo({ selected }) {
  const map = useMap()
  const id = selected?.id
  useEffect(() => {
    if (selected) map.flyTo([selected.lat, selected.lng], Math.max(map.getZoom(), 9), { duration: 0.8 })
    // only when selection changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, map])
  return null
}

export default function MapView({ incidents, selected, onSelect, pickMode, onMapClick, pickedPoint }) {
  const sorted = [...incidents].sort((a, b) => a.severity - b.severity) // draw red on top
  return (
    <MapContainer center={MAP_CENTER} zoom={5} minZoom={3} className="h-full w-full" worldCopyJump>
      <TileLayer className="dark-tiles" attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
      <ClickHandler onMapClick={onMapClick} pickMode={pickMode} />
      <FlyTo selected={selected} />

      {selected && (
        <>
          <Circle center={[selected.lat, selected.lng]} radius={CLUSTER_RADIUS_KM * 1000} pathOptions={{ color: LEVELS[selected.level].color, weight: 1, dashArray: '4 4', fillOpacity: 0.06 }} />
          {selected.reports.map((r) => (
            <CircleMarker key={r.id} center={[r.lat, r.lng]} radius={4} pathOptions={{ color: SOURCES[r.source].color, fillColor: SOURCES[r.source].color, fillOpacity: 0.9, weight: 1 }}>
              <Tooltip>{SOURCES[r.source].label}: {r.value} {r.unit}</Tooltip>
            </CircleMarker>
          ))}
        </>
      )}

      {sorted.map((i) => {
        const color = LEVELS[i.level].color
        const radius = 7 + i.severity / 9
        const isSel = selected?.id === i.id
        return (
          <CircleMarker key={i.id + i.level} center={[i.lat, i.lng]} radius={radius}
            className={i.level === 'red' ? 'pulse-red' : ''}
            pathOptions={{ color: isSel ? '#ffffff' : color, weight: isSel ? 3 : 2, fillColor: color, fillOpacity: 0.55 }}
            eventHandlers={{ click: () => !pickMode && onSelect(i.id) }}>
            <Popup>
              <div className="text-xs space-y-1 min-w-[190px]">
                <div className="font-bold text-sm">{HAZARDS[i.hazard].emoji} {HAZARDS[i.hazard].label}</div>
                <div className="text-slate-300">{i.locationName}</div>
                <div><span style={{ color }} className="font-semibold">{LEVELS[i.level].label} · severity {i.severity}/100</span></div>
                <div>Confirmed by <b>{i.sources.length}</b> source{i.sources.length > 1 ? 's' : ''} · {i.reports.length} reports</div>
                <div><StatusBadge status={i.status} /></div>
                <button onClick={() => onSelect(i.id)} className="mt-1 w-full bg-orange-600 hover:bg-orange-500 text-white rounded px-2 py-1 font-medium">Open details →</button>
              </div>
            </Popup>
          </CircleMarker>
        )
      })}

      {pickedPoint && (
        <CircleMarker center={[pickedPoint.lat, pickedPoint.lng]} radius={8} pathOptions={{ color: '#4ade80', weight: 3, fillOpacity: 0.3, dashArray: '3 3' }}>
          <Tooltip permanent direction="top">New citizen report</Tooltip>
        </CircleMarker>
      )}
    </MapContainer>
  )
}
