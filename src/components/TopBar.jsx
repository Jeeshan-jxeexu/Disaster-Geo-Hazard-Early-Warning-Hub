import { Pause, Play, RotateCcw, SlidersHorizontal, Megaphone } from 'lucide-react'
import { ICON_STROKE } from './icons.js'

export default function TopBar({ paused, now, onTogglePause, onReset, onReport, onThresholds }) {
  const d = new Date(now)
  return (
    <header className="sticky top-0 z-[1000] border-b border-ops-line bg-[#070B1A]/55 backdrop-blur-xl">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-2 sm:gap-3">
        <div className="hidden sm:flex flex-col leading-tight" aria-label="System clock">
          <span className="mono text-[13px] text-slate-200">{d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })}</span>
          <span className="text-[10px] text-slate-500">{d.toLocaleDateString([], { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })}</span>
        </div>

        <div className="ml-auto flex items-center gap-1.5 sm:gap-2">
          <span className={`hidden lg:inline-flex items-center gap-2 h-9 px-4 rounded-full text-[13px] font-medium border transition-colors duration-200 ${paused ? 'border-slate-600/50 bg-slate-500/10 text-slate-400' : 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 shadow-[0_0_20px_-6px_rgba(16,185,129,.6)]'}`} aria-live="polite">
            <span className={`w-2 h-2 rounded-full ${paused ? 'bg-slate-500' : 'bg-emerald-400 live-dot'}`} />{paused ? 'Monitoring paused' : 'Live Monitoring'}
          </span>
          <button onClick={onTogglePause} className="btn btn-ghost max-sm:btn-icon !rounded-full" aria-label={paused ? 'Resume feeds' : 'Pause feeds'} title={paused ? 'Resume feeds' : 'Pause feeds'}>
            {paused ? <Play className="w-4 h-4" strokeWidth={ICON_STROKE} /> : <Pause className="w-4 h-4" strokeWidth={ICON_STROKE} />}
            <span className="hidden sm:inline">{paused ? 'Resume' : 'Pause'}</span>
          </button>
          <button onClick={onThresholds} className="btn btn-ghost max-xl:btn-icon !rounded-full" aria-label="Threshold settings" title="Threshold settings">
            <SlidersHorizontal className="w-4 h-4" strokeWidth={ICON_STROKE} /><span className="hidden xl:inline">Thresholds</span>
          </button>
          <button onClick={onReset} className="btn btn-ghost max-xl:btn-icon !rounded-full" aria-label="Reset demo data" title="Clear all local data and reload the demo scenario">
            <RotateCcw className="w-4 h-4" strokeWidth={ICON_STROKE} /><span className="hidden xl:inline">Reset demo</span>
          </button>
          <button onClick={onReport} className="btn btn-primary max-sm:btn-icon !rounded-full" aria-label="Report incident" title="Report an incident as a citizen">
            <Megaphone className="w-4 h-4" strokeWidth={2} /><span className="hidden sm:inline">Report Incident</span>
          </button>
        </div>
      </div>
    </header>
  )
}
