import { TrendingUp, TriangleAlert, GitMerge, ShieldCheck } from 'lucide-react'
import { LEVELS, STATUSES, SOURCES, HAZARDS } from '../lib/config.js'
import { SOURCE_ICON, HAZARD_ICON, ICON_STROKE } from './icons.js'

export function LevelBadge({ level, severity }) {
  const l = LEVELS[level]
  return (
    <span data-testid="level-badge" className="chip" style={{ background: l.color + '1f', color: l.color, boxShadow: `inset 0 0 0 1px ${l.color}55` }}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: l.color }} />{l.label}{severity != null && <span className="mono">· {severity}</span>}
    </span>
  )
}

export function StatusBadge({ status }) {
  const s = STATUSES[status]
  return <span data-testid="status-badge" className={`chip ${s.cls}`}>{s.label}</span>
}

/** Source chip with its icon; optionally shows the source's reliability (credibility) %. */
export function SourceChip({ source, showRel = false, title }) {
  const s = SOURCES[source]
  const Icon = SOURCE_ICON[source]
  return (
    <span data-testid="source-chip" title={title || `${s.label} · reliability ${Math.round(s.reliability * 100)}%`}
      className="chip bg-slate-800/80 text-slate-300 ring-1 ring-inset ring-slate-700/70">
      <Icon className="w-3 h-3" strokeWidth={ICON_STROKE} />{s.short}
      {showRel && <span className="mono text-slate-400 font-medium">{Math.round(s.reliability * 100)}%</span>}
    </span>
  )
}

export function ReliabilityBar({ value }) {
  return (
    <span className="inline-flex items-center gap-1.5" title={`Source credibility ${Math.round(value * 100)}%`}>
      <span className="w-12 h-1.5 rounded-full bg-slate-800 overflow-hidden"><span className="block h-full bg-slate-300/80 rounded-full" style={{ width: `${value * 100}%` }} /></span>
      <span className="mono text-[11px] text-slate-300">{Math.round(value * 100)}%</span>
    </span>
  )
}

export function HazardIcon({ hazard, level, size = 'md' }) {
  const Icon = HAZARD_ICON[hazard]
  const c = LEVELS[level]?.color || '#94A3B8'
  const box = size === 'lg' ? 'w-11 h-11 rounded-xl' : 'w-9 h-9 rounded-lg'
  return (
    <span className={`${box} shrink-0 inline-flex items-center justify-center`} style={{ background: c + '1a', color: c, boxShadow: `inset 0 0 0 1px ${c}40` }} aria-label={HAZARDS[hazard].label}>
      <Icon className={size === 'lg' ? 'w-5 h-5' : 'w-4 h-4'} strokeWidth={ICON_STROKE} />
    </span>
  )
}

export function ConfirmedChip({ count }) {
  return (
    <span data-testid="confirmed" className={`chip ${count > 1 ? 'bg-slate-700/40 text-slate-100 ring-1 ring-inset ring-slate-600/60' : 'bg-slate-800/60 text-slate-400'}`}>
      <ShieldCheck className="w-3 h-3" strokeWidth={ICON_STROKE} />Confirmed by {count} source{count > 1 ? 's' : ''}
    </span>
  )
}

export function DuplicatesChip({ count }) {
  if (!count) return null
  return (
    <span className="chip bg-slate-800/60 text-slate-400" title="Repeat reports of the same event merged into this one incident">
      <GitMerge className="w-3 h-3" strokeWidth={ICON_STROKE} />{count} duplicate{count > 1 ? 's' : ''} merged
    </span>
  )
}

export function SuspectBadge({ reason, count }) {
  return (
    <span data-testid="suspect-badge" title={reason || 'Reading inconsistent with nearby sensors — excluded from the severity score'}
      className="chip bg-amber-500/10 text-amber-300 ring-1 ring-inset ring-amber-500/40">
      <TriangleAlert className="w-3 h-3" strokeWidth={ICON_STROKE} />Suspect sensor{count > 1 ? ` ×${count}` : ''}
    </span>
  )
}

export function EscalatedBadge({ incident }) {
  if (!incident.escalated) return null
  return (
    <span data-testid="escalated-badge" title={`Auto-escalated from ${incident.escalatedFrom} after a new confirming report arrived`}
      className="chip bg-red-500/15 text-red-300 ring-1 ring-inset ring-red-500/50">
      <TrendingUp className="w-3 h-3" strokeWidth={ICON_STROKE} />Escalated
    </span>
  )
}
