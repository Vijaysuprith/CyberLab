// Dynamic programming: coin change, filling the dp table and tracing the coins back,
// with a greedy comparison that shows why greedy is not always optimal.
import { useMemo, useState } from 'react'
import { useStepper, Controls, Pseudo, Note, type Frame } from './kit'
import './setB.css'

const INF = Infinity
interface Try { c: number; from: number; val: number; ok: boolean }
interface CFrame extends Frame {
  i: number // cell being filled (-1 none)
  dp: number[]
  pick: number[]
  tries: Try[]
  from?: number
  path: number[] // cells on the trace-back path
  used: number[] // coins chosen so far in trace-back
}

const LINES = [
  'dp[0] = 0; dp[1..amount] = ∞',
  'for i in 1..amount:',
  '  for c in coins:',
  '    if c <= i and dp[i-c] + 1 < dp[i]:',
  '      dp[i] = dp[i-c] + 1; pick[i] = c',
  '# trace back from dp[amount]',
  'while amount > 0: take pick[amount]; amount -= it',
]

const fmt = (v: number) => (v === INF ? '∞' : String(v))

function coinFrames(coins: number[], amount: number): CFrame[] {
  const dp = Array<number>(amount + 1).fill(INF); dp[0] = 0
  const pick = Array<number>(amount + 1).fill(0)
  const f: CFrame[] = [{ i: -1, dp: [...dp], pick: [...pick], tries: [], path: [], used: [], line: 1, note: `dp[i] will hold the fewest coins that make amount i. dp[0] = 0 (no coins for nothing); everything else starts as ∞ (unknown).` }]
  for (let i = 1; i <= amount; i++) {
    const tries: Try[] = []
    for (const c of coins) {
      if (c > i) { tries.push({ c, from: -1, val: INF, ok: false }); continue }
      const val = dp[i - c] + 1
      const ok = val < dp[i]
      tries.push({ c, from: i - c, val, ok })
      if (ok) { dp[i] = val; pick[i] = c }
      f.push({ i, dp: [...dp], pick: [...pick], tries: [...tries], from: i - c, path: [], used: [], line: ok ? 5 : 4,
        note: dp[i - c] === INF ? `Amount ${i}, coin ${c}: dp[${i - c}] is ∞ (${i - c} cannot be made), so this coin does not help.`
          : ok ? `Amount ${i}, coin ${c}: use one ${c} plus the best for ${i - c} (dp[${i - c}] = ${dp[i - c]}) → ${val} coin${val > 1 ? 's' : ''}. That is the best so far for ${i}.`
            : `Amount ${i}, coin ${c}: dp[${i - c}] + 1 = ${val}, not better than ${fmt(dp[i])}. Keep the old answer.` })
    }
    if (tries.every((t) => t.from < 0)) f.push({ i, dp: [...dp], pick: [...pick], tries, path: [], used: [], line: 3, note: `Amount ${i}: every coin is bigger than ${i}, so dp[${i}] stays ∞.` })
    else f.push({ i, dp: [...dp], pick: [...pick], tries, from: pick[i] ? i - pick[i] : undefined, path: [], used: [], line: 2, note: dp[i] === INF ? `dp[${i}] = ∞: no combination makes ${i}.` : `dp[${i}] = ${dp[i]}, reached from dp[${i - pick[i]}] with coin ${pick[i]}. Move right.` })
  }
  if (dp[amount] === INF) {
    f.push({ i: amount, dp: [...dp], pick: [...pick], tries: [], path: [], used: [], line: 6, note: `dp[${amount}] is ∞: these coins cannot make ${amount} at all. The answer is -1.` })
    return f
  }
  const path = [amount], used: number[] = []
  f.push({ i: -1, dp: [...dp], pick: [...pick], tries: [], path: [...path], used: [], line: 6, note: `Table done: dp[${amount}] = ${dp[amount]} coins. Now walk back through pick[] to see which coins.` })
  let a = amount
  while (a > 0) {
    const c = pick[a]
    used.push(c); a -= c; path.push(a)
    f.push({ i: -1, dp: [...dp], pick: [...pick], tries: [], path: [...path], used: [...used], line: 7, note: `pick[${a + c}] = ${c}: take a ${c}, leaving ${a}.${a === 0 ? ` Done: ${used.join(' + ')} = ${amount} with ${used.length} coin${used.length > 1 ? 's' : ''}.` : ''}` })
  }
  return f
}

function greedy(coins: number[], amount: number) {
  const sorted = [...coins].sort((x, y) => y - x)
  const used: number[] = []
  let a = amount
  for (const c of sorted) while (c <= a) { used.push(c); a -= c }
  return { used, ok: a === 0 }
}

const PRESETS: [string, number][] = [['1, 2, 5', 11], ['1, 3, 4', 6], ['2, 5', 6], ['5, 10', 7]]
const parse = (t: string) => [...new Set(t.split(/[\s,]+/).map(Number).filter((n) => Number.isInteger(n) && n > 0 && n <= 20))].sort((a, b) => a - b).slice(0, 5)

export function CoinChange() {
  const [text, setText] = useState('1, 3, 4')
  const [amount, setAmount] = useState(6)
  const coins = useMemo(() => { const c = parse(text); return c.length ? c : [1] }, [text])
  const frames = useMemo(() => coinFrames(coins, amount), [coins, amount])
  const st = useStepper(frames)
  const fr = st.frame
  const g = greedy(coins, amount)
  const last = frames[frames.length - 1]
  const best = last.dp[amount]
  return (
    <div className="sb">
      <div className="sb-row">
        <label className="sb-field">Coins (up to 5)
          <input className="sb-in mono" value={text} onChange={(e) => setText(e.target.value)} aria-label="Coin values, comma separated" />
        </label>
        <label className="sb-field">Amount: {amount}
          <input type="range" min={1} max={20} value={amount} onChange={(e) => setAmount(Number(e.target.value))} aria-label="Amount" />
        </label>
      </div>
      <div className="sb-chips" role="group" aria-label="Presets">
        {PRESETS.map(([c, a]) => <button key={c} className="btn small" onClick={() => { setText(c); setAmount(a) }}>[{c}], {a}</button>)}
      </div>
      <Controls s={st} />
      <div className="sb-dp" aria-label="dp table">
        {fr.dp.map((v, k) => {
          const cls = k === fr.i ? 'cur' : k === fr.from ? 'from' : fr.path.includes(k) ? 'path' : k < fr.i || (fr.i < 0 && st.i > 0) ? 'done' : ''
          return (
            <div key={k} className={`sb-dcell ${cls}`}>
              <span className="small muted">{k}</span>
              <b className="mono">{fmt(v)}</b>
              <span className="small muted mono">{fr.pick[k] ? `+${fr.pick[k]}` : ' '}</span>
            </div>
          )
        })}
      </div>
      <p className="small muted">Top: amount i. Middle: dp[i], fewest coins. Bottom: pick[i], the last coin used.</p>
      {fr.tries.length > 0 && (
        <div className="sb-tries" aria-label={`Coins tried for amount ${fr.i}`}>
          {fr.tries.map((t) => (
            <span key={t.c} className={`sb-try mono small${t.ok ? ' ok' : ''}${t.from < 0 ? ' no' : ''}`}>
              coin {t.c}: {t.from < 0 ? `too big for ${fr.i}` : `dp[${t.from}] + 1 = ${fmt(t.val)}`}{t.ok ? ' ✓' : ''}
            </span>
          ))}
        </div>
      )}
      {fr.used.length > 0 && <p className="sb-coins" aria-label="Coins chosen">{fr.used.map((c, k) => <span key={k} className="sb-coin">{c}</span>)}</p>}
      <Note>{fr.note}</Note>
      <div className="sb-split">
        <Pseudo lines={LINES} active={fr.line} />
        <div className="panel sb-greedy">
          <h3>Greedy vs DP</h3>
          <p className="small">Greedy always grabs the biggest coin that fits. It is fast but can be wrong.</p>
          <div className="sb-vs">
            <div className={g.ok && g.used.length === best ? 'good' : 'bad'}>
              <span className="small">Greedy</span>
              <b className="mono">{g.ok ? `${g.used.join(' + ')}` : `${g.used.join(' + ') || 'nothing'} … stuck`}</b>
              <span className="small">{g.ok ? `${g.used.length} coins` : 'no answer found'}</span>
            </div>
            <div className="good">
              <span className="small">DP</span>
              <b className="mono">{best === INF ? 'impossible' : traceBack(last.pick, amount).join(' + ')}</b>
              <span className="small">{best === INF ? '-1' : `${best} coins`}</span>
            </div>
          </div>
          {g.ok && g.used.length > best && <p className="small sb-badtext">Greedy used {g.used.length - best} more coin{g.used.length - best > 1 ? 's' : ''} than needed.</p>}
          {!g.ok && best !== INF && <p className="small sb-badtext">Greedy got stuck even though an answer exists.</p>}
          <button className="btn small" onClick={() => { setText('1, 3, 4'); setAmount(6) }}>Show greedy failing: [1, 3, 4], 6</button>
        </div>
      </div>
    </div>
  )
}

function traceBack(pick: number[], amount: number) {
  const out: number[] = []
  for (let a = amount; a > 0 && pick[a]; a -= pick[a]) out.push(pick[a])
  return out
}
