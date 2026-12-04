import { useState } from 'react'
import { CheckCircle2, Truck, ShieldCheck, XCircle, Radio, RotateCcw, MapPin, Clock } from 'lucide-react'
import { HAZARDS, LEVELS, SOURCES, METRICS, TEAMS, CLOSED_STATUSES, STATUSES } from '../lib/config.js'
import { timeAgo, clock } from '../lib/utils.js'
import { LevelBadge, StatusBadge, SourceChip } from './Badges.jsx'

const STEPS = ['new', 'acknowledged', 'dispatched', 'resolved']

export default function IncidentDetail({ incident: i, now, onStatus, onBroadcast, broadcasts, topIncidents, onSelect }) {
  const [team, setTeam] = useState(TEAMS[0])

  if (!i) {
    return (
      <div className="text-sm text-slate-400 space-y-4">
        <p>Select an incident from the Alert Feed or the map to see its fused evidence, severity breakdown and response actions.</p>
        {topIncidents.length > 0 && (
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500 mb-2">Highest priority now</p>
            <div className="space-y-1.5">
              {topIncidents.map((t) => (
                <button key={t.id} onClick={() => onSelect(t.id)} className="w-full text-left rounded-lg border border-slate-800 hover:bg-slate-800 p-2 flex items-center gap-2" style={{ borderLeft: `4px solid ${LEVELS[t.level].color}` }}>
                  <span>{HAZARDS[t.hazard].emoji}</span>
                  <span className="flex-1 truncate text-slate-200">{HAZARDS[t.hazard].label} — {t.locationName}</span>
                  <LevelBadge level={t.level} severity={t.severity} />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    )
  }

  const lvl = LEVELS[i.level]
  const closed = CLOSED_STATUSES.includes(i.status)
  const b = i.breakdown
  const stepIdx = STEPS.indexOf(i.status)

  return (
    <div className="space-y-4 text-sm">
      {/* Header */}
      <div className="flex items-start gap-3">
        <div className="text-3xl">{HAZARDS[i.hazard].emoji}</div>
        <div className="flex-1 min-w-0">
          <div className="text-[11px] text-slate-500 font-mono">{i.id}</div>
          <h3 className="text-lg font-bold text-white leading-tight">{HAZARDS[i.hazard].label}</h3>
          <div className="text-slate-400 text-xs flex items-center gap-1"><MapPin className="w-3 h-3" />{i.locationName} · {i.lat.toFixed(3)}, {i.lng.toFixed(3)}</div>
          <div className="mt-1.5 flex gap-1.5 flex-wrap items-center">
            <LevelBadge level={i.level} />
            <StatusBadge status={i.status} />
            {i.team && i.status === 'dispatched' && <span className="text-[11px] text-fuchsia-300">→ {i.team}</span>}
          </div>
        </div>
        <Gauge value={i.severity} color={lvl.color} />
      </div>

      {/* Workflow progress */}
      {!closed || i.status === 'resolved' ? (
        <ol className="flex items-center text-[10px]">
          {STEPS.map((s, idx) => (
            <li key={s} className="flex-1 flex items-center">
              <span className={`px-1.5 py-0.5 rounded ${idx <= stepIdx ? 'bg-orange-500/20 text-orange-200' : 'bg-slate-800 text-slate-500'}`}>{STATUSES[s].label}</span>
              {idx < STEPS.length - 1 && <span className={`flex-1 h-px mx-1 ${idx < stepIdx ? 'bg-orange-500/60' : 'bg-slate-700'}`} />}
            </li>
          ))}
        </ol>
      ) : (
        <div className="text-xs rounded-md bg-slate-800 px-2 py-1.5 text-slate-300">Marked as false alarm — kept for audit. New reports here will open a fresh incident.</div>
      )}

      {/* Actions */}
      <div className="rounded-lg border border-slate-800 bg-slate-950/50 p-3 space-y-2">
        <div className="text-xs uppercase tracking-wide text-slate-500">Response actions</div>
        {!closed ? (
          <>
            <div className="grid grid-cols-2 gap-2">
              <ActionBtn disabled={i.status !== 'new'} onClick={() => onStatus(i, 'acknowledged', 'Acknowledged by duty officer')} icon={CheckCircle2} cls="bg-indigo-600 hover:bg-indigo-500">Acknowledge</ActionBtn>
              <ActionBtn onClick={() => onBroadcast()} icon={Radio} cls="bg-orange-600 hover:bg-orange-500">Broadcast Warning</ActionBtn>
            </div>
            <div className="flex gap-2">
              <select value={team} onChange={(e) => setTeam(e.target.value)} aria-label="Response team" className="flex-1 min-w-0 bg-slate-800 border border-slate-700 rounded-md px-2 text-xs">
                {TEAMS.map((t) => <option key={t}>{t}</option>)}
              </select>
              <ActionBtn disabled={i.status === 'dispatched' && i.team === team} onClick={() => onStatus(i, 'dispatched', `${team} dispatched`, { team })} icon={Truck} cls="bg-fuchsia-600 hover:bg-fuchsia-500">Dispatch Team</ActionBtn>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <ActionBtn onClick={() => onStatus(i, 'resolved', 'Incident resolved')} icon={ShieldCheck} cls="bg-emerald-600 hover:bg-emerald-500">Resolve</ActionBtn>
              <ActionBtn onClick={() => onStatus(i, 'false_alarm', 'Marked as false alarm')} icon={XCircle} cls="bg-slate-700 hover:bg-slate-600">Mark False Alarm</ActionBtn>
            </div>
          </>
        ) : (
          <ActionBtn onClick={() => onStatus(i, 'acknowledged', 'Incident reopened')} icon={RotateCcw} cls="bg-slate-700 hover:bg-slate-600 w-full">Reopen incident</ActionBtn>
        )}
      </div>

      {/* Fusion explanation */}
      <div className="rounded-lg border border-slate-800 p-3 space-y-2">
        <div className="flex items-center justify-between">
          <div className="text-xs uppercase tracking-wide text-slate-500">Why severity {i.severity}?</div>
          <span className={`text-xs font-semibold ${i.sources.length > 1 ? 'text-emerald-300' : 'text-amber-300'}`}>Confirmed by {i.sources.length} source{i.sources.length > 1 ? 's' : ''}</span>
        </div>
        <div className="flex gap-1 flex-wrap">{i.sources.map((s) => <SourceChip key={s} source={s} title={`${SOURCES[s].label} · reliability ${SOURCES[s].reliability}`} />)}</div>
        <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
          <Row k="Peak reading score" v={`${b.peak}/100`} />
          <Row k="Reliability-weighted avg" v={`${b.weighted}/100`} />
          <Row k="Confidence (Σ reliability)" v={`×${b.confidence}  (${b.relSum})`} />
          <Row k="Corroboration bonus" v={`+${b.bonus}`} />
        </div>
        <p className="text-[11px] text-slate-500 leading-snug">
          severity = (0.6·peak + 0.4·weighted) × confidence + 5 per extra source (max 15). Sensors (0.8–0.95) weigh more than citizens (0.4){i.citizenOnly ? ' — this incident is citizen-only, so it is capped until a sensor confirms it.' : '.'}
        </p>
        <Sparkline reports={i.reports} />
      </div>

      {/* Reports timeline */}
      <div>
        <div className="text-xs uppercase tracking-wide text-slate-500 mb-2">Contributing reports ({i.reports.length}) · {timeAgo(i.firstTs, now)} → {timeAgo(i.lastTs, now)}</div>
        <ol className="relative border-l border-slate-700 ml-1.5 space-y-2.5">
          {i.reports.map((r) => (
            <li key={r.id} className="ml-3">
              <span className="absolute -left-[5px] mt-1 w-2.5 h-2.5 rounded-full ring-2 ring-slate-900" style={{ background: LEVELS[r.level].color }} />
              <div className="flex items-center gap-2 text-xs">
                <SourceChip source={r.source} />
                <span className="text-slate-200 font-medium">{METRICS[r.metric].label}: {r.value} {r.unit}</span>
                <span className="ml-auto text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" />{clock(r.timestamp)}</span>
              </div>
              <div className="text-[11px] text-slate-500">{r.locationName} · score {r.score} ({LEVELS[r.level].label})</div>
              {r.description && <div className="text-[11px] text-slate-300 italic">“{r.description}”{r.reporter ? ` — ${r.reporter}` : ''}</div>}
            </li>
          ))}
        </ol>
      </div>

      {/* Audit log */}
      {(i.history.length > 0 || broadcasts.length > 0) && (
        <div>
          <div className="text-xs uppercase tracking-wide text-slate-500 mb-1.5">Action log</div>
          <ul className="space-y-1 text-xs">
            {[...i.history].reverse().map((h, k) => (
              <li key={k} className="flex gap-2"><span className="text-slate-500 font-mono">{clock(h.ts)}</span><span className="text-slate-300">{h.note}</span></li>
            ))}
          </ul>
          {broadcasts.length > 0 && (
            <details className="mt-2 text-xs">
              <summary className="cursor-pointer text-orange-300">{broadcasts.length} warning(s) broadcast — view last</summary>
              <pre className="whitespace-pre-wrap mt-1 bg-slate-950 border border-slate-800 rounded p-2 text-slate-300 font-sans">{broadcasts[0].text}</pre>
            </details>
          )}
        </div>
      )}
    </div>
  )
}

function Row({ k, v }) {
  return <><span className="text-slate-400">{k}</span><span className="text-right text-slate-200 tabular-nums">{v}</span></>
}

function ActionBtn({ children, icon: Icon, cls, disabled, onClick }) {
  return (
    <button disabled={disabled} onClick={onClick} className={`${cls} text-white text-xs font-medium rounded-md px-2.5 py-2 flex items-center justify-center gap-1.5 disabled:opacity-35 disabled:cursor-not-allowed transition`}>
      <Icon className="w-3.5 h-3.5" />{children}
    </button>
  )
}

function Gauge({ value, color }) {
  const r = 26
  const c = 2 * Math.PI * r
  return (
    <div className="relative w-16 h-16 shrink-0" aria-label={`Severity ${value} of 100`}>
      <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
        <circle cx="32" cy="32" r={r} fill="none" stroke="#1e293b" strokeWidth="6" />
        <circle cx="32" cy="32" r={r} fill="none" stroke={color} strokeWidth="6" strokeLinecap="round" strokeDasharray={`${(value / 100) * c} ${c}`} style={{ transition: 'stroke-dasharray .5s' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-lg font-bold leading-none" style={{ color }}>{value}</span>
        <span className="text-[9px] text-slate-500">/100</span>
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
  const d = pts.map((p, k) => `${k ? 'L' : 'M'}${x(p.timestamp).toFixed(1)},${y(p.score).toFixed(1)}`).join(' ')
  return (
    <div>
      <div className="text-[10px] text-slate-500 mb-0.5">Normalized reading score over time</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-12">
        {[35, 60, 80].map((g) => <line key={g} x1="0" x2={W} y1={y(g)} y2={y(g)} stroke="#334155" strokeDasharray="2 3" />)}
        <path d={d} fill="none" stroke="#f97316" strokeWidth="1.5" />
        {pts.map((p) => <circle key={p.id} cx={x(p.timestamp)} cy={y(p.score)} r="2.5" fill={SOURCES[p.source].color} />)}
      </svg>
    </div>
  )
}
