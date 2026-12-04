import { Bell, Layers, Radio, Users } from 'lucide-react'
import { zonesFor } from '../lib/zones.js'
import { ICON_STROKE } from './icons.js'

const AVG_ZONE_POP = 85000 // display estimate: avg residents per urban neighborhood

const fmt = (n) => (n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e3 ? Math.round(n / 1e3) + 'K' : String(n))

export default function StatsBar({ stats, incidents }) {
  const hazardTypes = new Set(incidents.map((i) => i.hazard)).size
  const atRisk = incidents.filter((i) => i.level === 'red' || i.level === 'orange').reduce((a, i) => a + zonesFor(i).targeted.length * AVG_ZONE_POP, 0)
  const cards = [
    {
      id: 'active', label: 'Active Alerts', value: stats.active, icon: Bell, tint: '#F87171', bg: 'from-red-500/15', ring: 'ring-red-400/25', glow: stats.red > 0,
      sub: <><span data-testid="stat-red" className="mono text-red-300">{stats.red}</span> red · <span data-testid="stat-suppressed" className="mono">{stats.suppressed}</span> repeat alerts suppressed</>,
    },
    { id: 'hazards', label: 'Hazard Types', value: hazardTypes, icon: Layers, tint: '#A78BFA', bg: 'from-violet-500/15', ring: 'ring-violet-400/25', sub: <>{stats.escalated} escalated · +{stats.newRecent} new in 10 min</> },
    {
      id: 'sources', label: 'Data Sources', value: `${stats.sourcesOnline}/${stats.sourcesTotal}`, icon: Radio, tint: '#60A5FA', bg: 'from-blue-500/15', ring: 'ring-blue-400/25',
      sub: <><span data-testid="stat-rpm" className="mono">{stats.perMin}</span> reports/min · {stats.avgReliability}% credibility<span data-testid="stat-total" className="sr-only">{stats.totalReports}</span></>,
    },
    { id: 'risk', label: 'People at Risk', value: fmt(atRisk), icon: Users, tint: '#34D399', bg: 'from-emerald-500/15', ring: 'ring-emerald-400/25', sub: <>est. in Orange/Red warning zones</>, title: `Estimate: targeted neighborhoods in Orange/Red zones × ${AVG_ZONE_POP.toLocaleString()} residents` },
  ]
  return (
    <section id="sec-kpis" className="w-full grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 scroll-mt-20" aria-label="Key indicators">
      {cards.map((c) => (
        <div key={c.id} title={c.title} className={`panel !bg-gradient-to-br ${c.bg} to-white/[0.03] p-4 sm:p-5 min-w-0 flex items-center gap-4 hover:-translate-y-0.5 transition-all duration-200 ${c.glow ? 'glow-red' : ''}`}>
          <span className={`w-14 h-14 rounded-full shrink-0 inline-flex items-center justify-center ring-1 ${c.ring}`} style={{ background: c.tint + '1f', color: c.tint, boxShadow: `0 0 24px -6px ${c.tint}88` }}>
            <c.icon className="w-6 h-6" strokeWidth={ICON_STROKE} />
          </span>
          <div className="min-w-0">
            <div data-testid={`stat-${c.id}`} className="text-[28px] font-extrabold leading-none text-white tabular-nums">{c.value}</div>
            <div className="text-[14px] text-slate-200 mt-1.5">{c.label}</div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">{c.sub}</div>
          </div>
        </div>
      ))}
    </section>
  )
}
