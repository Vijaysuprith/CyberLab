// Topic guides (#guides, #guide-<id>): read the idea, see it animated, then write it in a challenge.
import { GUIDES, guideById } from '../content/guides'
import { bySlug } from '../content/challenges'
import { visualById } from './AlgoLab'
import './guide.css'

export function GuidesPage() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <a className="back" href="#learn">Learn</a>
        <h1>Topic guides</h1>
        <p>One big idea per page: what it is, what happens underneath, working code, where real software uses it, and the challenges that practise it.</p>
      </div>
      <div className="learn-grid">
        {GUIDES.map((g) => (
          <a key={g.id} href={`#guide-${g.id}`} className="learn-card lc-ds">
            <b>{g.title}</b>
            <span className="muted">{g.summary}</span>
            <span className="small muted">{g.chapters.length} chapters · {g.chapters.reduce((n, c) => n + c.practise.length, 0)} challenges</span>
          </a>
        ))}
      </div>
    </div>
  )
}

export function GuidePage({ id }: { id: string }) {
  const g = guideById(id)
  if (!g) return <div className="wrap page-h"><h1>Not found</h1><p><a href="#guides">All topic guides</a></p></div>
  return (
    <div className="wrap gd" style={{ paddingBottom: 56 }}>
      <div className="page-h">
        <a className="back" href="#guides">Topic guides</a>
        <h1>{g.title}</h1>
        {g.intro.map((t, i) => <p key={i}>{t}</p>)}
      </div>
      <nav className="gd-toc" aria-label="Chapters">
        {g.chapters.map((c) => <a key={c.id} href={`#guide-${g.id}`} onClick={(e) => { e.preventDefault(); document.getElementById(`gd-${c.id}`)?.scrollIntoView({ behavior: 'smooth' }) }}>{c.title}</a>)}
        {g.compare && <a href={`#guide-${g.id}`} onClick={(e) => { e.preventDefault(); document.getElementById('gd-compare')?.scrollIntoView({ behavior: 'smooth' }) }}>Which one when</a>}
      </nav>
      {g.chapters.map((c) => {
        const v = c.visual ? visualById(c.visual) : undefined
        return (
          <section key={c.id} id={`gd-${c.id}`} className="gd-ch">
            <h2>{c.title}</h2>
            <div className="cols">
              <div className="prose" style={{ paddingTop: 0 }}>
                <h3>What it is</h3>
                {c.what.map((t, i) => <p key={i}>{t}</p>)}
                <h3>Under the hood</h3>
                {c.hood.map((t, i) => <p key={i}>{t}</p>)}
              </div>
              <div>
                {v && (
                  <div className="panel gd-try">
                    <h3>See it move</h3>
                    <p className="small muted">{v.summary}</p>
                    <a className="btn small primary" href={`#algo-${v.id}`}>Open the {v.title.toLowerCase()} animation</a>
                  </div>
                )}
                <div className="panel">
                  <h3>Common mistakes</h3>
                  <ul>{c.pitfalls.map((t) => <li key={t}>{t}</li>)}</ul>
                </div>
              </div>
            </div>
            <h3>Implementation: {c.code.title}</h3>
            <pre className="gd-code" aria-label={`Python: ${c.code.title}`}>{c.code.py}</pre>
            <h3>Where it is used</h3>
            <ul className="gd-uses">
              {c.uses.map((u) => (
                <li key={u.name}><b>{u.name}.</b> {u.text} {u.url && <a href={u.url} target="_blank" rel="noreferrer">Source</a>}</li>
              ))}
            </ul>
            <h3>Now write it yourself</h3>
            <div className="gd-practise">
              {c.practise.map((s) => {
                const ch = bySlug(s)
                return ch ? <a key={s} className="btn small" href={`#c-${s}`}>{ch.title} <span className="muted">· {ch.level}</span></a> : null
              })}
            </div>
          </section>
        )
      })}
      {g.compare && (
        <section id="gd-compare" className="gd-ch">
          <h2>Which one when</h2>
          <div className="gd-tablewrap">
            <table className="list gd-table">
              <thead><tr>{g.compare.head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
              <tbody>{g.compare.rows.map((r) => <tr key={r[0]}>{r.map((x, i) => i === 0 ? <th key={i} scope="row">{x}</th> : <td key={i}>{x}</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
      )}
      <section className="gd-ch">
        <h2>Where to learn more</h2>
        <ul className="gd-uses">
          {g.learnMore.map((l) => <li key={l.url}><a href={l.url} target="_blank" rel="noreferrer">{l.label}</a>. {l.note}</li>)}
        </ul>
        <h3>Sources</h3>
        <ul className="gd-refs small">
          {g.refs.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.label}</a></li>)}
        </ul>
      </section>
    </div>
  )
}
