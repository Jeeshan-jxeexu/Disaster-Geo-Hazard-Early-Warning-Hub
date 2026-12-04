import { useState } from 'react'
import { METRICS, LEVELS, DEFAULT_THRESHOLDS, LEVEL_IDS } from '../lib/config.js'

const KEYS = ['yellow', 'orange', 'red']

export default function ThresholdSettings({ thresholds, onChange, incidents, onReset }) {
  const [errors, setErrors] = useState({})
  const [draft, setDraft] = useState({})

  const dist = LEVEL_IDS.map((l) => ({ l, n: incidents.filter((i) => i.level === l).length }))

  const edit = (metric, key, raw) => {
    setDraft((d) => ({ ...d, [`${metric}.${key}`]: raw }))
    const v = parseFloat(raw)
    const next = { ...thresholds[metric], [key]: v }
    let err = ''
    if (!Number.isFinite(v) || v <= 0) err = 'Must be a positive number'
    else if (!(next.yellow < next.orange && next.orange < next.red)) err = 'Must be ordered Yellow < Orange < Red'
    setErrors((e) => ({ ...e, [metric]: err }))
    if (!err) onChange({ ...thresholds, [metric]: next })
  }

  const scaleAll = (f) => {
    const next = {}
    Object.keys(DEFAULT_THRESHOLDS).forEach((m) => {
      const step = METRICS[m].step
      const r = (x) => +(Math.round((x * f) / step) * step).toFixed(2)
      next[m] = { yellow: r(DEFAULT_THRESHOLDS[m].yellow), orange: r(DEFAULT_THRESHOLDS[m].orange), red: r(DEFAULT_THRESHOLDS[m].red) }
    })
    setDraft({}); setErrors({})
    onChange(next)
  }

  return (
    <div className="space-y-3 text-sm">
      <div>
        <h3 className="font-semibold text-white">Alert thresholds</h3>
        <p className="text-xs text-slate-400">Readings are normalized against these values (Yellow → 35, Orange → 60, Red → 80 points). Changes re-score every incident instantly.</p>
      </div>

      <div className="rounded-lg border border-slate-800 p-2.5">
        <div className="text-[11px] text-slate-500 mb-1.5">Open incidents by level (live)</div>
        <div className="flex h-3 rounded overflow-hidden bg-slate-800">
          {dist.map(({ l, n }) => n > 0 && <div key={l} style={{ flex: n, background: LEVELS[l].color }} title={`${LEVELS[l].label}: ${n}`} />)}
        </div>
        <div className="flex justify-between text-[11px] mt-1">
          {dist.map(({ l, n }) => <span key={l} className={LEVELS[l].text}>{LEVELS[l].label} {n}</span>)}
        </div>
      </div>

      <div className="flex gap-1.5 text-xs">
        <button onClick={() => scaleAll(0.8)} className="flex-1 bg-slate-800 hover:bg-slate-700 rounded-md py-1.5" title="All thresholds 20% lower — earlier warnings">Sensitive (−20%)</button>
        <button onClick={() => { onReset(); setDraft({}); setErrors({}) }} className="flex-1 bg-slate-800 hover:bg-slate-700 rounded-md py-1.5">Default</button>
        <button onClick={() => scaleAll(1.2)} className="flex-1 bg-slate-800 hover:bg-slate-700 rounded-md py-1.5" title="All thresholds 20% higher — fewer alerts">Conservative (+20%)</button>
      </div>

      <div className="space-y-2">
        {Object.keys(METRICS).map((m) => (
          <div key={m} className={`rounded-lg border p-2.5 ${errors[m] ? 'border-red-500/60' : 'border-slate-800'}`}>
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-slate-200 text-[13px]">{METRICS[m].label}</span>
              <span className="text-[11px] text-slate-500">{METRICS[m].unit}</span>
            </div>
            <div className="text-[11px] text-slate-500 mb-1.5">{METRICS[m].desc}</div>
            <div className="grid grid-cols-3 gap-1.5">
              {KEYS.map((k) => (
                <label key={k} className="text-[10px] uppercase tracking-wide" style={{ color: LEVELS[k].color }}>
                  {LEVELS[k].label}
                  <input type="number" step={METRICS[m].step} min="0" aria-label={`${METRICS[m].label} ${k} threshold`}
                    value={draft[`${m}.${k}`] ?? thresholds[m][k]}
                    onChange={(e) => edit(m, k, e.target.value)}
                    className="mt-0.5 w-full bg-slate-800 border border-slate-700 rounded px-2 py-1 text-sm text-slate-100 normal-case tracking-normal focus:outline-none focus:ring-1 focus:ring-orange-500" />
                </label>
              ))}
            </div>
            {errors[m] && <p className="text-[11px] text-red-400 mt-1">{errors[m]}</p>}
          </div>
        ))}
      </div>
    </div>
  )
}
