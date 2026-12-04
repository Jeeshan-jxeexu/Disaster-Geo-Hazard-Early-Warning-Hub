import { useMemo, useState } from 'react'
import { Search, Download, Filter } from 'lucide-react'
import { HAZARDS, HAZARD_IDS, LEVELS, LEVEL_IDS, SOURCES, SOURCE_IDS, CLOSED_STATUSES } from '../lib/config.js'
import { timeAgo } from '../lib/utils.js'
import { LevelBadge, StatusBadge, SourceChip } from './Badges.jsx'

const sel = 'bg-slate-800 border border-slate-700 rounded-md px-2 py-1 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-orange-500'

export default function AlertFeed({ incidents, selectedId, onSelect, onExport, now }) {
  const [q, setQ] = useState('')
  const [hazard, setHazard] = useState('all')
  const [level, setLevel] = useState('all')
  const [source, setSource] = useState('all')
  const [scope, setScope] = useState('active')
  const [sort, setSort] = useState('severity')

  const list = useMemo(() => {
    const ql = q.trim().toLowerCase()
    return incidents
      .filter((i) => (scope === 'all' ? true : scope === 'active' ? !CLOSED_STATUSES.includes(i.status) : CLOSED_STATUSES.includes(i.status)))
      .filter((i) => hazard === 'all' || i.hazard === hazard)
      .filter((i) => level === 'all' || i.level === level)
      .filter((i) => source === 'all' || i.sources.includes(source))
      .filter((i) => !ql || `${i.id} ${i.locationName} ${HAZARDS[i.hazard].label} ${i.reports.map((r) => r.description || '').join(' ')}`.toLowerCase().includes(ql))
      .sort((a, b) => (sort === 'severity' ? b.severity - a.severity || b.lastTs - a.lastTs : b.lastTs - a.lastTs))
  }, [incidents, q, hazard, level, source, scope, sort])

  const counts = useMemo(() => {
    const c = { red: 0, orange: 0, yellow: 0, green: 0 }
    incidents.forEach((i) => { if (!CLOSED_STATUSES.includes(i.status)) c[i.level]++ })
    return c
  }, [incidents])

  const filtered = q || hazard !== 'all' || level !== 'all' || source !== 'all'

  return (
    <div className="h-full flex flex-col rounded-xl border border-slate-800 bg-slate-900/60">
      <div className="p-3 border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-white flex items-center gap-2">Alert Feed <span className="text-xs text-slate-400 font-normal">({list.length})</span></h2>
          <button onClick={() => onExport(list)} disabled={!list.length} className="text-xs flex items-center gap-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-2 py-1 rounded-md" title="Export the listed incidents as CSV">
            <Download className="w-3.5 h-3.5" />CSV
          </button>
        </div>
        <div className="flex gap-1">
          {LEVEL_IDS.slice().reverse().map((l) => (
            <button key={l} onClick={() => setLevel(level === l ? 'all' : l)}
              className={`flex-1 rounded-md py-1 text-[11px] font-semibold ring-1 transition ${LEVELS[l].bg} ${LEVELS[l].text} ${level === l ? 'ring-2 ring-white/70' : LEVELS[l].ring}`}>
              {LEVELS[l].label} {counts[l]}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 absolute left-2 top-1/2 -translate-y-1/2 text-slate-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search location, ID, description…" aria-label="Search incidents"
            className="w-full bg-slate-800 border border-slate-700 rounded-md pl-7 pr-2 py-1.5 text-sm placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-orange-500" />
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <select className={sel} value={hazard} onChange={(e) => setHazard(e.target.value)} aria-label="Filter by hazard">
            <option value="all">All hazards</option>
            {HAZARD_IDS.map((h) => <option key={h} value={h}>{HAZARDS[h].emoji} {HAZARDS[h].label}</option>)}
          </select>
          <select className={sel} value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filter by source">
            <option value="all">All sources</option>
            {SOURCE_IDS.map((s) => <option key={s} value={s}>{SOURCES[s].label}</option>)}
          </select>
          <select className={sel} value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Filter by status">
            <option value="active">Open incidents</option>
            <option value="closed">Closed (resolved/false)</option>
            <option value="all">All statuses</option>
          </select>
          <select className={sel} value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="severity">Sort: severity</option>
            <option value="recent">Sort: most recent</option>
          </select>
        </div>
        {filtered && (
          <button onClick={() => { setQ(''); setHazard('all'); setLevel('all'); setSource('all') }} className="text-[11px] text-orange-300 hover:underline flex items-center gap-1"><Filter className="w-3 h-3" />Clear filters</button>
        )}
      </div>

      <ul className="flex-1 overflow-y-auto scroll-thin p-2 space-y-1.5">
        {list.length === 0 && <li className="text-center text-sm text-slate-500 py-10">No incidents match these filters.</li>}
        {list.map((i) => (
          <li key={i.id}>
            <button onClick={() => onSelect(i.id)}
              className={`w-full text-left rounded-lg border p-2.5 transition hover:bg-slate-800/70 ${selectedId === i.id ? 'border-orange-500 bg-slate-800/80' : 'border-slate-800 bg-slate-900'}`}
              style={{ borderLeft: `4px solid ${LEVELS[i.level].color}` }}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-white truncate">{HAZARDS[i.hazard].emoji} {HAZARDS[i.hazard].label}</div>
                  <div className="text-xs text-slate-400 truncate">{i.locationName}</div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-lg font-bold tabular-nums leading-none" style={{ color: LEVELS[i.level].color }}>{i.severity}</div>
                  <div className="text-[10px] text-slate-500">severity</div>
                </div>
              </div>
              <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                <LevelBadge level={i.level} />
                <StatusBadge status={i.status} />
                <span className="text-[11px] text-slate-400 ml-auto">{timeAgo(i.lastTs, now)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-1 flex-wrap">
                <span className={`text-[11px] ${i.sources.length > 1 ? 'text-emerald-300' : 'text-slate-400'}`}>✔ Confirmed by {i.sources.length} source{i.sources.length > 1 ? 's' : ''}</span>
                {i.sources.map((s) => <SourceChip key={s} source={s} />)}
                {i.citizenOnly && <span className="text-[10px] text-amber-300">· unverified</span>}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
