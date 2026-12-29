// Algorithm Lab: every visualiser on one page, and one page per visualiser (#algo-<id>).
import { useState } from 'react'
import { SET_A } from './algo/setA'
import { SET_B } from './algo/setB'
import type { Visual } from './algo/kit'
import { bySlug } from '../content/challenges'
import { useField } from '../lib/field'
import { GUIDES } from '../content/guides'

export const VISUALS: Visual[] = [...SET_A, ...SET_B]
export const visualById = (id: string) => VISUALS.find((v) => v.id === id)
const FIELDS: [Visual['field'] | 'all', string][] = [['all', 'All'], ['dsa', 'DSA'], ['cyber', 'Security']]

export function AlgoLabPage() {
  const f = useField()
  const [field, setField] = useState<Visual['field'] | 'all'>(f === 'cyber' || f === 'dsa' ? f : 'all')
  const list = VISUALS.filter((v) => field === 'all' || v.field === field)
  const groups = [...new Set(list.map((v) => v.group))]
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <h1>Algorithm Lab</h1>
        <p>Watch algorithms work one step at a time. Press play, step back and forward, change the input and see what changes. Some have a small game; all of them link to a challenge where you write the code yourself.</p>
      </div>
      <div className="seg" role="group" aria-label="Field" style={{ marginTop: 10 }}>
        {FIELDS.map(([k, l]) => <button key={k} aria-pressed={field === k} onClick={() => setField(k)}>{l}</button>)}
      </div>
      {groups.map((g) => (
        <section key={g} style={{ marginTop: 26 }}>
          <h2 style={{ marginBottom: 12 }}>{g}</h2>
          <div className="algo-grid">
            {list.filter((v) => v.group === g).map((v) => (
              <a key={v.id} className="algo-card" href={`#algo-${v.id}`}>
                <b>{v.title}</b>
                <span className="muted small">{v.summary}</span>
                {v.complexity && <span className="tag">{v.complexity.time}</span>}
              </a>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}

export function AlgoPage({ id }: { id: string }) {
  const v = visualById(id)
  if (!v) return <div className="wrap page-h"><h1>Not found</h1><p><a href="#algo">Back to the Algorithm Lab</a></p></div>
  const C = v.Component
  return (
    <div className="wrap algo-page" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <a className="back" href="#algo">Algorithm Lab</a>
        <h1>{v.title}</h1>
        <p>{v.summary}</p>
      </div>
      <div className="algo-stage"><C /></div>
      <div className="cols" style={{ marginTop: 24 }}>
        <div className="prose" style={{ paddingTop: 0 }}>
          <h2>How it works</h2>
          {v.how.map((t, i) => <p key={i}>{t}</p>)}
        </div>
        <div>
          {v.complexity && (
            <div className="panel"><h3>Cost</h3><p style={{ margin: 0 }}>Time: <code>{v.complexity.time}</code><br />Space: <code>{v.complexity.space}</code></p></div>
          )}
          {v.uses && v.uses.length > 0 && <div className="panel"><h3>Where it is used</h3><ul>{v.uses.map((u) => <li key={u}>{u}</li>)}</ul></div>}
          {GUIDES.filter((g) => g.chapters.some((c) => c.visual === v.id)).map((g) => (
            <div className="panel" key={g.id}><h3>Read the guide</h3><a className="btn small" href={`#guide-${g.id}`}>{g.title}</a></div>
          ))}
          {v.practise && v.practise.length > 0 && (
            <div className="panel"><h3>Now write it yourself</h3>
              {v.practise.map((s) => { const c = bySlug(s); return c ? <a key={s} className="btn small" href={`#c-${s}`}>{c.title}</a> : null })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
