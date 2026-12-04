import { useMemo } from 'react'
import { Pause, Play, TriangleAlert } from 'lucide-react'
import { SOURCES, SOURCE_IDS, HAZARDS, LEVELS } from '../lib/config.js'
import { timeAgo } from '../lib/utils.js'
import { SOURCE_ICON, HAZARD_ICON, ICON_STROKE } from './icons.js'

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
    <div className="panel h-full flex flex-col min-h-0">
      <div className="px-4 sm:px-5 py-3.5 border-b border-ops-line flex items-center gap-3 flex-wrap">
        <h2 className="flex items-center gap-2">
          <span className={`w-1.5 h-1.5 rounded-full ${paused ? 'bg-slate-500' : 'bg-amber-signal live-dot'}`} />
          <span className="label !text-slate-300">Incoming Reports</span>
        </h2>
        <button onClick={onTogglePause} aria-label={paused ? 'Resume incoming report stream' : 'Pause incoming report stream'} className="btn btn-ghost !h-7 !px-2.5 !text-[11px]">
          {paused ? <Play className="w-3 h-3" strokeWidth={ICON_STROKE} /> : <Pause className="w-3 h-3" strokeWidth={ICON_STROKE} />}{paused ? 'Resume' : 'Pause'}
        </button>
        <div className="flex gap-1.5 flex-wrap sm:ml-auto" role="group" aria-label="Source status and credibility (click to toggle)">
          {SOURCE_IDS.map((s) => {
            const on = enabledSources.includes(s)
            const Icon = SOURCE_ICON[s]
            return (
              <button key={s} onClick={() => onToggleSource(s)} aria-pressed={on}
                aria-label={`${SOURCES[s].label}, credibility ${Math.round(SOURCES[s].reliability * 100)}%: ${on ? 'online, click to simulate outage' : 'offline, click to restore'}`}
                title={`${SOURCES[s].label} — ${on ? 'online' : 'OFFLINE'} · credibility ${Math.round(SOURCES[s].reliability * 100)}% · last report ${lastBySource[s] ? timeAgo(lastBySource[s], now) : 'never'}. Click to ${on ? 'simulate outage' : 'restore'}.`}
                className={`chip-btn chip transition-all duration-150 ring-1 ring-inset ${on ? 'bg-slate-800/80 text-slate-200 ring-slate-700 hover:ring-slate-500' : 'bg-transparent text-slate-500 ring-slate-800 line-through'}`}>
                <span className={`w-1.5 h-1.5 rounded-full ${on ? 'bg-slate-200' : 'bg-slate-600'}`} />
                <Icon className="w-3 h-3" strokeWidth={ICON_STROKE} />{SOURCES[s].short}
                <span className="mono font-medium text-slate-400">{Math.round(SOURCES[s].reliability * 100)}%</span>
              </button>
            )
          })}
        </div>
      </div>
      <ul className="flex-1 min-h-0 overflow-y-auto scroll-thin text-[12px]">
        {recent.length === 0 && <li className="text-center text-slate-500 py-10">Waiting for the first report…</li>}
        {recent.map((raw) => {
          const hit = index[raw.id]
          const r = hit?.r || raw
          const SIcon = SOURCE_ICON[raw.source]
          const HIcon = HAZARD_ICON[raw.hazard]
          return (
            <li key={raw.id} className="border-b border-ops-line/60 last:border-0">
              <button data-testid="report-row" onClick={() => hit && onSelect(hit.inc.id)}
                aria-label={`${SOURCES[raw.source].label} report: ${HAZARDS[raw.hazard].label} at ${raw.locationName}, ${raw.value} ${raw.unit}${r.suspect ? ', suspect sensor' : ''}`}
                className={`w-full text-left px-4 sm:px-5 py-2 flex items-center gap-3 transition-colors duration-150 hover:bg-ops-raised ${raw.id === flashId ? 'slide-in bg-amber-signal/[.04]' : ''}`}>
                <span className="mono text-[11px] text-slate-500 w-14 shrink-0">{timeAgo(raw.timestamp, now)}</span>
                <span className="w-14 shrink-0 flex items-center gap-1.5 text-slate-300 font-semibold text-[11px]"><SIcon className="w-3.5 h-3.5 text-slate-400" strokeWidth={ICON_STROKE} />{SOURCES[raw.source].short}</span>
                <HIcon className="w-3.5 h-3.5 text-slate-500 shrink-0" strokeWidth={ICON_STROKE} aria-label={HAZARDS[raw.hazard].label} />
                <span className="text-slate-300 truncate flex-1 min-w-0">{raw.locationName}</span>
                {r.suspect && <span className="chip !h-5 bg-amber-500/10 text-amber-300 shrink-0" title={r.suspectReason}><TriangleAlert className="w-3 h-3" strokeWidth={ICON_STROKE} /><span className="hidden sm:inline">Suspect</span></span>}
                <span className="mono text-slate-100 shrink-0">{raw.value} <span className="text-slate-500">{raw.unit}</span></span>
                {r.level && <span className="w-1 h-4 rounded-full shrink-0" style={{ background: LEVELS[r.level].color, opacity: r.suspect ? 0.3 : 1 }} title={`Normalized score ${r.score}`} />}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
