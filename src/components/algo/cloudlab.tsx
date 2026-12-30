// Cloud visualisers: load-balancing policies and a target-tracking autoscaler (the Kubernetes HPA rule).
// Frames are computed up front as plain data (pure functions below), then the player steps through them.
import { useMemo, useState } from 'react'
import { useStepper, Controls, Pseudo, Note, type Frame } from './kit'
import './setC.css'

/** Small seeded random generator (mulberry32) so presets always look the same. */
function rng(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
const newSeed = () => 1 + Math.floor(Math.random() * 1e9)

/* ------------------------------------------------------------ load balancer */

interface Req { id: number; arrive: number; dur: number }
type Policy = 'rr' | 'lc'
type LbPreset = 'long3' | 'equal' | 'burst' | 'random'
const SLOTS = 2 // each server works on 2 requests at once; extra ones wait in that server's queue

function lbRequests(preset: LbPreset, seed: number): Req[] {
  if (preset === 'long3') return Array.from({ length: 15 }, (_, i) => ({ id: i + 1, arrive: i, dur: i % 3 === 0 ? 7 : 1 }))
  if (preset === 'equal') return Array.from({ length: 12 }, (_, i) => ({ id: i + 1, arrive: i, dur: 2 }))
  if (preset === 'burst') return [6, 1, 1, 6, 1, 1, 6, 1, 1, 2, 5, 1].map((dur, i) => ({ id: i + 1, arrive: i < 9 ? Math.floor(i / 3) : 5 + i - 9, dur }))
  const r = rng(seed)
  return Array.from({ length: 14 }, () => ({ arrive: Math.floor(r() * 11), dur: 1 + Math.floor(r() * 8) }))
    .sort((a, b) => a.arrive - b.arrive).map((q, i) => ({ id: i + 1, ...q }))
}

interface SrvState { run: { id: number; left: number; long: boolean }[]; queue: number[] }
interface LbFrame extends Frame {
  t: number
  servers: SrvState[]
  assigned: { id: number; srv: number }[]
  finished: number[]
  done: boolean
}
interface LbStats { maxConn: number; totalWait: number; maxWait: number; finish: number }

function lbSimulate(reqs: Req[], n: number, policy: Policy): { frames: LbFrame[]; stats: LbStats } {
  const srv = Array.from({ length: n }, () => ({ run: [] as { id: number; end: number }[], queue: [] as number[] }))
  const byId = new Map(reqs.map((q) => [q.id, q]))
  const longCut = Math.max(...reqs.map((q) => q.dur)) * 0.6
  const start = new Map<number, number>()
  let rr = 0, maxConn = 0, doneCount = 0, t = 0
  const frames: LbFrame[] = []
  const name = policy === 'rr' ? 'Round robin' : 'Least connections'
  const snap = (): SrvState[] => srv.map((s) => ({
    run: s.run.map((x) => ({ id: x.id, left: x.end - t, long: byId.get(x.id)!.dur >= longCut })), queue: [...s.queue],
  }))
  frames.push({ t: -1, servers: snap(), assigned: [], finished: [], done: false, line: 1, note: `${name} with ${n} servers. Each server works on ${SLOTS} requests at a time; extra requests wait in that server's queue. Press play.` })
  while (doneCount < reqs.length && t < 200) {
    const finished: number[] = []
    for (const s of srv) {
      for (const x of s.run.filter((x) => x.end <= t)) finished.push(x.id)
      s.run = s.run.filter((x) => x.end > t)
      while (s.run.length < SLOTS && s.queue.length) {
        const id = s.queue.shift()!
        start.set(id, t); s.run.push({ id, end: t + byId.get(id)!.dur })
      }
    }
    doneCount += finished.length
    const assigned: { id: number; srv: number }[] = []
    for (const q of reqs.filter((q) => q.arrive === t)) {
      let k: number
      if (policy === 'rr') { k = rr; rr = (rr + 1) % n } else {
        k = 0
        for (let j = 1; j < n; j++) if (srv[j].run.length + srv[j].queue.length < srv[k].run.length + srv[k].queue.length) k = j
      }
      if (srv[k].run.length < SLOTS) { start.set(q.id, t); srv[k].run.push({ id: q.id, end: t + q.dur }) } else srv[k].queue.push(q.id)
      assigned.push({ id: q.id, srv: k })
    }
    for (const s of srv) maxConn = Math.max(maxConn, s.run.length + s.queue.length)
    const all = doneCount === reqs.length
    const parts: string[] = []
    if (finished.length) parts.push(`finished: ${finished.map((i) => `#${i}`).join(', ')}`)
    for (const a of assigned) {
      const q = byId.get(a.id)!, s = srv[a.srv]
      const waiting = s.queue.includes(a.id)
      parts.push(`#${a.id} (${q.dur} tick${q.dur > 1 ? 's' : ''}) to S${a.srv + 1}${policy === 'rr' ? ' (its turn)' : ' (fewest connections)'}${waiting ? ', which is full, so it waits' : ''}`)
    }
    frames.push({ t, servers: snap(), assigned, finished, done: all, line: assigned.length ? (policy === 'rr' ? 3 : 4) : finished.length ? 6 : 2, note: all ? `t = ${t}: the last request finished. Compare the two policies below.` : `t = ${t}: ${parts.join('; ') || 'nothing arrives or finishes'}.` })
    if (all) break
    t++
  }
  const waits = reqs.map((q) => (start.get(q.id) ?? q.arrive) - q.arrive)
  return { frames, stats: { maxConn, totalWait: waits.reduce((a, b) => a + b, 0), maxWait: Math.max(...waits), finish: t } }
}

const LBLINES = [
  'servers = [S1, S2, ...]; next = 0',
  'for each tick: finish ended requests, start queued ones',
  '  round robin: send to servers[next]; next = (next + 1) % n',
  '  least connections: send to the server with fewest active + queued',
  '  if that server has a free slot: start, else queue there',
  '  a finished request frees a slot',
]
const LBPRESETS: [LbPreset, string][] = [['long3', 'Every 3rd is long'], ['burst', 'Burst'], ['equal', 'All equal']]

export function LoadBalancerLab() {
  const [preset, setPreset] = useState<LbPreset>('long3')
  const [seed, setSeed] = useState(1)
  const [n, setN] = useState(3)
  const [policy, setPolicy] = useState<Policy>('rr')
  const reqs = useMemo(() => lbRequests(preset, seed), [preset, seed])
  const both = useMemo(() => ({ rr: lbSimulate(reqs, n, 'rr'), lc: lbSimulate(reqs, n, 'lc') }), [reqs, n])
  const st = useStepper(both[policy].frames)
  const fr = st.frame
  const maxBar = Math.max(4, both.rr.stats.maxConn, both.lc.stats.maxConn)
  return (
    <div className="sc">
      <div className="sc-row">
        <div className="sc-chips" role="group" aria-label="Request presets">
          {LBPRESETS.map(([p, label]) => <button key={p} className="btn small" aria-pressed={preset === p} onClick={() => setPreset(p)}>{label}</button>)}
          <button className="btn small" aria-pressed={preset === 'random'} onClick={() => { setPreset('random'); setSeed(newSeed()) }}>Random</button>
        </div>
        <div className="seg" role="group" aria-label="Balancing policy">
          <button aria-pressed={policy === 'rr'} onClick={() => setPolicy('rr')}>Round robin</button>
          <button aria-pressed={policy === 'lc'} onClick={() => setPolicy('lc')}>Least connections</button>
        </div>
        <label className="sc-field">Servers
          <select value={n} onChange={(e) => setN(Number(e.target.value))} aria-label="Number of servers">
            <option value={3}>3</option><option value={4}>4</option>
          </select>
        </label>
      </div>
      <div className="sc-reqs" aria-label="Incoming requests">
        {reqs.map((q) => {
          const a = fr.assigned.find((x) => x.id === q.id)
          return <span key={q.id} className={`sc-req${q.arrive <= fr.t ? ' gone' : ''}${a ? ' now' : ''}`} title={`arrives t=${q.arrive}, lasts ${q.dur}`}>#{q.id}<small>t{q.arrive}·{q.dur}</small></span>
        })}
      </div>
      <Controls s={st} />
      <div className="sc-split">
        <div className="sc-servers" role="img" aria-label={fr.servers.map((s, k) => `S${k + 1}: ${s.run.length} running, ${s.queue.length} waiting`).join('; ')}>
          {fr.servers.map((s, k) => {
            const conn = s.run.length + s.queue.length
            const hit = fr.assigned.some((a) => a.srv === k)
            return (
              <div key={k} className={`sc-srv${hit ? ' hit' : ''}`}>
                <div className="sc-bar" style={{ height: `calc(${(conn / maxBar).toFixed(3)} * (100% - 40px))` }} data-over={s.queue.length > 0} />
                <div className="sc-srvlist">
                  {s.queue.map((id) => <span key={`q${id}`} className="sc-job wait">#{id}</span>)}
                  {s.run.map((x) => <span key={x.id} className={`sc-job${x.long ? ' long' : ''}`}>#{x.id}<small>{x.left}</small></span>)}
                </div>
                <b className="mono">S{k + 1}</b><span className="small muted">{conn} conn</span>
              </div>
            )
          })}
        </div>
        <div className="sc-side">
          <div className="sc-verdict" role="status">{fr.t < 0 ? 'Ready' : `t = ${fr.t}`}{fr.done ? ': all done' : ''}</div>
          <Pseudo lines={LBLINES} active={fr.line} />
          <p className="small muted">Solid chips are running (small number = ticks left, orange = long job); outlined chips wait in the queue.</p>
        </div>
      </div>
      <Note>{fr.note}</Note>
      {fr.done && (
        <table className="sc-table">
          <caption className="small muted">Same requests, both policies</caption>
          <thead><tr><th scope="col">Policy</th><th scope="col">Max connections on one server</th><th scope="col">Total waiting (ticks)</th><th scope="col">Longest wait</th><th scope="col">All done at</th></tr></thead>
          <tbody>
            {(['rr', 'lc'] as const).map((p) => {
              const s = both[p].stats, o = both[p === 'rr' ? 'lc' : 'rr'].stats
              return (
                <tr key={p} className={p === policy ? 'cur' : ''}>
                  <th scope="row">{p === 'rr' ? 'Round robin' : 'Least connections'}</th>
                  <td className={s.maxConn < o.maxConn ? 'win' : ''}>{s.maxConn}</td>
                  <td className={s.totalWait < o.totalWait ? 'win' : ''}>{s.totalWait}</td>
                  <td className={s.maxWait < o.maxWait ? 'win' : ''}>{s.maxWait}</td>
                  <td className={s.finish < o.finish ? 'win' : ''}>t = {s.finish}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      )}
      {fr.done && JSON.stringify(both.rr.stats) === JSON.stringify(both.lc.stats) && (
        <p className="small muted">Same result for both: when requests are alike, round robin is already fair. Least connections pays off when request lengths differ.</p>
      )}
    </div>
  )
}

/* ---------------------------------------------------------------- autoscaler */

type AsPreset = 'fest' | 'steady' | 'climb' | 'random'
/** Load per time step, in "% of one server's CPU" (250 = two and a half servers' worth of work). */
function trafficCurve(preset: AsPreset, seed: number): number[] {
  const r = rng(seed)
  const jitter = (a: number) => Math.round(a + (r() - 0.5) * 30)
  if (preset === 'fest') return Array.from({ length: 24 }, (_, t) => jitter(t < 16 ? 90 + t * 4 : t === 16 ? 300 : t <= 20 ? [720, 860, 900, 780][t - 17] : 260 - (t - 21) * 50))
  if (preset === 'steady') return Array.from({ length: 24 }, () => jitter(300))
  if (preset === 'climb') return Array.from({ length: 24 }, (_, t) => jitter(100 + t * 28))
  let v = 150 + r() * 200
  return Array.from({ length: 24 }, () => { v = Math.max(40, Math.min(900, v + (r() - 0.45) * 160)); return Math.round(v) })
}

interface AsRow { t: number; load: number; reps: number; util: number; action: 'out' | 'in' | 'hold' | 'tol' | 'cool' | 'cap'; next: number }
interface AsFrame extends Frame { rows: AsRow[] }
interface AsOpts { target: number; min: number; max: number; cooldown: number }

function autoscaleFrames(load: number[], o: AsOpts): AsFrame[] {
  let reps = o.min, last = -Infinity
  const rows: AsRow[] = []
  const f: AsFrame[] = [{ rows: [], line: 1, note: `Start with ${reps} servers (the minimum). Target ${o.target}% CPU per server, limits ${o.min}..${o.max}, scale-in cooldown ${o.cooldown} step${o.cooldown === 1 ? '' : 's'}.` }]
  load.forEach((L, t) => {
    const util = L / reps
    const ratio = util / o.target
    let next = reps, action: AsRow['action'] = 'hold', line = 3
    let why: string
    const raw = Math.ceil(reps * ratio)
    if (Math.abs(ratio - 1) <= 0.1) { action = 'tol'; why = `ratio ${ratio.toFixed(2)} is within 10% of 1, so do nothing (avoids flapping).` } else {
      const desired = Math.max(o.min, Math.min(o.max, raw))
      line = 4
      if (desired > reps) { next = desired; action = 'out'; last = t; why = `desired = ceil(${reps} x ${ratio.toFixed(2)}) = ${raw}${raw !== desired ? `, capped at max ${o.max}` : ''}. Scale OUT to ${next}; new servers are ready next step.` } else if (desired < reps) {
        if (t - last < o.cooldown) { action = 'cool'; line = 5; why = `desired = ${desired}, but the last scaling was only ${t - last} step${t - last === 1 ? '' : 's'} ago (cooldown ${o.cooldown}), so wait before removing servers.` } else { next = desired; action = 'in'; last = t; why = `desired = ceil(${reps} x ${ratio.toFixed(2)}) = ${raw}${raw !== desired ? `, raised to min ${o.min}` : ''}. Scale IN to ${next}.` }
      } else if (raw === reps) { why = `desired = ceil(${reps} x ${ratio.toFixed(2)}) = ${raw}, the same as now, so nothing changes.` } else { action = 'cap'; why = `desired = ${raw}, but the ${raw > reps ? `max of ${o.max}` : `min of ${o.min}`} keeps it at ${reps}.` }
    }
    rows.push({ t, load: L, reps, util, action, next })
    const over = util > 100 ? ` OVERLOADED: each server would need ${Math.round(util)}% CPU, so requests slow down or fail.` : ''
    f.push({ rows: [...rows], line: action === 'out' || action === 'in' ? 6 : line, note: `Step ${t + 1}: load ${L}% over ${reps} server${reps > 1 ? 's' : ''} = ${Math.round(util)}% each (target ${o.target}%).${over} ${why}` })
    reps = next
  })
  const outs = rows.filter((r) => r.action === 'out').length, ins = rows.filter((r) => r.action === 'in').length, ov = rows.filter((r) => r.util > 100).length
  f.push({ rows, line: 6, note: `Day over: ${outs} scale-out and ${ins} scale-in event${ins === 1 ? '' : 's'}, ${ov} overloaded step${ov === 1 ? '' : 's'}, ${rows.reduce((s, r) => s + r.reps, 0)} server-steps paid for. A lower target or a bigger minimum buys headroom for sudden spikes at a higher bill.` })
  return f
}

const ASLINES = [
  'replicas = min',
  'each step: utilisation = load / replicas',
  '  if |utilisation / target - 1| <= 0.1: do nothing',
  '  desired = clamp(ceil(replicas * utilisation / target), min, max)',
  '  if desired < replicas and last scale < cooldown ago: wait',
  '  replicas = desired (takes effect next step)',
]
const ASPRESETS: [AsPreset, string][] = [['fest', 'Fest-night spike'], ['steady', 'Steady'], ['climb', 'Slow climb']]

export function AutoscalerLab() {
  const [preset, setPreset] = useState<AsPreset>('fest')
  const [seed, setSeed] = useState(3)
  const [target, setTarget] = useState(60)
  const [cooldown, setCooldown] = useState(3)
  const load = useMemo(() => trafficCurve(preset, seed), [preset, seed])
  const frames = useMemo(() => autoscaleFrames(load, { target, min: 2, max: 10, cooldown }), [load, target, cooldown])
  const st = useStepper(frames)
  const fr = st.frame
  const W = 504, H = 230, P = 28, BW = (W - P - 6) / 24
  const top = Math.ceil(Math.max(10, ...load.map((l) => l / 100)) + 1)
  const Y = (v: number) => H - 22 - (v / top) * (H - 40)
  const X = (t: number) => P + t * BW
  return (
    <div className="sc">
      <div className="sc-row">
        <div className="sc-chips" role="group" aria-label="Traffic presets">
          {ASPRESETS.map(([p, label]) => <button key={p} className="btn small" aria-pressed={preset === p} onClick={() => { setPreset(p); setSeed(3) }}>{label}</button>)}
          <button className="btn small" aria-pressed={preset === 'random'} onClick={() => { setPreset('random'); setSeed(newSeed()) }}>Random</button>
        </div>
        <label className="sc-field">Target CPU
          <select value={target} onChange={(e) => setTarget(Number(e.target.value))} aria-label="Target CPU per server">
            {[50, 60, 70, 80].map((v) => <option key={v} value={v}>{v}%</option>)}
          </select>
        </label>
        <label className="sc-field">Scale-in cooldown
          <select value={cooldown} onChange={(e) => setCooldown(Number(e.target.value))} aria-label="Scale-in cooldown in steps">
            {[0, 3, 5].map((v) => <option key={v} value={v}>{v} steps</option>)}
          </select>
        </label>
      </div>
      <Controls s={st} />
      <svg className="sc-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img"
        aria-label={`Servers and load over ${fr.rows.length} of 24 steps`}>
        <rect x={P} y={18} width={W - P - 6} height={H - 40} className="sc-plot" />
        {[0, Math.round(top / 2), top].map((v) => <text key={v} x={P - 4} y={Y(v) + 4} className="sc-axis" textAnchor="end">{v}</text>)}
        <text x={P} y={H - 6} className="sc-axis">step 1</text>
        <text x={W - 6} y={H - 6} className="sc-axis" textAnchor="end">24</text>
        {fr.rows.map((r) => (
          <g key={r.t}>
            {r.util > 100 && <rect x={X(r.t)} y={18} width={BW} height={H - 40} className="sc-over" />}
            <rect x={X(r.t) + 2} y={Y(r.reps)} width={BW - 4} height={Y(0) - Y(r.reps)} className="sc-reps" />
            {r.action === 'out' && <text x={X(r.t) + BW / 2} y={14} className="sc-ev out" textAnchor="middle">▲</text>}
            {r.action === 'in' && <text x={X(r.t) + BW / 2} y={14} className="sc-ev in" textAnchor="middle">▼</text>}
          </g>
        ))}
        <polyline points={load.map((l, t) => `${X(t) + BW / 2},${Y(l / 100)}`).join(' ')} className="sc-ghost" />
        {fr.rows.length > 1 && <polyline points={fr.rows.map((r) => `${X(r.t) + BW / 2},${Y(r.load / 100)}`).join(' ')} className="sc-curve" />}
        {fr.rows.map((r) => <circle key={r.t} cx={X(r.t) + BW / 2} cy={Y(r.load / 100)} r={2.5} className="sc-dot" />)}
      </svg>
      <p className="small muted">Bars: servers running. Line: load in servers' worth of CPU (faded = still to come). ▲ scale out, ▼ scale in, red column = overloaded (above 100% per server).</p>
      <Pseudo lines={ASLINES} active={fr.line} />
      <Note>{fr.note}</Note>
    </div>
  )
}
