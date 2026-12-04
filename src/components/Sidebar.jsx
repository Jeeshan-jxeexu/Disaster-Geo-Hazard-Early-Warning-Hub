import { useId, useState } from 'react'
import { House, Map, Bell, Layers, ChartColumn, Settings } from 'lucide-react'
import { ICON_STROKE } from './icons.js'

// Navigation only: each item scrolls to an existing section (Settings opens the thresholds drawer).
const NAV = [
  { id: 'overview', label: 'Overview', icon: House, target: 'top' },
  { id: 'map', label: 'Live Map', icon: Map, target: 'sec-map' },
  { id: 'alerts', label: 'Alerts', icon: Bell, target: 'sec-alerts' },
  { id: 'sources', label: 'Data Sources', icon: Layers, target: 'sec-sources' },
  { id: 'analytics', label: 'Analytics', icon: ChartColumn, target: 'sec-kpis' },
  { id: 'settings', label: 'Settings', icon: Settings, target: 'settings' },
]

export function Logo({ small }) {
  const gid = 'lg-tri-' + useId().replace(/:/g, '')
  return (
    <div className="flex items-center gap-2.5">
      <svg viewBox="0 0 32 32" className={small ? 'w-7 h-7' : 'w-9 h-9'} aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#A78BFA" /><stop offset="1" stopColor="#6366F1" /></linearGradient>
        </defs>
        <path d="M16 3 L30 28 H2 Z" fill="none" stroke={`url(#${gid})`} strokeWidth="3.5" strokeLinejoin="round" />
        <path d="M16 13 L23 25 H9 Z" fill={`url(#${gid})`} opacity="0.45" />
      </svg>
      <span className={`${small ? 'text-[16px]' : 'text-[18px]'} font-bold tracking-tight text-white whitespace-nowrap`}>GeoAlert AI</span>
    </div>
  )
}

export default function Sidebar({ onSettings }) {
  const [active, setActive] = useState('overview')
  const go = (n) => {
    setActive(n.id)
    if (n.target === 'settings') return onSettings()
    if (n.target === 'top') return window.scrollTo({ top: 0, behavior: 'smooth' })
    document.getElementById(n.target)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <>
      {/* Desktop: fixed 240px sidebar */}
      <aside className="hidden md:flex fixed inset-y-0 left-0 z-[1050] w-[240px] flex-col border-r border-ops-line bg-[#070B1A]/80 backdrop-blur-xl overflow-hidden" aria-label="Main navigation">
        <div className="h-20 px-6 flex items-center"><Logo /></div>
        <nav className="px-4 pt-4 space-y-1.5">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n)} aria-current={active === n.id ? 'page' : undefined}
              className={`w-full flex items-center gap-3.5 h-11 px-4 rounded-xl text-[14px] font-medium transition-all duration-200 ${active === n.id ? 'nav-active' : 'text-slate-300 hover:bg-white/5 hover:text-white'}`}>
              <n.icon className="w-5 h-5 shrink-0" strokeWidth={ICON_STROKE} />{n.label}
            </button>
          ))}
        </nav>
        {/* purple mountain silhouette */}
        <svg viewBox="0 0 240 160" className="mt-auto w-full pointer-events-none" aria-hidden="true" preserveAspectRatio="none">
          <defs>
            <linearGradient id="mtn-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7C3AED" stopOpacity="0.55" /><stop offset="1" stopColor="#1E1B4B" stopOpacity="0.1" /></linearGradient>
            <linearGradient id="mtn-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4F46E5" stopOpacity="0.5" /><stop offset="1" stopColor="#070B1A" stopOpacity="0.9" /></linearGradient>
          </defs>
          <path d="M0 120 L40 85 L62 98 L110 45 L138 72 L160 58 L200 92 L240 70 V160 H0 Z" fill="url(#mtn-a)" />
          <path d="M110 45 L122 57 L116 56 L110 63 L104 56 Z" fill="#C4B5FD" opacity="0.5" />
          <path d="M0 140 L55 105 L90 125 L140 92 L185 120 L240 100 V160 H0 Z" fill="url(#mtn-b)" />
        </svg>
      </aside>

      {/* Mobile: collapses to a top bar */}
      <div className="md:hidden border-b border-ops-line bg-[#070B1A]/80 backdrop-blur-xl" aria-label="Main navigation" role="navigation">
        <div className="px-4 pt-3"><Logo small /></div>
        <nav className="flex gap-1.5 overflow-x-auto scroll-thin px-3 py-2.5">
          {NAV.map((n) => (
            <button key={n.id} onClick={() => go(n)} aria-current={active === n.id ? 'page' : undefined}
              className={`shrink-0 flex items-center gap-1.5 h-8 px-3 rounded-full text-[12px] font-medium transition-all duration-200 ${active === n.id ? 'nav-active' : 'text-slate-300 bg-white/5'}`}>
              <n.icon className="w-3.5 h-3.5" strokeWidth={ICON_STROKE} />{n.label}
            </button>
          ))}
        </nav>
      </div>
    </>
  )
}
