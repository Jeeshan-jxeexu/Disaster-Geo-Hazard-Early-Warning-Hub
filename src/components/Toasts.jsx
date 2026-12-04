import { Siren, CircleCheck, Info } from 'lucide-react'
import { ICON_STROKE } from './icons.js'

const KIND = {
  red: { icon: Siren, cls: 'border-red-500/60 glow-red', ic: 'text-red-400' },
  ok: { icon: CircleCheck, cls: 'border-amber-signal/40', ic: 'text-amber-signal' },
  info: { icon: Info, cls: 'border-ops-line-strong', ic: 'text-slate-400' },
}

export default function Toasts({ toasts }) {
  return (
    <div className="fixed bottom-4 left-4 sm:left-auto right-4 z-[2000] flex flex-col gap-2 sm:w-[380px]" aria-live="polite">
      {toasts.map((t) => {
        const k = KIND[t.kind] || KIND.info
        return (
          <div key={t.id} role="status" className={`slide-in flex items-start gap-3 rounded-xl border bg-ops-panel/95 backdrop-blur px-4 py-3 text-[13px] text-slate-100 shadow-2xl ${k.cls}`}>
            <k.icon className={`w-4 h-4 mt-0.5 shrink-0 ${k.ic}`} strokeWidth={ICON_STROKE} />
            <span>{t.msg}</span>
          </div>
        )
      })}
    </div>
  )
}
