import { useMemo } from 'react'
import { Pause, Play } from 'lucide-react'
import { SOURCES, SOURCE_IDS, HAZARDS, LEVELS } from '../lib/config.js'
import { timeAgo } from '../lib/utils.js'

export default function LiveFeed({ reports, incidents, enabledSources, onToggleSource, paused, onTogglePause, onSelect, flashId, now }) {
  const recent = useMemo(() => reports.slice().sort((a, b) => b.timestamp - a.timestamp).slice(0, 40), [reports])
  // map report -> fused (scored) version + its incident
  const index = useMemo(() => {
    const m = {}
    incidents.forEach((inc) => inc.reports.forEach((r) => { m[r.id] = { r, inc } }))
    return m
  }, [incidents])
  const lastBySource = useMemo(() => {
    const m = {}
    reports.forEach((r) => { if (!m[r.source] || r.timestamp > m[r.source]) m[r.source] = r.timestamp })
    return m
  }, [reports])

  return (
    <div className="h-full flex flex-col rounded-xl border border-slate-800 bg-slate-900/60">
      <div className="px-3 py-2 border-b border-slate-800 flex items-center gap-2 flex-wrap">
        <h2 className="font-semibold text-white text-sm flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${paused ? 'bg-slate-500' : 'bg-emerald-400 animate-pulse'}`} />Incoming Reports
        </h2>
        <button onClick={onTogglePause} className="text-xs flex items-center gap-1 bg-slate-800 hover:bg-slate-700 px-2 py-1 rounded-md">
          {paused ? <Play className="w-3 h-3" /> : <Pause className="w-3 h-3" />}{paused ? 'Resume' : 'Pause'}
        </button>
        <div className="flex gap-1 flex-wrap ml-auto" aria-label="Source status (click to toggle)">
          {SOURCE_IDS.map((s) => {
            const on = enabledSources.includes(s)
            return (
              <button key={s} onClick={() => onToggleSource(s)} title={`${SOURCES[s].label} — ${on ? 'online' : 'OFFLINE'} (reliability ${SOURCES[s].reliability}). Last report ${lastBySource[s] ? timeAgo(lastBySource[s], now) : 'never'}. Click to ${on ? 'simulate outage' : 'restore'}.`}
                className={`text-[10px] font-bold px-1.5 py-0.5 rounded flex items-center gap-1 ring-1 transition ${on ? '' : 'opacity-50 line-through ring-red-500/50'}`}
                style={on ? { background: SOURCES[s].color + '22', color: SOURCES[s].color, boxShadow: 'none' } : { color: '#94a3b8' }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ background: on ? '#4ade80' : '#ef4444' }} />{SOURCES[s].short}
              </button>
            )
          })}
        </div>
      </div>
      <ul className="flex-1 overflow-y-auto scroll-thin divide-y divide-slate-800/70 text-xs font-mono">
        {recent.map((raw) => {
          const hit = index[raw.id]
          const r = hit?.r || raw
          return (
            <li key={raw.id}>
              <button onClick={() => hit && onSelect(hit.inc.id)} className={`w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-slate-800/60 ${raw.id === flashId ? 'slide-in bg-sky-500/5' : ''}`}>
                <span className="text-slate-500 w-14 shrink-0">{timeAgo(raw.timestamp, now)}</span>
                <span className="w-10 shrink-0 font-bold" style={{ color: SOURCES[raw.source].color }}>{SOURCES[raw.source].short}</span>
                <span className="shrink-0">{HAZARDS[raw.hazard].emoji}</span>
                <span className="text-slate-300 truncate flex-1">{raw.locationName}</span>
                <span className="text-slate-200 tabular-nums shrink-0">{raw.value} {raw.unit}</span>
                {r.level && <span className="w-1.5 h-4 rounded-sm shrink-0" style={{ background: LEVELS[r.level].color }} title={`Normalized score ${r.score}`} />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
