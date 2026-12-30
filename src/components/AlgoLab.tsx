// Algorithm Lab: every visualiser on one page, and one page per visualiser (#algo-<id>).
import { SET_A } from './algo/setA'
import { SET_B } from './algo/setB'
import { SET_C } from './algo/setC'
import type { Visual } from './algo/kit'
import { bySlug, domainOf } from '../content/challenges'
import { useField } from '../lib/field'
import { GUIDES } from '../content/guides'

export const VISUALS: Visual[] = [...SET_A, ...SET_B, ...SET_C]
export const visualById = (id: string) => VISUALS.find((v) => v.id === id)

export function AlgoLabPage() {
  // one field at a time: the field switch in the header decides which visualisers show
  const f = useField()
  const list = VISUALS.filter((v) => v.field === f)
  const groups = [...new Set(list.map((v) => v.group))]
  const others = VISUALS.length - list.length
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <h1>Algorithm Lab: {domainOf(f).name}</h1>
        <p>Watch the ideas behind {domainOf(f).name} work one step at a time. Press play, step back and forward, change the input and see what changes. Each one links to a challenge where you write the code yourself.</p>
        {others > 0 && <p className="small muted">Showing the {list.length} visualisers for this field. Switch field at the top of the page to see the other {others}.</p>}
      </div>
      {list.length === 0 && <p className="muted">No visualisers for this field yet.</p>}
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
