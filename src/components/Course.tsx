// The ordered course for the chosen field (#course): modules in a fixed order, each with its challenges from Easy to
// Hard, progress and a "continue" button. Part of that field's pass when paid features are on; every challenge in it
// stays free to open from the problem list.
import { useEffect, useSyncExternalStore } from 'react'
import { CHALLENGES, domainOf, loadPacks, packsStore, type Challenge } from '../content/challenges'
import { COURSE } from '../content/course'
import { useField } from '../lib/field'
import { useProgress } from '../lib/store'
import { useAccess, rupees, PRICE } from '../lib/premium'
import './course.css'

const LEVEL = { Easy: 0, Medium: 1, Hard: 2 } as const

export function CoursePage() {
  const f = useField()
  const dom = domainOf(f)
  const v = useSyncExternalStore(packsStore.subscribe, packsStore.get)
  useEffect(() => { loadPacks([f]) }, [f])
  const p = useProgress()
  const access = useAccess(f)
  const modules = COURSE[f].map((m, i) => {
    const list = CHALLENGES.filter((c) => c.domain === f && c.track === m.track && c.live)
      .map((c, k) => ({ c, k })).sort((a, b) => LEVEL[a.c.level] - LEVEL[b.c.level] || a.k - b.k).map((x) => x.c)
    const done = list.filter((c) => p.solved[c.slug]).length
    return { ...m, n: i + 1, list, done }
  }).filter((m) => m.list.length > 0)
  const total = modules.reduce((s, m) => s + m.list.length, 0)
  const solved = modules.reduce((s, m) => s + m.done, 0)
  const next: Challenge | undefined = modules.flatMap((m) => m.list).find((c) => !p.solved[c.slug])
  const cur = modules.find((m) => m.done < m.list.length)
  void v
  return (
    <div className="wrap course" style={{ paddingBottom: 56 }}>
      <div className="page-h">
        <h1>{dom.name} course</h1>
        <p>{modules.length} modules in the order they build on each other, {total} challenges in all, each module running from Easy to Hard. Follow it top to bottom, or jump to any module. Switch field at the top to see another course.</p>
      </div>
      {access.locked ? (
        <div className="panel crs-lock">
          <h2>The ordered course is part of the {dom.short} pass</h2>
          <p className="muted">{rupees(PRICE)} a month per field; 5% off for two fields, 10% off for three or four. Every challenge below stays free from the problem list; the pass adds this course with progress, the subscriber lounge and unlimited chat.</p>
          <a className="btn primary" href="#plans">See field passes</a>
        </div>
      ) : (
        <div className="crs-top panel">
          <div><b>{solved} of {total}</b> solved <span className="muted">· {total ? Math.round((100 * solved) / total) : 0}%</span>
            <div className="crs-bar" aria-hidden="true"><i style={{ width: `${total ? (100 * solved) / total : 0}%` }} /></div></div>
          {next ? <a className="btn primary" href={`#c-${next.slug}`}>Continue: {next.title}</a> : <span className="crs-ok">Course complete</span>}
        </div>
      )}
      <ol className="crs-mods">
        {modules.map((m) => (
          <li key={m.track} className={`crs-mod${m === cur && !access.locked ? ' cur' : ''}${m.done === m.list.length ? ' done' : ''}`}>
            <div className="crs-mod-h">
              <span className="crs-n">{m.done === m.list.length ? '✓' : m.n}</span>
              <div><h2>{m.track}</h2><p className="muted small">{m.why}</p></div>
              <span className="muted small crs-count">{m.done} / {m.list.length}</span>
            </div>
            {!access.locked && (
              <ol className="crs-list">
                {m.list.map((c) => (
                  <li key={c.slug} className={p.solved[c.slug] ? 'ok' : ''}>
                    <a href={`#c-${c.slug}`}>{p.solved[c.slug] ? '✓ ' : ''}{c.title}</a>
                    <span className={`lvl l-${c.level.toLowerCase()}`}>{c.level}</span>
                  </li>
                ))}
              </ol>
            )}
          </li>
        ))}
      </ol>
    </div>
  )
}
