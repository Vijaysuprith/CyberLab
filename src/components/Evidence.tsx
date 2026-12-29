// Workspace for community "investigate" challenges (written in the in-app editor, migration 0011): a CSV of
// evidence to sort, filter and total, and questions marked by the database (check_answers), so the answers never
// reach the browser. The built-in DNS exfiltration case keeps its own workspace (Investigate.tsx).
import { useMemo, useState } from 'react'
import type { Challenge } from '../content/challenges'
import { checkAnswers } from '../lib/community'
import { progress, useProgress } from '../lib/store'
import { recordAttempt } from '../lib/sync'
import { Check } from './ui'
import { Win } from './CodeWorkspace'

/** RFC 4180 CSV: quoted fields may hold commas, quotes ("") and line breaks */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = [], cell = '', q = false
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++ }
      else if (ch === '"') q = false
      else cell += ch
    } else if (ch === '"' && cell === '') q = true
    else if (ch === ',') { row.push(cell); cell = '' }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.some((x) => x !== '')) rows.push(row)
      row = []
    } else cell += ch
  }
  row.push(cell)
  if (row.some((x) => x !== '')) rows.push(row)
  return rows
}

const num = (s: string) => (s.trim() !== '' && !isNaN(Number(s)) ? Number(s) : null)
const fmt = (n: number) => n.toLocaleString('en-IN', { maximumFractionDigits: 2 })

export default function Evidence({ c, onSolved, preview = false }: { c: Challenge; onSolved: () => void; preview?: boolean }) {
  const p = useProgress()
  const ev = c.evidence!
  const [head, ...body] = useMemo(() => parseCsv(ev.csv), [ev.csv])
  const cols = head ?? []
  const numeric = useMemo(() => cols.map((_, i) => body.length > 0 && body.every((r) => (r[i] ?? '') === '' || num(r[i]) !== null)), [cols, body])
  const [sort, setSort] = useState<{ k: number; desc: boolean } | null>(null)
  const [filter, setFilter] = useState('')
  const [group, setGroup] = useState(-1)
  const [answers, setAnswers] = useState<string[]>(ev.questions.map(() => ''))
  const [checked, setChecked] = useState<boolean[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const rows = useMemo(() => {
    const f = filter.trim().toLowerCase()
    const list = body.filter((r) => !f || r.some((v) => v.toLowerCase().includes(f)))
    if (!sort) return list
    return [...list].sort((a, b) => {
      const x = a[sort.k] ?? '', y = b[sort.k] ?? ''
      const d = numeric[sort.k] ? (num(x) ?? 0) - (num(y) ?? 0) : x.localeCompare(y)
      return sort.desc ? -d : d
    })
  }, [body, sort, filter, numeric])

  const groups = useMemo(() => {
    if (group < 0) return []
    const m = new Map<string, { key: string; n: number; sums: number[] }>()
    for (const r of rows) {
      const key = r[group] ?? ''
      const g = m.get(key) || { key, n: 0, sums: cols.map(() => 0) }
      g.n++
      cols.forEach((_, i) => { if (numeric[i]) g.sums[i] += num(r[i] ?? '') ?? 0 })
      m.set(key, g)
    }
    return [...m.values()].sort((a, b) => b.n - a.n)
  }, [rows, group, cols, numeric])

  const by = (k: number) => setSort((s) => ({ k, desc: s?.k === k ? !s.desc : numeric[k] }))
  const arrow = (k: number) => (sort?.k === k ? (sort.desc ? ' ↓' : ' ↑') : '')
  const sumCols = cols.map((_, i) => i).filter((i) => numeric[i] && i !== group)

  const check = async () => {
    setBusy(true); setErr('')
    try {
      const res = await checkAnswers(c.slug, answers)
      setChecked(res)
      recordAttempt(c.slug, res.filter(Boolean).length, res.length, ev.questions.filter((_, i) => !res[i]).map((q) => q.q))
      if (res.length > 0 && res.every(Boolean)) progress.solve(c.slug)
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not check the answers. Try again.')
    } finally { setBusy(false) }
  }

  return (
    <div>
      <div className="wbar"><span className="file plain">{ev.name}, {body.length} row{body.length === 1 ? '' : 's'}</span></div>
      <div className="logtools">
        <input type="search" placeholder="Filter any column…" value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter rows" />
        <label className="small">Totals by{' '}
          <select value={group} onChange={(e) => setGroup(Number(e.target.value))} aria-label="Group rows by column">
            <option value={-1}>(show every row)</option>
            {cols.map((h, i) => <option key={i} value={i}>{h}</option>)}
          </select>
        </label>
      </div>
      <div className="logwrap">
        {group < 0 ? (
          <table className="log">
            <thead><tr>{cols.map((h, i) => <th key={i} className={numeric[i] ? 'r' : ''}><button onClick={() => by(i)}>{h}{arrow(i)}</button></th>)}</tr></thead>
            <tbody>{rows.map((r, j) => <tr key={j}>{cols.map((_, i) => <td key={i} className={numeric[i] ? 'r' : ''}>{r[i] ?? ''}</td>)}</tr>)}</tbody>
          </table>
        ) : (
          <table className="log">
            <thead><tr><th><button>{cols[group]}</button></th><th className="r"><button>rows</button></th>{sumCols.map((i) => <th key={i} className="r"><button>total {cols[i]}</button></th>)}</tr></thead>
            <tbody>{groups.map((g) => <tr key={g.key}><td>{g.key}</td><td className="r">{g.n}</td>{sumCols.map((i) => <td key={i} className="r">{fmt(g.sums[i])}</td>)}</tr>)}</tbody>
          </table>
        )}
      </div>
      {rows.length === 0 && <p className="muted" style={{ marginTop: 8 }}>No rows match "{filter}".</p>}

      <div className="qs">
        {ev.questions.map((q, i) => (
          <div className="q" key={i}>
            <label htmlFor={`eq${i}`}>{i + 1}. {q.q}</label>
            <div className="row">
              <input id={`eq${i}`} value={answers[i]} spellCheck={false} disabled={preview}
                onChange={(e) => { const a = [...answers]; a[i] = e.target.value; setAnswers(a); setChecked(null) }} />
              <span className="mark">{checked && <Check ok={!!checked[i]} size={22} />}</span>
            </div>
          </div>
        ))}
        <div>
          {preview ? <span className="muted small">Answers are checked by the server once the challenge is published.</span>
            : <button className="btn primary" disabled={busy || answers.every((a) => !a.trim())} onClick={check}>{busy ? 'Checking…' : 'Check answers'}</button>}
          {checked && !checked.every(Boolean) && <span className="muted" style={{ marginLeft: 12 }}>{checked.filter(Boolean).length} of {checked.length} correct. Keep digging.</span>}
          {err && <span className="form-err small" style={{ marginLeft: 12 }}>{err}</span>}
        </div>
      </div>
      {!preview && p.solved[c.slug] && <Win c={c} onSolved={onSolved} />}
    </div>
  )
}
