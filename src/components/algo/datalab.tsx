// Machine-learning visualisers: k-means clustering and gradient descent fitting a line.
// Frames are computed up front as plain data (pure functions below), then the player steps through them.
import { useId, useMemo, useState } from 'react'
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
const gauss = (r: () => number) => Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(2 * Math.PI * r())
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const newSeed = () => 1 + Math.floor(Math.random() * 1e9)

/* ---------------------------------------------------------------- k-means */

interface Pt { x: number; y: number }
type KPreset = 'blobs' | 'overlap' | 'ring' | 'random'

function kmeansData(preset: KPreset, seed: number): Pt[] {
  const r = rng(seed)
  const blob = (cx: number, cy: number, sd: number, n: number) =>
    Array.from({ length: n }, () => ({ x: clamp(cx + gauss(r) * sd, 4, 96), y: clamp(cy + gauss(r) * sd, 4, 96) }))
  if (preset === 'blobs') return [...blob(24, 30, 6, 8), ...blob(74, 28, 6, 8), ...blob(50, 76, 6, 8)]
  if (preset === 'overlap') return [...blob(40, 48, 11, 12), ...blob(62, 54, 11, 12)]
  if (preset === 'ring') {
    const ring = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 16) * 2 * Math.PI, rad = 38 + gauss(r) * 2
      return { x: 50 + rad * Math.cos(a), y: 50 + rad * Math.sin(a) }
    })
    return [...blob(50, 50, 5, 8), ...ring]
  }
  const m = 2 + Math.floor(r() * 3)
  const out: Pt[] = []
  for (let c = 0; c < m; c++) out.push(...blob(15 + r() * 70, 15 + r() * 70, 5 + r() * 8, Math.round(24 / m)))
  return out.slice(0, 24)
}

interface KFrame extends Frame {
  phase: 'init' | 'assign' | 'move' | 'done'
  cents: Pt[]
  prev?: Pt[] // centroids before a move
  assign: number[] // cluster per point, -1 before the first assignment
  iter: number
  inertia?: number
  history: number[] // inertia per iteration so far
}

const d2 = (a: Pt, b: Pt) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const f1 = (n: number) => n.toFixed(1)

function kmeansFrames(pts: Pt[], k: number, initSeed: number): KFrame[] {
  const r = rng(initSeed * 7919 + k)
  const idx: number[] = []
  while (idx.length < Math.min(k, pts.length)) {
    const j = Math.floor(r() * pts.length)
    if (!idx.includes(j)) idx.push(j)
  }
  let cents = idx.map((j) => ({ ...pts[j] }))
  let assign = pts.map(() => -1)
  const history: number[] = []
  const f: KFrame[] = [{ phase: 'init', cents, assign, iter: 0, history: [], line: 1, note: `Pick ${k} starting centroids (the big diamonds). Here we copy ${k} random points; a different start can give a different final answer.` }]
  for (let iter = 1; iter <= 20; iter++) {
    const next = pts.map((p) => {
      let best = 0
      for (let c = 1; c < cents.length; c++) if (d2(p, cents[c]) < d2(p, cents[best])) best = c
      return best
    })
    const changed = next.filter((c, i) => c !== assign[i]).length
    assign = next
    const inertia = pts.reduce((s, p, i) => s + d2(p, cents[assign[i]]), 0)
    history.push(inertia)
    if (iter > 1 && changed === 0) {
      f.push({ phase: 'done', cents, assign, iter, inertia, history: [...history], line: 6, note: `No point changed cluster, so k-means has converged after ${iter - 1} update${iter > 2 ? 's' : ''}. Final inertia ${f1(inertia)}. It only promises a local best: try "New start" to see if another start does better.` })
      return f
    }
    f.push({ phase: 'assign', cents, assign, iter, inertia, history: [...history], line: 3, note: `Iteration ${iter}: colour every point by its nearest centroid. ${iter === 1 ? 'All points' : `${changed} point${changed === 1 ? '' : 's'}`} changed cluster. Inertia (sum of squared distances to own centroid) = ${f1(inertia)}.` })
    const prev = cents
    cents = cents.map((c, ci) => {
      const mine = pts.filter((_, i) => assign[i] === ci)
      if (!mine.length) return c // an empty cluster keeps its centroid
      return { x: mine.reduce((s, p) => s + p.x, 0) / mine.length, y: mine.reduce((s, p) => s + p.y, 0) / mine.length }
    })
    const moved = Math.max(...cents.map((c, ci) => Math.sqrt(d2(c, prev[ci]))))
    f.push({ phase: 'move', cents, prev, assign, iter, inertia, history: [...history], line: 4, note: `Move each centroid to the mean (average x, average y) of its points. The biggest move was ${f1(moved)} units. Moving to the mean can only lower the inertia.` })
  }
  return f
}

const KLINES = [
  'pick k starting centroids',
  'repeat:',
  '  assign each point to its nearest centroid',
  '  move each centroid to the mean of its points',
  '  inertia = sum of squared distances',
  'until no point changes cluster',
]
const KPRESETS: [KPreset, string, number][] = [['blobs', '3 clear blobs', 3], ['overlap', '2 overlapping', 2], ['ring', 'Ring (k-means fails)', 2]]
const PRESET_SEED: Record<KPreset, number> = { blobs: 11, overlap: 23, ring: 5, random: 1 }

export function KMeansLab() {
  const [preset, setPreset] = useState<KPreset>('blobs')
  const [seed, setSeed] = useState(PRESET_SEED.blobs)
  const [k, setK] = useState(3)
  const [init, setInit] = useState(1)
  const pts = useMemo(() => kmeansData(preset, seed), [preset, seed])
  const frames = useMemo(() => kmeansFrames(pts, k, init), [pts, k, init])
  const st = useStepper(frames)
  const fr = st.frame
  const S = 2.8 // 0..100 data units -> 0..280 px
  const pick = (p: KPreset, kk: number) => { setPreset(p); setSeed(PRESET_SEED[p]); setK(kk); setInit(1) }
  return (
    <div className="sc">
      <div className="sc-row">
        <div className="sc-chips" role="group" aria-label="Data presets">
          {KPRESETS.map(([p, label, kk]) => <button key={p} className="btn small" aria-pressed={preset === p} onClick={() => pick(p, kk)}>{label}</button>)}
          <button className="btn small" aria-pressed={preset === 'random'} onClick={() => { setPreset('random'); setSeed(newSeed()) }}>Random</button>
        </div>
        <label className="sc-field">k (clusters)
          <select value={k} onChange={(e) => setK(Number(e.target.value))} aria-label="Number of clusters k">
            {[2, 3, 4, 5].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
        </label>
        <button className="btn small" onClick={() => setInit((x) => x + 1)}>New start</button>
      </div>
      <Controls s={st} />
      <div className="sc-split">
        <svg className="sc-svg" viewBox="0 0 280 280" width={280} height={280} role="img"
          aria-label={`${pts.length} points, ${k} centroids, iteration ${fr.iter}, phase ${fr.phase}`}>
          <rect x={0} y={0} width={280} height={280} className="sc-plot" />
          {fr.phase !== 'init' && pts.map((p, i) => fr.assign[i] >= 0 && (
            <line key={`l${i}`} x1={p.x * S} y1={p.y * S} x2={fr.cents[fr.assign[i]].x * S} y2={fr.cents[fr.assign[i]].y * S} className={`sc-link sc-k${fr.assign[i]}`} />
          ))}
          {pts.map((p, i) => <circle key={i} cx={p.x * S} cy={p.y * S} r={5} className={`sc-pt ${fr.assign[i] >= 0 ? `sc-k${fr.assign[i]}` : 'sc-none'}`} />)}
          {fr.phase === 'move' && fr.prev?.map((c, ci) => (
            <line key={`m${ci}`} x1={c.x * S} y1={c.y * S} x2={fr.cents[ci].x * S} y2={fr.cents[ci].y * S} className="sc-move" />
          ))}
          {fr.cents.map((c, ci) => (
            <rect key={`c${ci}`} x={c.x * S - 8} y={c.y * S - 8} width={16} height={16} transform={`rotate(45 ${c.x * S} ${c.y * S})`} className={`sc-cent sc-k${ci}`} />
          ))}
        </svg>
        <div className="sc-side">
          <div className={`sc-verdict ${fr.phase === 'done' ? 'ok' : ''}`} role="status">
            {fr.phase === 'done' ? 'Converged' : fr.phase === 'init' ? 'Start' : `Iteration ${fr.iter}: ${fr.phase === 'assign' ? 'assign' : 'update'}`}
          </div>
          <Pseudo lines={KLINES} active={fr.line} />
          <MiniChart values={fr.history} label="Inertia per iteration" />
          {fr.phase === 'done' && preset === 'ring' && (
            <p className="sc-warn small">k-means cuts straight across the ring instead of separating the centre from the ring: it assumes round, similar-sized blobs. Density-based methods such as DBSCAN handle shapes like this.</p>
          )}
        </div>
      </div>
      <Note>{fr.note}</Note>
    </div>
  )
}

/** Tiny line chart of a series. log=true plots log10 (for losses that explode). */
export function MiniChart({ values, label, log = false }: { values: number[]; label: string; log?: boolean }) {
  const W = 260, H = 90, P = 6
  const v = values.map((x) => (log ? Math.log10(Math.max(x, 1e-9)) : x))
  const lo = Math.min(...v), hi = Math.max(...v)
  const n = Math.max(values.length, 2)
  const X = (i: number) => P + (i / (n - 1)) * (W - 2 * P)
  const Y = (y: number) => (hi === lo ? H / 2 : H - P - ((y - lo) / (hi - lo)) * (H - 2 * P))
  return (
    <figure className="sc-mini">
      <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img" aria-label={`${label}: ${values.length ? values.map((x) => x.toPrecision(3)).join(', ') : 'no data yet'}`}>
        <rect x={0} y={0} width={W} height={H} className="sc-plot" />
        {v.length > 1 && <polyline points={v.map((y, i) => `${X(i)},${Y(y)}`).join(' ')} className="sc-curve" />}
        {v.map((y, i) => <circle key={i} cx={X(i)} cy={Y(y)} r={2.5} className="sc-dot" />)}
      </svg>
      <figcaption className="small muted">{label}{log ? ' (log scale)' : ''}{values.length ? `: latest ${values[values.length - 1].toPrecision(4)}` : ''}</figcaption>
    </figure>
  )
}

/* ---------------------------------------------------------- gradient descent */

type GPreset = 'rising' | 'falling' | 'noisy' | 'random'
function lineData(preset: GPreset, seed: number): Pt[] {
  const r = rng(seed)
  const [b, w, noise] = preset === 'rising' ? [2, 6, 0.6] : preset === 'falling' ? [8, -5, 0.6] : preset === 'noisy' ? [3, 3, 1.8] : [1 + r() * 6, -6 + r() * 12, 0.4 + r()]
  return Array.from({ length: 12 }, (_, i) => {
    const x = i / 11
    return { x, y: b + w * x + gauss(r) * noise }
  })
}

interface GFrame extends Frame {
  w: number; b: number; loss: number; step: number
  gw?: number; gb?: number
  history: number[]
  status: 'run' | 'done' | 'diverged'
}

const mse = (pts: Pt[], w: number, b: number) => pts.reduce((s, p) => s + (w * p.x + b - p.y) ** 2, 0) / pts.length

/** Closed-form least-squares line, for the dashed "best possible" line. */
function bestLine(pts: Pt[]) {
  const n = pts.length, mx = pts.reduce((s, p) => s + p.x, 0) / n, my = pts.reduce((s, p) => s + p.y, 0) / n
  const w = pts.reduce((s, p) => s + (p.x - mx) * (p.y - my), 0) / pts.reduce((s, p) => s + (p.x - mx) ** 2, 0)
  return { w, b: my - w * mx }
}

const f3 = (n: number) => (Math.abs(n) >= 1e4 ? n.toExponential(2) : n.toFixed(3))

function gdFrames(pts: Pt[], lr: number, steps = 50): GFrame[] {
  let w = 0, b = 0
  const l0 = mse(pts, w, b)
  const history = [l0]
  const f: GFrame[] = [{ w, b, loss: l0, step: 0, history: [l0], status: 'run', line: 1, note: `Start with the flat line w = 0, b = 0. Its loss (mean squared error) is ${f3(l0)}. Learning rate = ${lr}.` }]
  const best = bestLine(pts), lBest = mse(pts, best.w, best.b)
  for (let s = 1; s <= steps; s++) {
    const n = pts.length
    const gw = (2 / n) * pts.reduce((a, p) => a + (w * p.x + b - p.y) * p.x, 0)
    const gb = (2 / n) * pts.reduce((a, p) => a + (w * p.x + b - p.y), 0)
    w -= lr * gw; b -= lr * gb
    const loss = mse(pts, w, b)
    const up = loss > history[history.length - 1]
    history.push(loss)
    if (!Number.isFinite(loss) || loss > l0 * 1000) {
      f.push({ w, b, loss, step: s, gw, gb, history: [...history], status: 'diverged', line: 5, note: `Step ${s}: loss is now ${f3(loss)}, over 1000 times where it started. The learning rate is too big: each step jumps right over the bottom of the valley and lands higher up the other side, the slope there is steeper, so the next jump is even bigger. Stopped. Try a smaller rate.` })
      return f
    }
    const last = s === steps
    const note = last
      ? `After ${steps} steps: w = ${f3(w)}, b = ${f3(b)}, loss ${f3(loss)}. The best possible line (dashed) has loss ${f3(lBest)}. ${loss - lBest < 0.02 * Math.max(lBest, 0.1) ? 'Gradient descent has found it.' : 'Still some way to go: the rate is small, so each step is tiny. It would get there, but slowly.'}`
      : `Step ${s}: gradient dL/dw = ${f3(gw)}, dL/db = ${f3(gb)}. Step downhill: w -= ${lr} x ${f3(gw)}, b -= ${lr} x ${f3(gb)}. Loss ${f3(loss)}${up ? ', which went UP: the step overshot the bottom.' : '.'}`
    f.push({ w, b, loss, step: s, gw, gb, history: [...history], status: last ? 'done' : 'run', line: last ? 6 : up ? 5 : 4, note })
  }
  return f
}

const GLINES = [
  'w = 0, b = 0',
  'repeat for each step:',
  '  dw = 2/n * sum((w*x + b - y) * x);  db = 2/n * sum(w*x + b - y)',
  '  w = w - lr * dw;  b = b - lr * db',
  '  if loss grows every step: lr is too big (diverging)',
  'return w, b',
]
const GPRESETS: [GPreset, string][] = [['rising', 'Rising'], ['falling', 'Falling'], ['noisy', 'Noisy']]
const RATES: [number, string][] = [[0.05, '0.05 (too slow)'], [0.5, '0.5 (good)'], [1, '1.0 (diverges)']]

export function GradientDescentLab() {
  const [preset, setPreset] = useState<GPreset>('rising')
  const [seed, setSeed] = useState(7)
  const [lr, setLr] = useState(0.5)
  const pts = useMemo(() => lineData(preset, seed), [preset, seed])
  const frames = useMemo(() => gdFrames(pts, lr), [pts, lr])
  const best = useMemo(() => bestLine(pts), [pts])
  const st = useStepper(frames)
  const fr = st.frame
  const clip = useId().replace(/:/g, '')
  const ys = pts.map((p) => p.y)
  const ylo = Math.floor(Math.min(0, ...ys) - 1), yhi = Math.ceil(Math.max(...ys) + 1)
  const W = 300, H = 220, P = 26
  const X = (x: number) => P + x * (W - P - 8)
  const Y = (y: number) => H - P - ((y - ylo) / (yhi - ylo)) * (H - P - 8)
  return (
    <div className="sc">
      <div className="sc-row">
        <div className="sc-chips" role="group" aria-label="Data presets">
          {GPRESETS.map(([p, label]) => <button key={p} className="btn small" aria-pressed={preset === p} onClick={() => { setPreset(p); setSeed(7) }}>{label}</button>)}
          <button className="btn small" aria-pressed={preset === 'random'} onClick={() => { setPreset('random'); setSeed(newSeed()) }}>Random</button>
        </div>
        <div className="seg" role="group" aria-label="Learning rate">
          {RATES.map(([v, label]) => <button key={v} aria-pressed={lr === v} onClick={() => setLr(v)}>{label}</button>)}
        </div>
      </div>
      <Controls s={st} />
      <div className="sc-split">
        <svg className="sc-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H} role="img"
          aria-label={`Step ${fr.step}: line y = ${f3(fr.w)} x + ${f3(fr.b)}, loss ${f3(fr.loss)}`}>
          <defs><clipPath id={clip}><rect x={P} y={8} width={W - P - 8} height={H - P - 8} /></clipPath></defs>
          <rect x={P} y={8} width={W - P - 8} height={H - P - 8} className="sc-plot" />
          <text x={P - 4} y={Y(yhi) + 4} className="sc-axis" textAnchor="end">{yhi}</text>
          <text x={P - 4} y={Y(ylo)} className="sc-axis" textAnchor="end">{ylo}</text>
          <text x={X(0)} y={H - 10} className="sc-axis">0</text>
          <text x={X(1)} y={H - 10} className="sc-axis" textAnchor="end">x = 1</text>
          <g clipPath={`url(#${clip})`}>
            <line x1={X(0)} y1={Y(best.b)} x2={X(1)} y2={Y(best.w + best.b)} className="sc-best" />
            {pts.map((p, i) => <line key={i} x1={X(p.x)} y1={Y(p.y)} x2={X(p.x)} y2={Y(fr.w * p.x + fr.b)} className="sc-resid" />)}
            <line x1={X(0)} y1={Y(fr.b)} x2={X(1)} y2={Y(fr.w + fr.b)} className={`sc-fit ${fr.status}`} />
          </g>
          {pts.map((p, i) => <circle key={i} cx={X(p.x)} cy={Y(p.y)} r={4.5} className="sc-pt sc-k0" />)}
        </svg>
        <div className="sc-side">
          <div className={`sc-verdict ${fr.status === 'diverged' ? 'fail' : fr.status === 'done' ? 'ok' : ''}`} role="status">
            {fr.status === 'diverged' ? 'Diverged' : `Step ${fr.step}`}: w = {f3(fr.w)}, b = {f3(fr.b)}, loss = {f3(fr.loss)}
          </div>
          <Pseudo lines={GLINES} active={fr.line} />
          <MiniChart values={fr.history} label="Loss per step" log />
          <p className="small muted">Red lines are the errors; the loss is the average of their squares. Dashed: the best possible line.</p>
        </div>
      </div>
      <Note>{fr.note}</Note>
    </div>
  )
}
