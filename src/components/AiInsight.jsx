import { Sparkles } from 'lucide-react'
import { HAZARDS, LEVELS } from '../lib/config.js'
import { zonesFor } from '../lib/zones.js'

// One-sentence insight derived from the current top-severity open incident (display only).
export default function AiInsight({ incidents, onSelect }) {
  const top = [...incidents].sort((a, b) => b.severity - a.severity)[0]
  let sentence = 'All monitored regions are calm. No open incidents need attention right now.'
  let pts = []
  if (top) {
    const z = zonesFor(top).targeted.length
    const trend = top.escalated ? 'escalating' : top.level === 'red' ? 'holding at critical' : 'being monitored'
    sentence = `${HAZARDS[top.hazard].label} at ${top.locationName} is ${trend} (${LEVELS[top.level].label} · ${top.severity}/100), confirmed by ${top.sources.length} source${top.sources.length > 1 ? 's' : ''}; ${z} neighborhood${z === 1 ? '' : 's'} inside the warning zone.`
    pts = [...top.reports].filter((r) => !r.suspect).sort((a, b) => a.timestamp - b.timestamp).map((r) => r.score)
  }
  const W = 140, H = 44
  const series = pts.length > 1 ? pts : [20, 26, 22, 34, 30, 44]
  const d = series.map((s, k) => `${k ? 'L' : 'M'}${((k / (series.length - 1)) * (W - 4) + 2).toFixed(1)},${(H - 3 - (s / 100) * (H - 6)).toFixed(1)}`).join(' ')
  return (
    <div className="panel p-4 sm:p-5 shrink-0" data-testid="ai-insight">
      <h2 className="flex items-center gap-2.5 text-[16px] font-semibold text-white">
        <Sparkles className="w-5 h-5 text-violet-300" strokeWidth={1.75} />AI Insight
      </h2>
      <button onClick={() => top && onSelect(top.id)} disabled={!top} className="mt-3 w-full text-left rounded-xl bg-white/[0.04] border border-ops-line p-3.5 flex items-end gap-3 transition-colors duration-200 hover:border-ops-line-strong disabled:cursor-default" aria-label="Open the top incident">
        <p className="flex-1 text-[13px] leading-relaxed text-slate-200">{sentence}</p>
        <svg viewBox={`0 0 ${W} ${H}`} className="w-28 h-11 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id="ins-l" x1="0" x2="1"><stop offset="0" stopColor="#6366F1" /><stop offset="1" stopColor="#C084FC" /></linearGradient>
            <linearGradient id="ins-f" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8B5CF6" stopOpacity="0.35" /><stop offset="1" stopColor="#8B5CF6" stopOpacity="0" /></linearGradient>
          </defs>
          <path d={`${d} L${W - 2},${H} L2,${H} Z`} fill="url(#ins-f)" />
          <path d={d} fill="none" stroke="url(#ins-l)" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  )
}
