// Hashing and sliding windows: two-sum with a drawn hash map, longest unique substring,
// and a brute-force login detector built on the same sliding-window idea.
import { useMemo, useState } from 'react'
import { useStepper, Controls, Pseudo, Note, type Frame } from './kit'
import './setB.css'

/* ---------------- Two sum with a hash map ---------------- */

const NB = 7 // buckets
const bucketOf = (k: number) => ((k % NB) + NB) % NB

interface TFrame extends Frame {
  i: number
  need?: number
  map: [number, number][] // key -> index, insertion order
  look?: number // bucket being looked in
  hit?: number // key found
  ins?: number // key just inserted
  lookups: number
  done?: 'found' | 'none'
  ans?: [number, number]
}

const T_LINES = [
  'seen = {}            # value -> index',
  'for i, x in enumerate(nums):',
  '  need = target - x',
  '  if need in seen:   # one hash lookup',
  '    return [seen[need], i]',
  '  seen[x] = i',
  'return None',
]

function twoSumFrames(nums: number[], target: number): TFrame[] {
  const map = new Map<number, number>()
  const snap = () => [...map.entries()] as [number, number][]
  let lookups = 0
  const f: TFrame[] = [{ i: -1, map: [], lookups, line: 1, note: `We want two positions whose values add up to ${target}. Start with an empty hash map called seen.` }]
  for (let i = 0; i < nums.length; i++) {
    const x = nums[i], need = target - x
    f.push({ i, need, map: snap(), lookups, line: 3, note: `x = ${x}. To reach ${target} we need ${target} − ${x} = ${need}.` })
    lookups++
    const b = bucketOf(need)
    if (map.has(need)) {
      const j = map.get(need)!
      f.push({ i, need, map: snap(), look: b, hit: need, lookups, line: 4, note: `Hash ${need} → bucket ${b}. It is there! ${need} was seen at index ${j}. One lookup, no scanning.` })
      f.push({ i, need, map: snap(), look: b, hit: need, lookups, line: 5, done: 'found', ans: [j, i], note: `Answer: indexes [${j}, ${i}] because ${nums[j]} + ${x} = ${target}. The hash map made ${lookups} lookup${lookups > 1 ? 's' : ''}.` })
      return f
    }
    f.push({ i, need, map: snap(), look: b, lookups, line: 4, note: `Hash ${need} → bucket ${b}. Only that one bucket is checked: ${need} is not there yet.` })
    map.set(x, i)
    f.push({ i, need, map: snap(), ins: x, look: bucketOf(x), lookups, line: 6, note: `Remember x: store ${x} → index ${i} in bucket ${bucketOf(x)}, so a later number can find it.` })
  }
  f.push({ i: nums.length, map: snap(), lookups, line: 7, done: 'none', note: `Reached the end: no two numbers add up to ${target}.` })
  return f
}

function bruteCount(nums: number[], target: number) {
  let c = 0
  for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) { c++; if (nums[i] + nums[j] === target) return c }
  return c
}

const parseNums = (t: string) => t.split(/[\s,]+/).filter(Boolean).map(Number).filter((n) => Number.isFinite(n)).map(Math.trunc).slice(0, 12)
const T_PRESETS: [string, string, number][] = [['Classic', '2, 7, 11, 15', 9], ['Late match', '3, 8, 1, 5, 2, 9, 11, 14', 25], ['Negatives', '-4, 10, 3, -1, 8', 7], ['No answer', '1, 2, 4, 8', 100]]

export function TwoSumHash() {
  const [text, setText] = useState('3, 8, 1, 5, 2, 9, 11, 14')
  const [target, setTarget] = useState(25)
  const nums = useMemo(() => parseNums(text), [text])
  const frames = useMemo(() => twoSumFrames(nums, target), [nums, target])
  const st = useStepper(frames)
  const fr = st.frame
  const n = nums.length
  const brute = bruteCount(nums, target)
  const finalLookups = frames[frames.length - 1].lookups
  const buckets = Array.from({ length: NB }, (_, b) => fr.map.filter(([k]) => bucketOf(k) === b))
  return (
    <div className="sb">
      <div className="sb-row">
        <label className="sb-field grow">Numbers (up to 12)
          <input className="sb-in mono" value={text} onChange={(e) => setText(e.target.value)} aria-label="Numbers, comma separated" />
        </label>
        <label className="sb-field">Target
          <input className="sb-in mono sb-num" type="number" value={target} onChange={(e) => setTarget(Math.trunc(Number(e.target.value) || 0))} aria-label="Target sum" />
        </label>
      </div>
      <div className="sb-chips" role="group" aria-label="Presets">
        {T_PRESETS.map(([name, t, g]) => <button key={name} className="btn small" onClick={() => { setText(t); setTarget(g) }}>{name}</button>)}
      </div>
      <Controls s={st} />
      <div className="sb-cells" aria-label="Array">
        {nums.map((x, k) => {
          const cls = fr.ans?.includes(k) ? 'good' : k === fr.i ? 'cur' : k < fr.i ? 'done' : ''
          return <div key={k} className={`sb-cell ${cls}`}><b className="mono">{x}</b><span className="small muted">i={k}</span></div>
        })}
      </div>
      {fr.need !== undefined && fr.i < n && <p className="small sb-need mono">need = {target} − {nums[fr.i]} = <b>{fr.need}</b>  (bucket = {fr.need} mod {NB} = {bucketOf(fr.need)})</p>}
      <div className="sb-split">
        <div>
          <div className="sb-buckets" aria-label="Hash map buckets">
            {buckets.map((items, b) => (
              <div key={b} className={`sb-bucket${fr.look === b ? (fr.hit !== undefined ? ' hit' : fr.ins !== undefined ? ' ins' : ' look') : ''}`}>
                <span className="sb-bn mono small">{b}</span>
                <div className="sb-bitems">
                  {items.map(([k, v]) => <span key={k} className={`sb-kv mono${fr.hit === k ? ' hit' : ''}${fr.ins === k ? ' ins' : ''}`}>{k} → {v}</span>)}
                </div>
              </div>
            ))}
          </div>
          <p className="small muted">Bucket = value mod {NB}. A lookup only opens one bucket instead of scanning everything.</p>
        </div>
        <Pseudo lines={T_LINES} active={fr.line} />
      </div>
      <Note>{fr.note}</Note>
      <div className="sb-score">
        <div><b>{brute}</b><span>pair checks by brute force (two nested loops) until {frames.at(-1)?.done === 'found' ? 'the answer' : 'giving up'}; worst case n(n−1)/2 = {(n * (n - 1)) / 2}</span></div>
        <div><b>{finalLookups}</b><span>hash map lookups for the same input; worst case n = {n}</span></div>
      </div>
    </div>
  )
}

/* ---------------- Sliding window ---------------- */

interface UFrame extends Frame { l: number; r: number; set: string[]; best: number; bestL: number; dup?: boolean }

const U_LINES = [
  'left = 0; seen = set(); best = 0',
  'for right in range(len(s)):',
  '  while s[right] in seen:',
  '    seen.remove(s[left]); left += 1',
  '  seen.add(s[right])',
  '  best = max(best, right - left + 1)',
  'return best',
]

function uniqueFrames(s: string): UFrame[] {
  const f: UFrame[] = [{ l: 0, r: -1, set: [], best: 0, bestL: 0, line: 1, note: 'The window is s[left..right]. It must never contain a repeated character.' }]
  const seen = new Set<string>()
  let l = 0, best = 0, bestL = 0
  for (let r = 0; r < s.length; r++) {
    const c = s[r]
    while (seen.has(c)) {
      f.push({ l, r, set: [...seen], best, bestL, dup: true, line: 3, note: `'${c}' is already in the window, so the window is not valid. Shrink it from the left.` })
      seen.delete(s[l])
      l++
      f.push({ l, r, set: [...seen], best, bestL, line: 4, note: `Drop '${s[l - 1]}' and move left to ${l}.` })
    }
    seen.add(c)
    const len = r - l + 1
    const better = len > best
    if (better) { best = len; bestL = l }
    f.push({ l, r, set: [...seen], best, bestL, line: better ? 6 : 5, note: `Add '${c}'. Window "${s.slice(l, r + 1)}" has length ${len}.${better ? ` New best: ${best}.` : ` Best is still ${best}.`}` })
  }
  f.push({ l, r: s.length - 1, set: [...seen], best, bestL, line: 7, note: `Done. Longest substring without repeats: "${s.slice(bestL, bestL + best)}" (length ${best}). Each character entered and left the window at most once: O(n).` })
  return f
}

function UniqueMode() {
  const [s, setS] = useState('abcabcbb')
  const frames = useMemo(() => uniqueFrames(s), [s])
  const st = useStepper(frames)
  const fr = st.frame
  return (
    <>
      <div className="sb-row">
        <label className="sb-field">String
          <input className="sb-in mono" value={s} maxLength={20} spellCheck={false} onChange={(e) => setS(e.target.value.slice(0, 20))} aria-label="String to scan" />
        </label>
        <div className="sb-chips" role="group" aria-label="Presets">
          {['abcabcbb', 'pwwkew', 'bbbbb', 'dvdfxyzd'].map((p) => <button key={p} className="btn small mono" onClick={() => setS(p)}>{p}</button>)}
        </div>
      </div>
      <Controls s={st} />
      <div className="sb-cells" aria-label="String with window">
        {s.split('').map((c, k) => {
          const inWin = k >= fr.l && k <= fr.r
          const cls = [inWin ? 'win' : '', k === fr.r && fr.dup ? 'bad' : '', k >= fr.bestL && k < fr.bestL + fr.best ? 'bestu' : ''].join(' ')
          return (
            <div key={k} className={`sb-cell ${cls}`}>
              <b className="mono">{c}</b>
              <span className="small sb-ptr">{k === fr.l && fr.r >= 0 ? 'L' : ''}{k === fr.r ? 'R' : ''}&nbsp;</span>
            </div>
          )
        })}
      </div>
      <div className="sb-row small">
        <span>window set: <span className="mono">{'{'}{fr.set.join(', ')}{'}'}</span></span>
        <span>best so far: <b>{fr.best}</b> {fr.best > 0 && <span className="mono">"{s.slice(fr.bestL, fr.bestL + fr.best)}"</span>}</span>
      </div>
      <Note>{fr.note}</Note>
      <Pseudo lines={U_LINES} active={fr.line} />
    </>
  )
}

interface Ev { t: number; ip: string }
const IPS = ['203.0.113.7', '198.51.100.4', '192.0.2.10']
const EVENTS: Ev[] = [
  [2, 2], [9, 1], [14, 0], [21, 2], [30, 0], [33, 1], [41, 0], [44, 0], [52, 1], [55, 0], [58, 0], [63, 0],
  [70, 2], [77, 1], [81, 1], [84, 1], [88, 1], [96, 2], [104, 1], [112, 0], [118, 2],
].map(([t, k]) => ({ t, ip: IPS[k] }))
const SPAN = 120

interface AFrame extends Frame { k: number; counts: number[]; alerts: { ip: string; t: number }[]; fired?: string; dropped: number }

const A_LINES = [
  'for (t, ip) in failed logins, in time order:',
  '  win[ip].append(t)',
  '  while win[ip][0] < t - WINDOW:  # too old',
  '    win[ip].popleft()',
  '  if len(win[ip]) >= THRESHOLD:',
  '    alert(ip)',
]

function alertFrames(W: number, th: number): AFrame[] {
  const win: Record<string, number[]> = Object.fromEntries(IPS.map((ip) => [ip, []]))
  const alerts: { ip: string; t: number }[] = []
  // what the window shows right now, for every IP (not just the one that just logged in)
  const counts = (k = -1) => IPS.map((ip) => (k < 0 ? 0 : EVENTS.slice(0, k + 1).filter((e) => e.ip === ip && e.t >= EVENTS[k].t - W).length))
  const f: AFrame[] = [{ k: -1, counts: counts(), alerts: [], dropped: 0, line: 1, note: `Rule: alert when one IP has ${th} or more failed logins within ${W} seconds. Watch the window slide along the timeline.` }]
  EVENTS.forEach((e, k) => {
    const q = win[e.ip]
    q.push(e.t)
    let dropped = 0
    while (q[0] < e.t - W) { q.shift(); dropped++ }
    const n = q.length
    const already = alerts.some((a) => a.ip === e.ip)
    const fire = n >= th && !already
    if (fire) alerts.push({ ip: e.ip, t: e.t })
    const base = `t=${e.t}s: failed login from ${e.ip}.`
    const drop = dropped ? ` ${dropped} older failure${dropped > 1 ? 's' : ''} slid out of the window.` : ''
    f.push({
      k, counts: counts(k), alerts: [...alerts], fired: fire ? e.ip : undefined, dropped, line: fire ? 6 : dropped ? 4 : 5,
      note: fire ? `${base}${drop} That is ${n} failures in ${W}s, reaching the threshold of ${th}: ALERT, likely brute force.`
        : `${base}${drop} It has ${n} failure${n > 1 ? 's' : ''} in the last ${W}s${already ? ' (already alerted)' : ` (needs ${th})`}.`,
    })
  })
  const last = f[f.length - 1]
  f.push({ ...last, fired: undefined, line: 1, note: alerts.length ? `End of log. Alerted on ${alerts.map((a) => a.ip).join(', ')}. Try a smaller window or a higher threshold and see who still gets caught.` : 'End of log and no alerts. The rule is too loose for these attackers; try a bigger window or a lower threshold.' })
  return f
}

function AlertMode() {
  const [W, setW] = useState(30)
  const [th, setTh] = useState(4)
  const frames = useMemo(() => alertFrames(W, th), [W, th])
  const st = useStepper(frames)
  const fr = st.frame
  const now = fr.k >= 0 ? EVENTS[fr.k].t : 0
  const X = (t: number) => 14 + (t / SPAN) * 372
  return (
    <>
      <div className="sb-row">
        <label className="sb-field">Window: {W} s
          <input type="range" min={10} max={60} step={5} value={W} onChange={(e) => setW(Number(e.target.value))} aria-label="Window size in seconds" />
        </label>
        <label className="sb-field">Threshold: {th} failures
          <input type="range" min={2} max={8} value={th} onChange={(e) => setTh(Number(e.target.value))} aria-label="Alert threshold" />
        </label>
      </div>
      <Controls s={st} />
      <svg className="sb-svg sb-tl" viewBox="0 0 400 170" role="img" aria-label={`Timeline of failed logins; window covers ${Math.max(0, now - W)} to ${now} seconds`}>
        {fr.k >= 0 && <rect className="sb-winrect" x={X(Math.max(0, now - W))} y={8} width={X(now) - X(Math.max(0, now - W))} height={128} rx={4} />}
        {IPS.map((ip, r) => (
          <g key={ip}>
            <line x1={14} x2={386} y1={30 + r * 40} y2={30 + r * 40} stroke="var(--rule)" />
            <text x={14} y={20 + r * 40} fontSize={10.5} fill="var(--ink-2)" fontFamily="var(--mono)">{ip}</text>
          </g>
        ))}
        {EVENTS.map((e, k) => {
          const r = IPS.indexOf(e.ip)
          const inWin = k <= fr.k && e.t >= now - W
          const alerted = fr.alerts.some((a) => a.ip === e.ip && a.t === e.t)
          return <circle key={k} cx={X(e.t)} cy={30 + r * 40} r={k === fr.k ? 7 : 5} className={`sb-ev${k > fr.k ? ' future' : inWin ? ' in' : ' old'}${alerted ? ' fire' : ''}`} />
        })}
        {[0, 30, 60, 90, 120].map((t) => <text key={t} x={X(t)} y={158} fontSize={10.5} textAnchor="middle" fill="var(--ink-2)">{t}s</text>)}
      </svg>
      <div className="sb-counts">
        {IPS.map((ip, r) => {
          const hot = fr.alerts.some((a) => a.ip === ip)
          return (
            <div key={ip} className={`sb-count${hot ? ' hot' : ''}${fr.fired === ip ? ' flash' : ''}`}>
              <span className="mono small">{ip}</span>
              <div className="sb-meter" role="meter" aria-valuemin={0} aria-valuemax={th} aria-valuenow={fr.counts[r]} aria-label={`${ip} failures in window`}>
                <span style={{ width: `${Math.min(100, (fr.counts[r] / th) * 100)}%` }} />
              </div>
              <b className="mono small">{fr.counts[r]}/{th}{hot ? ' ALERT' : ''}</b>
            </div>
          )
        })}
      </div>
      <Note>{fr.note}</Note>
      <Pseudo lines={A_LINES} active={fr.line} />
    </>
  )
}

export function SlidingWindow() {
  const [mode, setMode] = useState<'u' | 'a'>('u')
  return (
    <div className="sb">
      <div className="seg" role="group" aria-label="Example">
        <button aria-pressed={mode === 'u'} onClick={() => setMode('u')}>Longest substring without repeats</button>
        <button aria-pressed={mode === 'a'} onClick={() => setMode('a')}>Brute-force alert</button>
      </div>
      {mode === 'u' ? <UniqueMode /> : <AlertMode />}
    </div>
  )
}
