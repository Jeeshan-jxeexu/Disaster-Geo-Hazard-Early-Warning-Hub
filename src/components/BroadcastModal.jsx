import { useEffect, useMemo, useState } from 'react'
import { X, Copy, Radio, Check, Target } from 'lucide-react'
import { HAZARDS, LEVELS } from '../lib/config.js'
import { CLUSTER_RADIUS_KM } from '../lib/fusion.js'
import { zonesFor } from '../lib/zones.js'
import { draftWarning } from '../lib/utils.js'
import { ICON_STROKE } from './icons.js'

const CHANNELS = ['SMS / Cell Broadcast', 'Sirens', 'Radio & TV', 'Social Media', 'Mobile App Push']

const withZones = (text, names) => (names.length ? `${text}\n\nTarget zones: ${names.join(', ')}.` : text)

export default function BroadcastModal({ incident, onClose, onSend }) {
  const zones = useMemo(() => zonesFor(incident), [incident])
  const [picked, setPicked] = useState(() => zones.targeted.map((z) => z.id))
  const pickedNames = zones.targeted.filter((z) => picked.includes(z.id)).map((z) => z.name)
  const [tone, setTone] = useState('standard')
  const [text, setText] = useState(() => withZones(draftWarning(incident, 'standard'), zones.targeted.map((z) => z.name)))
  const [channels, setChannels] = useState(['SMS / Cell Broadcast', 'Mobile App Push'])
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const regenerate = (t, names = pickedNames) => { setTone(t); setText(t === 'sms' ? draftWarning(incident, t) : withZones(draftWarning(incident, t), names)) }
  const toggleZone = (id) => {
    const next = picked.includes(id) ? picked.filter((x) => x !== id) : [...picked, id]
    setPicked(next)
    regenerate(tone, zones.targeted.filter((z) => next.includes(z.id)).map((z) => z.name))
  }
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* clipboard blocked */ }
  }
  const lvl = LEVELS[incident.level]
  const toggle = (c) => setChannels((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]))
  const tooLong = tone === 'sms' && text.length > 160

  return (
    <div className="fixed inset-0 z-[1500] bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="Broadcast warning">
      <div className="panel slide-in w-full sm:max-w-2xl max-h-[92vh] flex flex-col !rounded-b-none sm:!rounded-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-5 h-16 shrink-0 border-b border-ops-line">
          <span className="w-9 h-9 rounded-lg inline-flex items-center justify-center" style={{ background: lvl.color + '1f', color: lvl.color }}><Radio className="w-4 h-4" strokeWidth={ICON_STROKE} /></span>
          <div className="flex-1 min-w-0">
            <h3 className="text-[16px] font-semibold text-white">Broadcast public warning</h3>
            <p className="text-[12px] text-slate-400 truncate">{HAZARDS[incident.hazard].label} · {incident.locationName} · <span style={{ color: lvl.color }}>{lvl.label} {incident.severity}</span></p>
          </div>
          <button onClick={onClose} aria-label="Close" className="btn btn-ghost btn-icon"><X className="w-4 h-4" strokeWidth={ICON_STROKE} /></button>
        </div>

        <div className="p-5 space-y-5 overflow-y-auto scroll-thin">
          <section className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h4 className="label">Target area · geo-fenced</h4>
              <span data-testid="zones-targeted" className="chip bg-amber-signal/10 text-amber-signal ring-1 ring-inset ring-amber-signal/30"><Target className="w-3 h-3" strokeWidth={ICON_STROKE} />{picked.length} neighborhoods targeted</span>
            </div>
            <p className="text-[12px] text-slate-400">Only zones inside the {CLUSTER_RADIUS_KM} km incident radius are alerted, not the whole city. {zones.excluded.length > 0 && `${zones.excluded.length} nearby zone${zones.excluded.length > 1 ? 's are' : ' is'} outside the radius and excluded.`}</p>
            <div className="flex flex-wrap gap-1.5">
              {zones.targeted.map((z) => {
                const on = picked.includes(z.id)
                return (
                  <button key={z.id} onClick={() => toggleZone(z.id)} aria-pressed={on} className={`chip-btn chip transition-colors duration-150 ring-1 ring-inset ${on ? 'bg-amber-signal/15 text-amber-200 ring-amber-signal/50' : 'bg-transparent text-slate-400 ring-ops-line'}`}>
                    {on && <Check className="w-3 h-3" strokeWidth={2} />}{z.name}<span className="mono opacity-60">{z.km}km</span>
                  </button>
                )
              })}
              {zones.excluded.map((z) => <span key={z.id} className="chip text-slate-600 ring-1 ring-inset ring-ops-line line-through" title="Outside the warning radius">{z.name}<span className="mono">{z.km}km</span></span>)}
            </div>
          </section>

          <section className="space-y-2">
            <div className="flex items-center gap-1.5 flex-wrap">
              <h4 className="label mr-auto">Message</h4>
              <button onClick={() => regenerate('standard')} className={`btn !h-7 !px-3 !text-[12px] ${tone === 'standard' ? 'btn-solid !border-amber-signal/60' : 'btn-ghost'}`}>Full bulletin</button>
              <button onClick={() => regenerate('sms')} className={`btn !h-7 !px-3 !text-[12px] ${tone === 'sms' ? 'btn-solid !border-amber-signal/60' : 'btn-ghost'}`}>SMS (160 chars)</button>
            </div>
            <textarea value={text} onChange={(e) => setText(e.target.value)} rows={tone === 'sms' ? 4 : 10} aria-label="Warning message"
              className="field leading-relaxed" />
            <div className={`mono text-[11px] text-right ${tooLong ? 'text-red-400' : 'text-slate-500'}`}>{text.length} chars{tooLong ? ' · exceeds a single SMS' : ''} · auto-drafted, editable</div>
          </section>

          <section className="space-y-2">
            <h4 className="label">Channels</h4>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => (
                <button key={c} onClick={() => toggle(c)} aria-pressed={channels.includes(c)} className={`chip-btn chip !h-8 !px-3 transition-colors duration-150 ring-1 ring-inset ${channels.includes(c) ? 'bg-slate-700/50 text-white ring-slate-500' : 'text-slate-400 ring-ops-line hover:ring-slate-600'}`}>
                  {channels.includes(c) && <Check className="w-3 h-3" strokeWidth={2} />}{c}
                </button>
              ))}
            </div>
          </section>
        </div>

        <div className="flex items-center gap-2 px-5 py-4 border-t border-ops-line shrink-0">
          <button onClick={copy} className="btn btn-ghost">
            {copied ? <Check className="w-4 h-4 text-amber-signal" strokeWidth={2} /> : <Copy className="w-4 h-4" strokeWidth={ICON_STROKE} />}<span className="hidden sm:inline">{copied ? 'Copied' : 'Copy text'}</span>
          </button>
          <span className="flex-1" />
          <button onClick={onClose} className="btn btn-ghost">Cancel</button>
          {!confirm ? (
            <button disabled={!channels.length || !text.trim() || (zones.targeted.length > 0 && !picked.length)} onClick={() => setConfirm(true)} className="btn btn-primary">Send broadcast…</button>
          ) : (
            <button onClick={() => onSend(incident, text, channels, pickedNames)} className="btn bg-red-500 hover:bg-red-400 text-white glow-red">Confirm send · {picked.length} zones</button>
          )}
        </div>
      </div>
    </div>
  )
}
