import { useMemo, useState, useSyncExternalStore } from 'react'
import { CHALLENGES, KINDS, SIDES, TRACKS, domainOf, packsStore, type Kind, type Side } from '../content/challenges'
import { useField } from '../lib/field'
import { go } from '../lib/route'
import { useProgress } from '../lib/store'
import { Check, SideTag } from './ui'
import { Stars, useRatings } from './community/Reviews'

export default function Problems() {
  const p = useProgress()
  const ratings = useRatings()
  const f = useField()
  const dom = domainOf(f)
  const [q, setQ] = useState('')
  const [side, setSide] = useState<Side | 'all'>('all')
  const [kind, setKind] = useState<Kind | 'all'>('all')
  const [track, setTrack] = useState('all')
  const [level, setLevel] = useState('all')
  const packs = useSyncExternalStore(packsStore.subscribe, packsStore.get) // redo the list when a field's challenges arrive

  const rows = useMemo(
    () =>
      CHALLENGES.filter(
        (c) =>
          c.domain === f &&
          (side === 'all' || c.side === side) &&
          (kind === 'all' || c.kind === kind) &&
          (track === 'all' || c.track === track) &&
          (level === 'all' || c.level === level) &&
          c.title.toLowerCase().includes(q.toLowerCase()),
      ).sort((a, b) => Number(b.live) - Number(a.live)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [q, side, kind, track, level, f, packs],
  )
  const mine = CHALLENGES.filter((c) => c.domain === f)
  const solved = mine.filter((c) => p.solved[c.slug]).length

  return (
    <div className="wrap">
      <div className="page-h">
        <h1>{dom.name} problems</h1>
        <p>{solved} of {mine.filter((c) => c.live).length} live challenges solved. Each one teaches the idea first, then you write code that hidden tests judge.</p>
      </div>
      <div className="filters">
        <input type="search" placeholder="Search problems" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search problems" />
        <div className="seg" role="group" aria-label="Side">
          {(['all', ...dom.sides] as const).map((s) => (
            <button key={s} aria-pressed={side === s} onClick={() => setSide(s)}>{s === 'all' ? 'All' : SIDES[s]}</button>
          ))}
        </div>
        <select value={kind} onChange={(e) => setKind(e.target.value as Kind | 'all')} aria-label="Type">
          <option value="all">Any type</option>
          {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select value={track} onChange={(e) => setTrack(e.target.value)} aria-label="Track">
          <option value="all">Any track</option>
          {TRACKS.filter((t) => t.domain === f).map((t) => <option key={t.name}>{t.name}</option>)}
        </select>
        <select value={level} onChange={(e) => setLevel(e.target.value)} aria-label="Difficulty">
          <option value="all">Any level</option>
          <option>Easy</option><option>Medium</option><option>Hard</option>
        </select>
      </div>
      <div style={{ overflowX: 'auto', marginBottom: 48 }}>
        <table className="list">
          <thead>
            <tr>
              <th style={{ width: 40 }}><span className="sr">Status</span></th>
              <th>Title</th>
              <th>Side</th>
              <th className="hide-s">Type</th>
              <th className="hide-s">Track</th>
              <th>Level</th>
              <th className="hide-s">Rating</th>
              <th style={{ textAlign: 'right' }}>Points</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.slug} className={c.live ? 'row' : 'soon'} onClick={() => c.live && go(`c-${c.slug}`)}>
                <td><span className="st">{p.solved[c.slug] ? <Check /> : null}</span></td>
                <td>
                  {c.live ? <a className="t" href={`#c-${c.slug}`} onClick={(e) => e.stopPropagation()}>{c.title}</a> : <span className="t">{c.title}</span>}
                  {!c.live && <span className="tag" style={{ marginLeft: 8 }}>Coming soon</span>}
                </td>
                <td><SideTag c={c} /></td>
                <td className="hide-s">{KINDS[c.kind]}</td>
                <td className="hide-s">{c.track}</td>
                <td className={`lvl-${c.level}`} style={{ fontWeight: 600 }}>{c.level}</td>
                <td className="hide-s">{ratings[c.slug] ? <span className="rate"><Stars n={ratings[c.slug].avg} size={13} /> <span className="muted small">{ratings[c.slug].avg} ({ratings[c.slug].n})</span></span> : <span className="muted small">none yet</span>}</td>
                <td className="num">{c.points}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <div className="empty" style={{ marginTop: 14 }}>No problems match these filters. Clear the search or pick another side.</div>}
      </div>
    </div>
  )
}
