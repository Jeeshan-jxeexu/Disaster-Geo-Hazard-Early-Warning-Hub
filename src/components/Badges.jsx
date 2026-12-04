import { LEVELS, STATUSES, SOURCES } from '../lib/config.js'

export function LevelBadge({ level, severity }) {
  const l = LEVELS[level]
  return (
    <span className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-semibold ring-1 ${l.bg} ${l.text} ${l.ring}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ background: l.color }} />{l.label}{severity != null && ` · ${severity}`}
    </span>
  )
}
export function StatusBadge({ status }) {
  const s = STATUSES[status]
  return <span className={`px-1.5 py-0.5 rounded text-[11px] font-medium ${s.cls}`}>{s.label}</span>
}
export function SourceChip({ source, title }) {
  const s = SOURCES[source]
  return (
    <span title={title || s.label} className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide" style={{ background: s.color + '22', color: s.color }}>{s.short}</span>
  )
}
