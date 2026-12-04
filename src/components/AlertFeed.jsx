import { useMemo, useState } from 'react'
import { Search, Download, FunnelX, TriangleAlert, Bell, ArrowRight } from 'lucide-react'
import { HAZARDS, HAZARD_IDS, LEVELS, LEVEL_IDS, SOURCES, SOURCE_IDS, CLOSED_STATUSES } from '../lib/config.js'
import { timeAgo } from '../lib/utils.js'
import { StatusBadge, SourceChip, EscalatedBadge, HazardIcon, ConfirmedChip, DuplicatesChip } from './Badges.jsx'
import { ICON_STROKE } from './icons.js'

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
    <div className="panel h-full flex flex-col min-h-0">
      <div className="p-4 sm:p-5 border-b border-ops-line space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2.5 text-[17px] font-semibold text-white"><Bell className="w-5 h-5 text-indigo-300" strokeWidth={ICON_STROKE} />Active Alerts <span className="tabular-nums">({list.length})</span></h2>
          <div className="flex items-center gap-1">
            <button onClick={() => onExport(list)} disabled={!list.length} className="btn btn-ghost !h-8 !px-2.5 !text-[12px] !rounded-full" title="Export the listed incidents as CSV" aria-label="Export listed incidents as CSV">
              <Download className="w-3.5 h-3.5" strokeWidth={ICON_STROKE} />CSV
            </button>
            <button onClick={() => { setQ(''); setHazard('all'); setLevel('all'); setSource('all'); setScope('active') }} className="h-8 px-2 text-[13px] text-slate-300 hover:text-white transition-colors duration-200 inline-flex items-center gap-1.5" aria-label="View all open alerts">
              View All<ArrowRight className="w-4 h-4" strokeWidth={ICON_STROKE} />
            </button>
          </div>
        </div>
        <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Filter by alert level">
          {LEVEL_IDS.slice().reverse().map((l) => {
            const on = level === l
            const c = LEVELS[l].color
            return (
              <button key={l} onClick={() => setLevel(on ? 'all' : l)} aria-pressed={on} title={`Show only ${LEVELS[l].label} incidents`}
                className="chip-btn h-8 rounded-lg text-[11px] font-semibold transition-all duration-150 flex items-center justify-center gap-1.5"
                style={{ background: on ? c + '33' : c + '12', color: c, boxShadow: `inset 0 0 0 1px ${on ? c : c + '40'}` }}>
                {LEVELS[l].label} <span className="mono">{counts[l]}</span>
              </button>
            )
          })}
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" strokeWidth={ICON_STROKE} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search location, ID, description…" aria-label="Search incidents" className="field !pl-9" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select className="field !py-1.5 !text-[12px]" value={hazard} onChange={(e) => setHazard(e.target.value)} aria-label="Filter by hazard">
            <option value="all">All hazards</option>
            {HAZARD_IDS.map((h) => <option key={h} value={h}>{HAZARDS[h].label}</option>)}
          </select>
          <select className="field !py-1.5 !text-[12px]" value={source} onChange={(e) => setSource(e.target.value)} aria-label="Filter by source">
            <option value="all">All sources</option>
            {SOURCE_IDS.map((s) => <option key={s} value={s}>{SOURCES[s].label}</option>)}
          </select>
          <select className="field !py-1.5 !text-[12px]" value={scope} onChange={(e) => setScope(e.target.value)} aria-label="Filter by status">
            <option value="active">Open incidents</option>
            <option value="closed">Closed (resolved/false)</option>
            <option value="all">All statuses</option>
          </select>
          <select className="field !py-1.5 !text-[12px]" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
            <option value="severity">Sort: severity</option>
            <option value="recent">Sort: most recent</option>
          </select>
        </div>
        {filtered && (
          <button onClick={() => { setQ(''); setHazard('all'); setLevel('all'); setSource('all') }} aria-label="Clear filters" className="text-[12px] text-amber-signal hover:text-amber-300 transition-colors flex items-center gap-1.5">
            <FunnelX className="w-3.5 h-3.5" strokeWidth={ICON_STROKE} />Clear filters
          </button>
        )}
      </div>

      <ul className="flex-1 min-h-0 overflow-y-auto scroll-thin p-3 space-y-2">
        {list.length === 0 && (
          <li className="text-center py-12 px-6">
            <Search className="w-6 h-6 mx-auto text-slate-600" strokeWidth={ICON_STROKE} />
            <p className="text-[13px] text-slate-400 mt-2">No incidents match these filters.</p>
            <p className="text-[12px] text-slate-500">Try a different level, hazard or search term.</p>
          </li>
        )}
        {list.map((i) => {
          const c = LEVELS[i.level].color
          const sel = selectedId === i.id
          return (
            <li key={i.id} className="slide-in">
              <button data-testid="incident-card" onClick={() => onSelect(i.id)} aria-label={`Open ${HAZARDS[i.hazard].label} incident at ${i.locationName}, ${LEVELS[i.level].label} severity ${i.severity}`}
                className={`group w-full text-left rounded-xl border p-3.5 transition-all duration-200 ${sel ? 'border-ops-line-strong' : 'border-ops-line hover:border-ops-line-strong'} ${i.level === 'red' ? 'shadow-[0_0_24px_-14px_rgba(239,68,68,.9)]' : ''}`}
                style={{ background: `linear-gradient(90deg, ${c}${sel ? '2e' : '1a'}, rgba(255,255,255,0.02) 55%)` }}>
                <div className="flex items-start gap-3">
                  <HazardIcon hazard={i.hazard} level={i.level} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[14px] font-semibold text-white truncate">{HAZARDS[i.hazard].label}</span>
                      <span className="mono text-[10px] text-slate-500 truncate">{i.id}</span>
                    </div>
                    <div className="text-[12px] text-slate-300/80 truncate">{i.locationName}</div>
                  </div>
                  <div className="text-right shrink-0 flex flex-col items-end gap-1.5">
                    <span data-testid="level-badge" className="inline-flex items-center gap-1 h-6 px-2.5 rounded-md text-[11px] font-bold text-white" style={{ background: c, boxShadow: `0 0 14px -4px ${c}` }}>{LEVELS[i.level].label}<span className="tabular-nums opacity-90">{i.severity}</span></span>
                    <div className="text-[11px] text-slate-400">~ {timeAgo(i.lastTs, now)}</div>
                  </div>
                </div>
                <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                  <StatusBadge status={i.status} />
                  <EscalatedBadge incident={i} />
                  {i.suspectCount > 0 && <span className="chip bg-amber-500/10 text-amber-300" title="Suspect sensor reading excluded"><TriangleAlert className="w-3 h-3" strokeWidth={ICON_STROKE} />{i.suspectCount}</span>}
                </div>
                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  <ConfirmedChip count={i.sources.length} />
                  {i.sources.map((s) => <SourceChip key={s} source={s} />)}
                  {i.citizenOnly && <span className="chip bg-slate-800/60 text-slate-400">Unverified</span>}
                </div>
                {i.duplicatesMerged > 0 && <div className="mt-2"><DuplicatesChip count={i.duplicatesMerged} /></div>}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
