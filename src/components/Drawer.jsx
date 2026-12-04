import { useEffect } from 'react'
import { X } from 'lucide-react'
import { ICON_STROKE } from './icons.js'

/** Slide-in right drawer. Non-modal on desktop (the map stays usable), full-screen sheet on mobile. */
export default function Drawer({ open, hidden, onClose, title, eyebrow, children, testId }) {
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && !document.querySelector('[role=dialog][aria-modal=true]') && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  const visible = open && !hidden
  return (
    <>
      <div onClick={onClose} aria-hidden="true"
        className={`fixed inset-0 z-[1090] bg-black/50 backdrop-blur-[2px] lg:hidden transition-opacity duration-200 ${visible ? 'opacity-100' : 'opacity-0 pointer-events-none'}`} />
      <aside role="complementary" aria-label={title} aria-hidden={!visible} inert={!visible} data-testid={testId}
        className={`fixed top-0 sm:top-16 right-0 z-[1100] h-full sm:h-[calc(100%-4rem)] w-full sm:w-[500px] bg-ops-panel border-l border-ops-line shadow-[-24px_0_60px_-20px_rgba(0,0,0,.8)] flex flex-col transition-transform duration-200 ease-out ${visible ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="h-16 shrink-0 px-5 flex items-center gap-3 border-b border-ops-line">
          <div className="min-w-0 flex-1">
            {eyebrow && <div className="label !text-[10px]">{eyebrow}</div>}
            <h2 className="text-[16px] font-semibold text-white truncate">{title}</h2>
          </div>
          <button onClick={onClose} className="btn btn-ghost btn-icon" aria-label="Close panel" title="Close (Esc)"><X className="w-4 h-4" strokeWidth={ICON_STROKE} /></button>
        </div>
        <div className="flex-1 min-h-0 flex flex-col">{children}</div>
      </aside>
    </>
  )
}
