import { CHALLENGES, TRACKS, bySlug, domainOf, trackSlug } from '../content/challenges'
import { useChosenField, useField } from '../lib/field'
import { CloudScene, DataScene, DsaScene, FieldPicker } from './Fields'
import { DAILY_LABS } from '../content/dailylab'
import { PULSE } from '../content/extras'
import { earned, streak, today, useProgress } from '../lib/store'
import { BruteForceScene } from './Diagrams'
import { RoadwayCard } from './Roadway'

export function Heatmap({ days, weeks = 16 }: { days: string[]; weeks?: number }) {
  const set = new Set(days)
  const t = new Date()
  const start = new Date(t)
  start.setDate(t.getDate() - t.getDay() - (weeks - 1) * 7) // Sunday, weeks ago
  const cells = []
  for (let i = 0; i < weeks * 7; i++) {
    const d = new Date(start)
    d.setDate(start.getDate() + i)
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    const future = d > t
    cells.push(<i key={k} className={`${set.has(k) ? 'on' : ''} ${k === today() ? 'now' : ''}`} style={future ? { visibility: 'hidden' } : undefined} title={k} />)
  }
  return <div className="heat" aria-label={`${days.length} active days in the last ${weeks} weeks`}>{cells}</div>
}

export function TrackRows() {
  const p = useProgress()
  const f = useField()
  return (
    <div>
      {TRACKS.filter((t) => t.domain === f).map((t) => {
        const all = CHALLENGES.filter((c) => c.track === t.name)
        const done = all.filter((c) => p.solved[c.slug]).length
        return (
          <a key={t.name} className="track-row" href={`#track-${trackSlug(t.name)}`}>
            <div>
              <h3>{t.name}</h3>
              <p>{t.blurb}</p>
            </div>
            <div>
              <div className="meter"><span style={{ width: `${(done / all.length) * 100}%` }} /></div>
              <div className="meter-l">{done} of {all.length} solved</div>
            </div>
          </a>
        )
      })}
    </div>
  )
}

export default function Home() {
  const chosen = useChosenField()
  if (!chosen) return <FieldPicker />
  return <FieldHome />
}

function FieldHome() {
  const p = useProgress()
  const f = useField()
  const dom = domainOf(f)
  const c = bySlug(dom.daily)!
  const solved = !!p.solved[c.slug]
  const date = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const pts = Object.entries(p.solved).reduce((s, [slug, v]) => s + earned(bySlug(slug)?.points || 0, v.hints), 0)

  return (
    <>
      <RoadwayCard />
      <section className={`hero ${f}`}>
        <div className="wrap">
          <div>
            <p className="kicker">{dom.name}: daily challenge for {date}</p>
            <h1>{c.title}</h1>
            <p className="sum">{c.summary}</p>
            <div className="facts">
              <span><b>{c.points}</b>points</span>
              <span><b>{c.minutes}</b>minutes</span>
              <span><b>{c.level}</b></span>
            </div>
            <div className="acts">
              <a className="btn light" href={`#c-${c.slug}`}>{solved ? 'Review your solution' : 'Start challenge'}</a>
              <a className="btn" href="#problems">Browse all problems</a>
            </div>
          </div>
          {f === 'data' ? <DataScene /> : f === 'dsa' ? <DsaScene /> : f === 'cloud' ? <CloudScene /> : <BruteForceScene />}
        </div>
      </section>

      <section className="band">
        <div className="wrap cols">
          <div>
            <div className="sec-h"><h2>Learning tracks</h2><a href="#tracks">See every challenge</a></div>
            <TrackRows />
          </div>
          <div>
            <div className="sec-h"><h2>Your week</h2><a href="#progress">Full progress</a></div>
            <div className="stats">
              <div className="stat"><b>{streak(p.days, p.shielded)}</b><span>day streak</span></div>
              <div className="stat"><b>{Object.keys(p.solved).length}</b><span>solved</span></div>
              <div className="stat"><b>{pts}</b><span>points</span></div>
            </div>
            <Heatmap days={p.days} />
            {p.days.length === 0 && <p className="muted" style={{ marginTop: 12 }}>Solve today's challenge to light up your first square.</p>}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="sec-h"><h2>Learn alongside</h2><a href="#learn">Everything in Learn</a></div>
          <div className="learn-grid" style={{ marginTop: 0 }}>
            {f === 'cyber' && DAILY_LABS[0] && <a className="learn-card lc-forensics" href={`#daily-${DAILY_LABS[0].date}`}><b>Daily Cyber Lab</b><span className="muted">Latest: {DAILY_LABS[0].topic}</span></a>}
            <a className="learn-card lc-algo" href="#algo"><b>Algorithm Lab</b><span className="muted">{f === 'cyber' ? 'Watch hashing, Diffie-Hellman and a sliding-window alert work step by step.' : 'Play with sorting, binary search, BFS, Dijkstra and DP, one step at a time.'}</span></a>
            <a className="learn-card lc-ds" href="#glossary"><b>Glossary</b><span className="muted">New word in a lesson? Every key term in plain English.</span></a>
            {f === 'cyber' && <a className="learn-card lc-attack" href="#projects"><b>Industry Projects: 16 security jobs</b><span className="muted">Network lab, authorised attack tests, blue-team defence and forensics cases. Premium, free in beta.</span></a>}
            <a className="learn-card lc-attack" href="#careers"><b>What interviews ask</b><span className="muted">Roles, skills and common questions with model answers.</span></a>
          </div>
        </div>
      </section>

      {f !== 'cyber' && <FieldPicker compact />}
      {f === 'cyber' && <section className="band">
        <div className="wrap">
          <div className="sec-h"><h2>Learn from real incidents</h2><a href="#pulse">All incidents</a></div>
          {PULSE.slice(0, 3).map((x) => (
            <div className="inc" key={x.name}>
              <div className="yr">{x.year}</div>
              <div>
                <h3>{x.name} <span className="muted" style={{ fontWeight: 500, fontSize: 15 }}>{x.id}</span></h3>
                <p>{x.text}</p>
                <p className="learn">{x.lesson} <a href={`#c-${x.slug}`}>Practise it</a></p>
              </div>
            </div>
          ))}
        </div>
      </section>}
      {f === 'cyber' && <FieldPicker compact />}
    </>
  )
}
