import { ArrowRight } from 'lucide-react'

const STEPS = ['Ingest', 'Fuse & Verify', 'Targeted Alert']

export default function Hero() {
  return (
    <section className="w-full px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8" aria-labelledby="hero-title">
      <div className="text-[11px] sm:text-[12px] font-semibold tracking-[0.42em] text-indigo-200/80">MULTI-SOURCE</div>
      <h1 id="hero-title" className="mt-2 text-[26px] sm:text-[34px] lg:text-[40px] font-extrabold tracking-tight leading-[1.1] text-white">
        Disaster &amp; Geo-Hazard <span className="grad-text">Early Warning Hub</span>
      </h1>
      <p className="mt-2 text-[14px] sm:text-[16px] text-slate-300/90 max-w-3xl">
        Unifying real-time sensor, satellite and citizen data with verification and geo-targeted alerts for faster, safer disaster response.
      </p>
      <ol className="mt-3 flex flex-wrap items-center gap-1.5 text-[12px] text-slate-400" aria-label="How it works">
        {STEPS.map((s, k) => (
          <li key={s} className="flex items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-white/5 border border-ops-line"><span className="mono text-indigo-300">0{k + 1}</span>{s}</span>
            {k < STEPS.length - 1 && <ArrowRight className="w-3.5 h-3.5 text-indigo-400/70" />}
          </li>
        ))}
      </ol>
    </section>
  )
}
