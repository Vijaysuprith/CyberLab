import { useState } from 'react'
import { CHALLENGES, DOMAINS, SIDES, TRACKS, bySlug, domainOf, trackSlug, type Side } from '../content/challenges'
import { useField } from '../lib/field'
import { PULSE } from '../content/extras'
import { earned, progress, streak, useProgress } from '../lib/store'
import { Heatmap } from './Home'
import { Check, SideTag } from './ui'

const LEVEL_ORDER = { Easy: 0, Medium: 1, Hard: 2 } as const

/** every track of the field, or one track (#track-<slug>) with its challenges from Easy to Hard */
export function TracksPage({ focus }: { focus?: string }) {
  const p = useProgress()
  const f = useField()
  const one = focus ? TRACKS.find((t) => trackSlug(t.name) === focus) : undefined
  const shown = one ? [one] : TRACKS.filter((t) => t.domain === f)
  return (
    <div className="wrap">
      <div className="page-h">
        {one && <a className="back" href="#tracks">All {domainOf(one.domain).short} tracks</a>}
        <h1>{one ? one.name : `${domainOf(f).name} tracks`}</h1>
        <p>{one ? `${one.blurb} Work through it from Easy to Hard.` : 'Each track runs from fundamentals to real-world technique. Work through it in order, or jump in where the daily challenge takes you.'}</p>
        {focus && !one && <p className="form-err">No track by that name. Here are all the tracks.</p>}
      </div>
      <div className={one ? 'tgrid one' : 'tgrid'}>
        {(focus && !one ? TRACKS.filter((t) => t.domain === f) : shown).map((t) => {
          const list = CHALLENGES.filter((c) => c.track === t.name)
            .map((c, k) => ({ c, k })).sort((a, b) => Number(b.c.live) - Number(a.c.live) || LEVEL_ORDER[a.c.level] - LEVEL_ORDER[b.c.level] || a.k - b.k).map((x) => x.c)
          const done = list.filter((c) => p.solved[c.slug]).length
          return (
            <div className="tcard" key={t.name}>
              <h2>{one ? 'Challenges' : <a href={`#track-${trackSlug(t.name)}`}>{t.name}</a>}</h2>
              {!one && <p className="muted" style={{ margin: '6px 0 12px' }}>{t.blurb}</p>}
              <div className="meter"><span style={{ width: `${(done / list.length) * 100}%` }} /></div>
              <div className="meter-l">{done} of {list.length} solved</div>
              <ol>
                {list.map((c) => (
                  <li key={c.slug}>
                    {c.live ? <a href={`#c-${c.slug}`}>{c.title}</a> : <span className="muted">{c.title} (soon)</span>}
                    {p.solved[c.slug] ? <Check /> : one ? <span className="muted small">{c.level}</span> : <SideTag c={c} />}
                  </li>
                ))}
              </ol>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function PulsePage() {
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <h1>Industry Pulse</h1>
        <p>Real incidents, the lesson each one teaches, and the challenge where you practise it. The live feed of new vulnerabilities (CISA KEV catalogue and NVD) arrives with the backend.</p>
      </div>
      {PULSE.map((x) => {
        const c = bySlug(x.slug)
        return (
          <div className="inc" key={x.name}>
            <div className="yr">{x.year}</div>
            <div>
              <h3>{x.name} <span className="muted" style={{ fontWeight: 500, fontSize: 15 }}>{x.id}</span></h3>
              <p>{x.text}</p>
              <p className="learn">{x.lesson}</p>
              <p style={{ margin: 0, display: 'flex', gap: 16, flexWrap: 'wrap' }}>
                {c && <a href={`#c-${c.slug}`}>Practise: {c.title}{c.live ? '' : ' (soon)'}</a>}
                <a href={x.url} target="_blank" rel="noreferrer">Source</a>
              </p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

export function ProgressPage() {
  const p = useProgress()
  const [confirm, setConfirm] = useState(false)
  const solved = Object.entries(p.solved)
  const pts = solved.reduce((s, [slug, v]) => s + earned(bySlug(slug)?.points || 0, v.hints), 0)
  const live = CHALLENGES.filter((c) => c.live)
  const sides: Side[] = DOMAINS.filter((d) => d.live).flatMap((d) => d.sides)
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h"><h1>My progress</h1><p>Saved in this browser. Accounts and a shared leaderboard come with the backend.</p></div>
      <div className="cols" style={{ marginTop: 20 }}>
        <div>
          <div className="stats">
            <div className="stat"><b>{streak(p.days, p.shielded)}</b><span>day streak</span></div>
            <div className="stat"><b>{solved.length}/{live.length}</b><span>solved</span></div>
            <div className="stat"><b>{pts}</b><span>points</span></div>
          </div>
          <h3 style={{ margin: '22px 0 10px' }}>Last 16 weeks</h3>
          <Heatmap days={p.days} />
          <h3 style={{ margin: '28px 0 10px' }}>Solved</h3>
          {solved.length === 0 ? (
            <div className="empty">Nothing solved yet. Start with <a href="#c-salted-passwords">Store passwords with salted PBKDF2</a>, the quickest one.</div>
          ) : (
            <table className="list">
              <thead><tr><th>Challenge</th><th>Date</th><th style={{ textAlign: 'right' }}>Points</th></tr></thead>
              <tbody>
                {solved.map(([slug, v]) => {
                  const c = bySlug(slug)!
                  return <tr key={slug}><td><a className="t" href={`#c-${slug}`}>{c.title}</a></td><td style={{ whiteSpace: 'nowrap' }}>{v.at}</td><td className="num">{earned(c.points, v.hints)}</td></tr>
                })}
              </tbody>
            </table>
          )}
        </div>
        <div>
          <h3 style={{ marginBottom: 14 }}>Balance across sides</h3>
          <div className="bars">
            {sides.map((s) => {
              const all = live.filter((c) => c.side === s)
              const d = all.filter((c) => p.solved[c.slug]).length
              return (
                <div className="b" key={s}>
                  <span>{SIDES[s]}</span>
                  <div className="meter"><span className={s} style={{ width: `${all.length ? (d / all.length) * 100 : 0}%` }} /></div>
                  <span className="muted" style={{ textAlign: 'right' }}>{d}/{all.length}</span>
                </div>
              )
            })}
          </div>
          <div style={{ marginTop: 32 }}>
            {!confirm ? (
              <button className="btn small" onClick={() => setConfirm(true)}>Reset my progress</button>
            ) : (
              <div className="empty">
                <p style={{ color: 'var(--ink)' }}>This clears solved challenges, hints, streak and saved code on this device. It cannot be undone.</p>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn small" style={{ background: 'var(--bad)', color: '#fff', borderColor: 'var(--bad)' }} onClick={() => { progress.reset(); setConfirm(false) }}>Reset progress</button>
                  <button className="btn small" onClick={() => setConfirm(false)}>Keep it</button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
