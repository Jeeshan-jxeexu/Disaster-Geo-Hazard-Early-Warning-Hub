import { useMemo, useState } from 'react'
import { CircleCheck, Truck, ShieldCheck, CircleX, Radio, RotateCcw, MapPin, Clock, Target, TrendingUp } from 'lucide-react'
import { HAZARDS, LEVELS, SOURCES, METRICS, TEAMS, CLOSED_STATUSES, STATUSES } from '../lib/config.js'
import { CLUSTER_RADIUS_KM } from '../lib/fusion.js'
import { zonesFor } from '../lib/zones.js'
import { timeAgo, clock } from '../lib/utils.js'
import { LevelBadge, StatusBadge, SourceChip, EscalatedBadge, HazardIcon, ConfirmedChip, DuplicatesChip, SuspectBadge, ReliabilityBar } from './Badges.jsx'
import { SOURCE_ICON, ICON_STROKE } from './icons.js'

const STEPS = ['new', 'acknowledged', 'dispatched', 'resolved']

export default function IncidentDetail({ incident: i, now, onStatus, onBroadcast, broadcasts }) {
  const [team, setTeam] = useState(TEAMS[0])
  const [tab, setTab] = useState('overview')
  const zones = useMemo(() => (i ? zonesFor(i) : null), [i])
  if (!i) return null

  const lvl = LEVELS[i.level]
  const closed = CLOSED_STATUSES.includes(i.status)
  const stepIdx = STEPS.indexOf(i.status)
  const TABS = [['overview', 'Overview'], ['evidence', `Evidence · ${i.reports.length}`], ['activity', `Activity · ${i.history.length}`]]

  return (
    <div className="flex-1 min-h-0 overflow-y-auto scroll-thin" data-testid="incident-detail">
      {/* Summary */}
      <div className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <HazardIcon hazard={i.hazard} level={i.level} size="lg" />
          <div className="flex-1 min-w-0">
            <div className="mono text-[11px] text-slate-500">{i.id}</div>
            <h3 className="text-[20px] font-semibold text-white leading-tight">{HAZARDS[i.hazard].label}</h3>
            <div className="text-[12px] text-slate-400 flex items-center gap-1.5 mt-0.5 min-w-0">
              <MapPin className="w-3.5 h-3.5 shrink-0" strokeWidth={ICON_STROKE} /><span className="truncate">{i.locationName}</span>
            </div>
            <div className="mono text-[11px] text-slate-500 mt-0.5">{i.lat.toFixed(4)}, {i.lng.toFixed(4)}</div>
          </div>
          <Gauge value={i.severity} color={lvl.color} />
        </div>
        <div className="flex gap-1.5 flex-wrap items-center">
          <LevelBadge level={i.level} />
          <StatusBadge status={i.status} />
          <EscalatedBadge incident={i} />
          {i.suspectCount > 0 && <SuspectBadge count={i.suspectCount} />}
          {i.team && i.status === 'dispatched' && <span className="chip bg-violet-500/10 text-violet-300"><Truck className="w-3 h-3" strokeWidth={ICON_STROKE} />{i.team}</span>}
        </div>
        <div className="flex gap-1.5 flex-wrap">
          <ConfirmedChip count={i.sources.length} />
          <DuplicatesChip count={i.duplicatesMerged} />
        </div>

        {/* Workflow */}
        {!closed || i.status === 'resolved' ? (
          <ol className="flex items-center" aria-label="Response workflow">
            {STEPS.map((s, idx) => (
              <li key={s} className="flex-1 last:flex-none flex items-center gap-1.5 min-w-0">
                <span className={`w-5 h-5 rounded-full shrink-0 mono text-[10px] font-bold inline-flex items-center justify-center ${idx <= stepIdx ? 'bg-amber-signal text-ops-bg' : 'bg-ops-line text-slate-500'}`}>{idx + 1}</span>
                <span className={`text-[11px] truncate ${idx === stepIdx ? '' : 'max-sm:hidden'} ${idx <= stepIdx ? 'text-slate-200' : 'text-slate-500'}`}>{STATUSES[s].label.replace('Team ', '')}</span>
                {idx < STEPS.length - 1 && <span className={`flex-1 h-px mx-1 min-w-2 ${idx < stepIdx ? 'bg-amber-signal/60' : 'bg-ops-line'}`} />}
              </li>
            ))}
          </ol>
        ) : (
          <div className="text-[12px] rounded-lg bg-ops-bg border border-ops-line px-3 py-2 text-slate-400">Marked as false alarm and kept for audit. New reports here will open a fresh incident.</div>
        )}

        {/* Actions */}
        <div className="rounded-xl border border-ops-line bg-ops-bg/60 p-3 space-y-2">
          <div className="label">Response actions</div>
          {!closed ? (
            <>
              <div className="grid grid-cols-2 gap-2">
                <button disabled={i.status !== 'new'} onClick={() => onStatus(i, 'acknowledged', 'Acknowledged by duty officer')} className="btn btn-solid"><CircleCheck className="w-4 h-4" strokeWidth={ICON_STROKE} />Acknowledge</button>
                <button onClick={() => onBroadcast()} className="btn btn-primary"><Radio className="w-4 h-4" strokeWidth={2} />Broadcast Warning</button>
              </div>
              <div className="flex gap-2">
                <select value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Response team" className="field !py-0 h-9 flex-1 min-w-0">
                  {TEAMS.map((t) => <option key={t}>{t}</option>)}
                </select>
                <button disabled={i.status === 'dispatched' && i.team === team} onClick={() => onStatus(i, 'dispatched', `${team} dispatched`, { team })} className="btn btn-solid shrink-0"><Truck className="w-4 h-4" strokeWidth={ICON_STROKE} />Dispatch Team</button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => onStatus(i, 'resolved', 'Incident resolved')} className="btn btn-ghost"><ShieldCheck className="w-4 h-4" strokeWidth={ICON_STROKE} />Resolve</button>
                <button onClick={() => onStatus(i, 'false_alarm', 'Marked as false alarm')} className="btn btn-ghost"><CircleX className="w-4 h-4" strokeWidth={ICON_STROKE} />Mark False Alarm</button>
              </div>
            </>
          ) : (
            <button onClick={() => onStatus(i, 'acknowledged', 'Incident reopened')} className="btn btn-solid w-full"><RotateCcw className="w-4 h-4" strokeWidth={ICON_STROKE} />Reopen incident</button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="sticky top-0 z-10 bg-ops-panel/95 backdrop-blur border-y border-ops-line px-5 flex gap-5" role="tablist" aria-label="Incident sections">
        {TABS.map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`h-11 text-[13px] font-medium border-b-2 -mb-px transition-colors duration-150 ${tab === id ? 'border-amber-signal text-white' : 'border-transparent text-slate-500 hover:text-slate-300'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="p-5 space-y-5" role="tabpanel">
        {tab === 'overview' && <Overview i={i} zones={zones} />}
        {tab === 'evidence' && <Evidence i={i} now={now} />}
        {tab === 'activity' && <Activity i={i} broadcasts={broadcasts} />}
      </div>
    </div>
  )
}

function Overview({ i, zones }) {
  const b = i.breakdown
  const lvl = LEVELS[i.level]
  return (
    <>
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="label">Why this severity?</h4>
          <span className="mono text-[12px]" style={{ color: lvl.color }}>{i.severity}/100 · {lvl.label}</span>
        </div>
        <div className="rounded-xl border border-ops-line overflow-hidden">
          <table className="w-full text-[12px]">
            <thead className="bg-ops-bg/70">
              <tr className="text-left">
                <th className="label !text-[10px] px-3 py-2">Source</th>
                <th className="label !text-[10px] px-2 py-2">Latest</th>
                <th className="label !text-[10px] px-2 py-2 text-right">Score</th>
                <th className="label !text-[10px] px-3 py-2 text-right">Credibility</th>
              </tr>
            </thead>
            <tbody>
              {i.sources.map((s) => {
                const r = i.reports.find((x) => x.source === s) // newest-first
                return (
                  <tr key={s} className={`border-t border-ops-line ${r.suspect ? 'opacity-60' : ''}`}>
                    <td className="px-3 py-2"><SourceChip source={s} /></td>
                    <td className="px-2 py-2 mono text-slate-200">{r.value} <span className="text-slate-500">{r.unit}</span></td>
                    <td className={`px-2 py-2 text-right mono ${r.suspect ? 'line-through' : ''}`} style={{ color: LEVELS[r.level].color }}>{r.score}</td>
                    <td className="px-3 py-2 text-right"><ReliabilityBar value={SOURCES[s].reliability} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[12px]">
          <Row k="Peak reading score" v={`${b.peak}/100`} />
          <Row k="Credibility-weighted avg" v={`${b.weighted}/100`} />
          <Row k="Confidence (Σ credibility)" v={`×${b.confidence} (${b.relSum})`} />
          <Row k="Corroboration bonus" v={`+${b.bonus}`} />
        </dl>
        <p className="text-[11px] text-slate-500 leading-relaxed">
          <span className="mono text-slate-400">severity = (0.6·peak + 0.4·weighted) × confidence + 5/extra source</span>. Sensors (80–95%) count more than citizens (40%)
          {i.citizenOnly ? '. This incident is citizen-only, so it is capped until a sensor confirms it.' : '.'}
          {i.suspectCount > 0 && ` ${i.suspectCount} suspect sensor reading${i.suspectCount > 1 ? 's were' : ' was'} excluded from the score.`}
        </p>
        {i.escalated && (
          <p className="text-[12px] text-red-300 flex items-center gap-1.5"><TrendingUp className="w-3.5 h-3.5" strokeWidth={ICON_STROKE} />Auto-escalated from {LEVELS[i.escalatedFrom].label} to {lvl.label} when the latest report arrived.</p>
        )}
        <Sparkline reports={i.reports} />
      </section>

      <section className="space-y-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <h4 className="label">Geo-targeted warning zone</h4>
          <span className="mono text-[11px] text-slate-500">r = {CLUSTER_RADIUS_KM} km</span>
        </div>
        <p className="text-[13px] text-slate-200 flex items-center gap-2">
          <Target className="w-4 h-4 text-amber-signal" strokeWidth={ICON_STROKE} />
          <span><b className="mono">{zones.targeted.length}</b> neighborhoods targeted · <span className="text-slate-400">{zones.excluded.length} nearby excluded (not city-wide)</span></span>
        </p>
        <div className="flex flex-wrap gap-1.5">
          {zones.targeted.map((z) => <span key={z.id} className="chip bg-amber-signal/10 text-amber-200 ring-1 ring-inset ring-amber-signal/30">{z.name}<span className="mono text-amber-200/60">{z.km}km</span></span>)}
          {zones.excluded.map((z) => <span key={z.id} className="chip bg-transparent text-slate-500 ring-1 ring-inset ring-ops-line line-through decoration-slate-600">{z.name}<span className="mono">{z.km}km</span></span>)}
          {zones.targeted.length === 0 && <span className="text-[12px] text-slate-500">No mapped neighborhoods inside the radius; the warning goes to the zone polygon only.</span>}
        </div>
      </section>
    </>
  )
}

function Evidence({ i, now }) {
  return (
    <section>
      <h4 className="label mb-3">Contributing reports · <span className="mono normal-case tracking-normal">{timeAgo(i.firstTs, now)} → {timeAgo(i.lastTs, now)}</span></h4>
      <ol className="relative border-l border-ops-line-strong ml-3 space-y-4">
        {i.reports.map((r) => {
          const Icon = SOURCE_ICON[r.source]
          return (
            <li key={r.id} className="relative pl-6">
              <span className="absolute -left-[13px] top-0 w-6 h-6 rounded-full bg-ops-panel inline-flex items-center justify-center" style={{ boxShadow: `inset 0 0 0 1.5px ${r.suspect ? '#F59E0B' : LEVELS[r.level].color}` }}>
                <Icon className="w-3 h-3 text-slate-300" strokeWidth={ICON_STROKE} />
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[13px] font-medium text-slate-100">{SOURCES[r.source].label}</span>
                <span className="chip !h-5 bg-slate-800 text-slate-400 mono" title="Source credibility weight">w {SOURCES[r.source].reliability}</span>
                {r.suspect && <SuspectBadge reason={r.suspectReason} />}
                <span className="ml-auto mono text-[11px] text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" strokeWidth={ICON_STROKE} />{clock(r.timestamp)}</span>
              </div>
              <div className="text-[12px] text-slate-300 mt-1">{METRICS[r.metric].label}: <span className="mono text-white">{r.value} {r.unit}</span> <span className="text-slate-500">→ score</span> <span className="mono" style={{ color: LEVELS[r.level].color }}>{r.score}</span></div>
              <div className="text-[11px] text-slate-500">{r.locationName}</div>
              {r.suspect && <div className="text-[11px] text-amber-300/80 mt-0.5">{r.suspectReason}. Excluded from scoring.</div>}
              {r.description && <div className="text-[12px] text-slate-300 italic mt-1">“{r.description}”{r.reporter ? <span className="not-italic text-slate-500"> — {r.reporter}</span> : ''}</div>}
            </li>
          )
        })}
      </ol>
    </section>
  )
}

function Activity({ i, broadcasts }) {
  if (!i.history.length && !broadcasts.length) {
    return <p className="text-[13px] text-slate-500 text-center py-8">No actions yet. Acknowledge, dispatch or broadcast to build the audit trail.</p>
  }
  return (
    <section className="space-y-4">
      <ul className="space-y-2">
        {[...i.history].reverse().map((h, k) => (
          <li key={k} className="flex gap-3 text-[12px]"><span className="mono text-slate-500 shrink-0">{clock(h.ts)}</span><span className="text-slate-200">{h.note}</span></li>
        ))}
      </ul>
      {broadcasts.length > 0 && (
        <details className="rounded-xl border border-ops-line p-3 text-[12px]">
          <summary className="cursor-pointer text-amber-signal font-medium">{broadcasts.length} warning{broadcasts.length > 1 ? 's' : ''} broadcast · view latest</summary>
          <pre className="whitespace-pre-wrap mt-2 text-slate-300 font-sans leading-relaxed">{broadcasts[0].text}</pre>
        </details>
      )}
    </section>
  )
}

function Row({ k, v }) {
  return <><dt className="text-slate-400">{k}</dt><dd className="text-right mono text-slate-200">{v}</dd></>
}

function Gauge({ value, color }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className="relative w-[68px] h-[68px] shrink-0" role="img" aria-label={`Severity ${value} of 100`}>
      <svg viewBox="0 0 64 64" className="w-full h-full -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#1F2937" strokeWidth="5" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} style={{ transition: 'stroke-dasharray .5s', filter: `drop-shadow(0 0 4px ${color}88)` }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="mono text-[20px] font-bold leading-none" style={{ color }}>{value}</span>
        <span className="mono text-[9px] text-slate-500">/100</span>
      </div>
    </div>
  )
}

function Sparkline({ reports }) {
  const pts = [...reports].sort((a, b) => a.timestamp - b.timestamp)
  if (pts.length < 2) return null
  const W = 300, H = 46
  const t0 = pts[0].timestamp, t1 = pts[pts.length - 1].timestamp || t0 + 1
  const x = (t) => ((t - t0) / (t1 - t0 || 1)) * (W - 8) + 4
  const y = (s) => H - 4 - (s / 100) * (H - 8)
  const trusted = pts.filter((p) => !p.suspect)
  const d = trusted.map((p, k) => `${k ? 'L' : 'M'}${x(p.timestamp).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ')
  return (
    <div>
      <div className="label !text-[10px] mb-1">Score trend</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-12" role="img" aria-label="Normalized reading score over time">
        {[35, 60, 80].map((g) => <line key={g} x1="0" x2={W} y1={y(g)} y2={y(g)} stroke="#1F2937" strokeDasharray="2 3" />)}
        <path d={d} fill="none" stroke="#F59E0B" strokeWidth="1.5" />
        {pts.map((p) => <circle key={p.id} cx={x(p.timestamp)} cy={y(p.score)} r="2.5" fill={p.suspect ? 'none' : '#E2E8F0'} stroke={p.suspect ? '#F59E0B' : 'none'} />)}
      </svg>
    </div>
  )
}
