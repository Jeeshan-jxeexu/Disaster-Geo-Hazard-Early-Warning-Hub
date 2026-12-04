import { useState } from 'react'
import { Pause, Play, RotateCcw, ShieldAlert, HelpCircle, Megaphone } from 'lucide-react'

export default function Header({ paused, onTogglePause, onReset, onReport }) {
  const [help, setHelp] = useState(() => localStorage.getItem('ewhub.v1.helpSeen') !== '1')
  const closeHelp = () => { setHelp(false); localStorage.setItem('ewhub.v1.helpSeen', '1') }
  return (
    <header className="border-b border-slate-800 bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950">
      <div className="px-4 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="p-2 rounded-lg bg-orange-500/15 ring-1 ring-orange-500/40"><ShieldAlert className="w-6 h-6 text-orange-400" /></div>
          <div className="min-w-0">
            <h1 className="text-lg sm:text-xl font-bold tracking-tight text-white">Disaster & Geo-Hazard Early Warning Hub</h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-snug">
              Hazard signals arrive scattered across sensors, satellites and citizens — too slow and noisy to act on.<br className="hidden md:block" />
              This hub fuses every source into one scored incident picture so responders can verify, prioritise and warn the public fast.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={`hidden sm:flex items-center gap-1.5 text-xs px-2 py-1 rounded-full ${paused ? 'bg-slate-700 text-slate-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
            <span className={`w-2 h-2 rounded-full ${paused ? 'bg-slate-400' : 'bg-emerald-400 animate-pulse'}`} />{paused ? 'Feeds paused' : 'Live'}
          </span>
          <button onClick={onTogglePause} className="btn bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5" aria-label={paused ? 'Resume feeds' : 'Pause feeds'}>
            {paused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}{paused ? 'Resume' : 'Pause'}
          </button>
          <button onClick={onReport} className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-lg text-sm flex items-center gap-1.5">
            <Megaphone className="w-4 h-4" />Report hazard
          </button>
          <button onClick={() => setHelp((h) => !h)} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg" title="How to use" aria-label="How to use"><HelpCircle className="w-4 h-4" /></button>
          <button onClick={onReset} className="bg-slate-800 hover:bg-slate-700 p-2 rounded-lg" title="Reset demo data" aria-label="Reset demo data"><RotateCcw className="w-4 h-4" /></button>
        </div>
      </div>
      {help && (
        <div className="mx-4 mb-3 rounded-lg border border-sky-800/60 bg-sky-950/40 p-3 text-sm text-slate-300 relative">
          <button onClick={closeHelp} className="absolute top-2 right-3 text-slate-400 hover:text-white text-xs">Got it ✕</button>
          <p className="font-semibold text-sky-300 mb-1">How to use</p>
          <ol className="list-decimal ml-5 space-y-0.5 text-[13px]">
            <li><b>Watch</b> live reports stream in from 6 source types (bottom-centre). Toggle a source to simulate an outage; Pause/Resume the feed.</li>
            <li><b>Triage</b> the Alert Feed (left) — reports of the same hazard within 10 km / 30 min are fused into one incident with a 0-100 severity and Green→Red level.</li>
            <li><b>Act</b>: click an incident (list or map) → Acknowledge → Dispatch Team → Resolve / False Alarm, or <b>Broadcast</b> a public warning.</li>
            <li><b>Report</b> a hazard as a citizen, or tune <b>Thresholds</b> — alert levels recompute instantly. Export incidents as CSV.</li>
          </ol>
        </div>
      )}
    </header>
  )
}
