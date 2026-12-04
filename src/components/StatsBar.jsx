import { Activity, AlertOctagon, Radio, Siren, Database } from 'lucide-react'

export default function StatsBar({ stats }) {
  const items = [
    { label: 'Active incidents', value: stats.active, icon: Activity, cls: 'text-sky-300', sub: `${stats.orange} orange` },
    { label: 'Red alerts', value: stats.red, icon: Siren, cls: stats.red ? 'text-red-400' : 'text-slate-300', sub: stats.red ? 'Immediate action' : 'None active', pulse: stats.red > 0 },
    { label: 'Reports / min', value: stats.perMin, icon: Radio, cls: 'text-emerald-300', sub: 'last 60 seconds' },
    { label: 'Sources online', value: `${stats.sourcesOnline}/${stats.sourcesTotal}`, icon: AlertOctagon, cls: stats.sourcesOnline < stats.sourcesTotal ? 'text-amber-300' : 'text-emerald-300', sub: stats.sourcesOnline < stats.sourcesTotal ? 'Degraded coverage' : 'Full coverage' },
    { label: 'Reports ingested', value: stats.totalReports, icon: Database, cls: 'text-violet-300', sub: 'stored locally' },
  ]
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 px-3 pt-3">
      {items.map((it) => (
        <div key={it.label} className={`rounded-xl border bg-slate-900/70 px-4 py-2.5 flex items-center gap-3 ${it.pulse ? 'border-red-500/60 shadow-[0_0_20px_-6px_rgba(239,68,68,.7)]' : 'border-slate-800'}`}>
          <it.icon className={`w-5 h-5 shrink-0 ${it.cls}`} />
          <div className="min-w-0">
            <div className={`text-2xl font-bold tabular-nums leading-none ${it.cls}`}>{it.value}</div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">{it.label} · {it.sub}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
