import { useEffect, useState } from 'react'
import { X, Copy, Radio, Check } from 'lucide-react'
import { HAZARDS, LEVELS } from '../lib/config.js'
import { draftWarning } from '../lib/utils.js'

const CHANNELS = ['SMS / Cell Broadcast', 'Sirens', 'Radio & TV', 'Social Media', 'Mobile App Push']

export default function BroadcastModal({ incident, onClose, onSend }) {
  const [tone, setTone] = useState('standard')
  const [text, setText] = useState(() => draftWarning(incident, 'standard'))
  const [channels, setChannels] = useState(['SMS / Cell Broadcast', 'Mobile App Push'])
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState(false)

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const regenerate = (t) => { setTone(t); setText(draftWarning(incident, t)) }
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500) } catch { /* ignore */ }
  }
  const lvl = LEVELS[incident.level]
  const toggle = (c) => setChannels((cs) => (cs.includes(c) ? cs.filter((x) => x !== c) : [...cs, c]))
  const tooLong = tone === 'sms' && text.length > 160

  return (
    <div className="fixed inset-0 z-[1500] bg-black/70 flex items-center justify-center p-4" onClick={onClose} role="dialog" aria-modal="true" aria-label="Broadcast warning">
      <div className="w-full max-w-xl rounded-xl border border-slate-700 bg-slate-900 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-800" style={{ borderTop: `4px solid ${lvl.color}`, borderRadius: '12px 12px 0 0' }}>
          <Radio className="w-5 h-5" style={{ color: lvl.color }} />
          <div className="flex-1">
            <h3 className="font-bold text-white">Broadcast public warning</h3>
            <p className="text-xs text-slate-400">{HAZARDS[incident.hazard].label} · {incident.locationName} · {lvl.label} ({incident.severity})</p>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-white"><X className="w-5 h-5" /></button>
        </div>
        <div className="p-4 space-y-3 text-sm">
          <div className="flex gap-1.5 text-xs">
            <button onClick={() => regenerate('standard')} className={`px-2.5 py-1 rounded-md ${tone === 'standard' ? 'bg-orange-600 text-white' : 'bg-slate-800'}`}>Full bulletin</button>
            <button onClick={() => regenerate('sms')} className={`px-2.5 py-1 rounded-md ${tone === 'sms' ? 'bg-orange-600 text-white' : 'bg-slate-800'}`}>SMS (160 chars)</button>
            <span className="ml-auto text-slate-500 self-center">Auto-drafted from incident data · editable</span>
          </div>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={tone === 'sms' ? 4 : 11}
            className="w-full bg-slate-950 border border-slate-700 rounded-md p-3 text-[13px] leading-relaxed text-slate-100 focus:outline-none focus:ring-1 focus:ring-orange-500" />
          <div className={`text-[11px] text-right ${tooLong ? 'text-red-400' : 'text-slate-500'}`}>{text.length} chars{tooLong ? ' — exceeds a single SMS' : ''}</div>
          <div>
            <div className="text-xs text-slate-400 mb-1">Channels</div>
            <div className="flex flex-wrap gap-1.5">
              {CHANNELS.map((c) => (
                <button key={c} onClick={() => toggle(c)} className={`text-xs px-2 py-1 rounded-full border ${channels.includes(c) ? 'border-orange-500 bg-orange-500/15 text-orange-200' : 'border-slate-700 text-slate-400'}`}>
                  {channels.includes(c) && '✓ '}{c}
                </button>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 px-4 py-3 border-t border-slate-800">
          <button onClick={copy} className="text-xs bg-slate-800 hover:bg-slate-700 px-3 py-2 rounded-md flex items-center gap-1.5">
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}{copied ? 'Copied' : 'Copy text'}
          </button>
          <span className="flex-1" />
          <button onClick={onClose} className="text-xs px-3 py-2 rounded-md text-slate-300 hover:bg-slate-800">Cancel</button>
          {!confirm ? (
            <button disabled={!channels.length || !text.trim()} onClick={() => setConfirm(true)} className="text-xs bg-orange-600 hover:bg-orange-500 disabled:opacity-40 text-white font-semibold px-3 py-2 rounded-md">Send broadcast…</button>
          ) : (
            <button onClick={() => onSend(incident, text, channels)} className="text-xs bg-red-600 hover:bg-red-500 text-white font-semibold px-3 py-2 rounded-md animate-pulse">Confirm send to {channels.length} channel(s)</button>
          )}
        </div>
      </div>
    </div>
  )
}
