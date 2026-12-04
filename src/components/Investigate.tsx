import { useMemo, useState } from 'react'
import type { Challenge } from '../content/challenges'
import { CONN, EXFIL_QUESTIONS, type Conn } from '../content/extras'
import { progress, useProgress } from '../lib/store'
import { Check, fmtBytes } from './ui'
import { Win } from './CodeWorkspace'
import { recordAttempt } from '../lib/sync'

type Key = keyof Conn
const COLS: [Key, string, boolean][] = [
  ['ts', 'time', false], ['src', 'src', false], ['dst', 'dst', false], ['port', 'port', true], ['proto', 'proto', false],
  ['service', 'service', false], ['out', 'bytes out', true], ['inb', 'bytes in', true], ['dur', 'duration s', true],
]

export default function Investigate({ c, onSolved }: { c: Challenge; onSolved: () => void }) {
  const p = useProgress()
  const [sort, setSort] = useState<{ k: Key; desc: boolean }>({ k: 'ts', desc: false })
  const [filter, setFilter] = useState('')
  const [group, setGroup] = useState(false)
  const [answers, setAnswers] = useState<string[]>(EXFIL_QUESTIONS.map(() => ''))
  const [checked, setChecked] = useState<boolean[] | null>(null)

  const rows = useMemo(() => {
    const f = filter.trim().toLowerCase()
    const list = CONN.filter((r) => !f || Object.values(r).some((v) => String(v).toLowerCase().includes(f)))
    return [...list].sort((a, b) => {
      const x = a[sort.k], y = b[sort.k]
      const d = typeof x === 'number' ? (x as number) - (y as number) : String(x).localeCompare(String(y))
      return sort.desc ? -d : d
    })
  }, [sort, filter])

  const groups = useMemo(() => {
    const m = new Map<string, { dst: string; n: number; out: number; inb: number }>()
    for (const r of rows) {
      const g = m.get(r.dst) || { dst: r.dst, n: 0, out: 0, inb: 0 }
      g.n++; g.out += r.out; g.inb += r.inb; m.set(r.dst, g)
    }
    return [...m.values()].sort((a, b) => b.out - a.out)
  }, [rows])

  const by = (k: Key) => setSort((s) => ({ k, desc: s.k === k ? !s.desc : typeof CONN[0][k] === 'number' }))
  const arrow = (k: Key) => (sort.k === k ? (sort.desc ? ' ↓' : ' ↑') : '')

  const check = () => {
    const res = EXFIL_QUESTIONS.map((q, i) => q.check(answers[i]))
    setChecked(res)
    recordAttempt(c.slug, res.filter(Boolean).length, res.length, EXFIL_QUESTIONS.filter((_, i) => !res[i]).map((q) => q.q))
    if (res.every(Boolean)) progress.solve(c.slug)
  }

  return (
    <div>
      <div className="wbar"><span className="file plain">conn.log (Zeek), 20 connections, 09:58 to 10:30</span></div>
      <div className="logtools">
        <input type="search" placeholder="Filter: IP, port, service…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter connections" />
        <div className="seg" role="group" aria-label="View">
          <button aria-pressed={!group} onClick={() => setGroup(false)}>Connections</button>
          <button aria-pressed={group} onClick={() => setGroup(true)}>Totals by destination</button>
        </div>
      </div>
      <div className="logwrap">
        {!group ? (
          <table className="log">
            <thead>
              <tr>{COLS.map(([k, l, r]) => <th key={k} className={r ? 'r' : ''}><button onClick={() => by(k)}>{l}{arrow(k)}</button></th>)}</tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{r.ts}</td><td>{r.src}</td><td>{r.dst}</td><td className="r">{r.port}</td><td>{r.proto}</td><td>{r.service}</td>
                  <td className="r">{fmtBytes(r.out)}</td><td className="r">{fmtBytes(r.inb)}</td><td className="r">{r.dur.toFixed(2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="log">
            <thead><tr><th><button>dst</button></th><th className="r"><button>connections</button></th><th className="r"><button>total bytes out</button></th><th className="r"><button>total bytes in</button></th></tr></thead>
            <tbody>
              {groups.map((g) => (
                <tr key={g.dst}><td>{g.dst}</td><td className="r">{g.n}</td><td className="r">{fmtBytes(g.out)}</td><td className="r">{fmtBytes(g.inb)}</td></tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {rows.length === 0 && <p className="muted" style={{ marginTop: 8 }}>No connections match "{filter}".</p>}

      <div className="qs">
        {EXFIL_QUESTIONS.map((q, i) => (
          <div className="q" key={q.q}>
            <label htmlFor={`q${i}`}>{i + 1}. {q.q}</label>
            <div className="row">
              <input id={`q${i}`} placeholder={q.placeholder} value={answers[i]} spellCheck={false}
                onChange={(e) => { const a = [...answers]; a[i] = e.target.value; setAnswers(a); setChecked(null) }} />
              <span className="mark">{checked && <Check ok={checked[i]} size={22} />}</span>
            </div>
          </div>
        ))}
        <div>
          <button className="btn primary" onClick={check}>Check answers</button>
          {checked && !checked.every(Boolean) && <span className="muted" style={{ marginLeft: 12 }}>{checked.filter(Boolean).length} of {checked.length} correct. Keep digging.</span>}
        </div>
      </div>
      {p.solved[c.slug] && <Win c={c} onSolved={onSolved} />}
    </div>
  )
}
