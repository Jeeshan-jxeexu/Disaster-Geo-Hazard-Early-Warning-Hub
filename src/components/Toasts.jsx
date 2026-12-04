export default function Toasts({ toasts }) {
  const cls = { red: 'border-red-500 bg-red-950/90', ok: 'border-emerald-600 bg-emerald-950/90', info: 'border-slate-600 bg-slate-900/95' }
  return (
    <div className="fixed bottom-4 right-4 z-[2000] flex flex-col gap-2 w-[min(92vw,380px)]" aria-live="polite">
      {toasts.map((t) => (
        <div key={t.id} className={`slide-in border-l-4 rounded-md px-3 py-2 text-sm text-slate-100 shadow-xl ${cls[t.kind] || cls.info}`}>{t.msg}</div>
      ))}
    </div>
  )
}
