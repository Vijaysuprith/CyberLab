// "Your roadway" (#start): the path a first-time visitor follows, drawn as a road with stops. A compact card on
// the home page shows the next stop until the road is done or the visitor hides it.
import { useField, useChosenField } from '../lib/field'
import { useProgress } from '../lib/store'
import { useSession } from '../lib/backend'
import { useRoadway, roadway } from '../lib/onboarding'
import { CHALLENGES, domainOf } from '../content/challenges'
import { VISUALS } from './AlgoLab'
import './roadway.css'

interface Stop { id: string; title: string; why: string; href: string; cta: string; done: boolean; optional?: boolean }

function useStops(): Stop[] {
  const field = useChosenField()
  const f = useField()
  const p = useProgress()
  const s = useSession()
  const r = useRoadway()
  const first = CHALLENGES.find((c) => c.domain === f && c.live && c.level === 'Easy') ?? CHALLENGES.find((c) => c.domain === f && c.live)
  const vis = VISUALS.find((v) => v.field === f)
  const solved = Object.keys(p.solved).length > 0
  return [
    { id: 'field', title: 'Pick your field', why: 'Security, Data & ML, DSA or Cloud. Everything else, from problems to the Algorithm Lab, follows this choice. You can switch any time at the top.', href: '#fields', cta: field ? 'Switch field' : 'Pick a field', done: !!field },
    { id: 'challenge', title: 'Open your first challenge and read the lesson', why: `Every challenge teaches the idea first: lesson, what happens under the hood, then the task. ${first ? `A good first one: "${first.title}".` : ''}`, href: first ? `#c-${first.slug}` : '#problems', cta: 'Open it', done: !!r.seen.challenge || solved },
    { id: 'solve', title: 'Write code and pass the tests', why: 'Your Python runs right in the browser. Run the examples, then Submit for the hidden tests. Hints are there if you get stuck.', href: first ? `#c-${first.slug}` : '#problems', cta: 'Solve it', done: solved },
    { id: 'algo', title: 'Watch an idea move in the Algorithm Lab', why: `Step through an algorithm one frame at a time and change the input. ${vis ? `Try "${vis.title}".` : ''}`, href: vis ? `#algo-${vis.id}` : '#algo', cta: 'Open the lab', done: !!r.seen.algo },
    { id: 'concept', title: 'Look up a concept', why: 'The glossary explains every key term in plain English, and topic guides walk through big ideas end to end.', href: '#guides', cta: 'Open the guides', done: !!r.seen.concept },
    { id: 'account', title: 'Create your free account', why: 'Your solves, streak and points sync across devices, and you can join chat, ideas and the leaderboard.', href: '#login', cta: 'Sign in or sign up', done: !!s.me },
    { id: 'community', title: 'Say hello to the community', why: 'Ask in a challenge\'s chat room, or post an idea for a new challenge. Adopted ideas get built with your name on them.', href: '#ideas', cta: 'See the ideas', done: !!r.seen.community },
    { id: 'profile', title: 'Set up your profile', why: 'Add a photo, your college and your GitHub and LinkedIn, so other members can find you.', href: '#me-edit', cta: 'Edit profile', done: !!r.seen.profile, optional: true },
    { id: 'quest', title: 'Try a Skill Quest', why: 'Learn a topic, live it in a story, then beat an arena game and a boss lab.', href: '#quests', cta: 'Open quests', done: !!r.seen.quest, optional: true },
  ]
}

export function RoadwayPage() {
  const stops = useStops()
  const f = useField()
  const done = stops.filter((x) => x.done).length
  const next = stops.find((x) => !x.done)
  return (
    <div className="wrap rw" style={{ paddingBottom: 56 }}>
      <div className="page-h">
        <h1>Your roadway</h1>
        <p>New to SkillDeck? Follow the road from the top. Each stop ticks itself off when you do it. {done === stops.length ? 'You have done them all: you know your way around.' : `${done} of ${stops.length} done${next ? `; next: ${next.title.toLowerCase()}` : ''}.`}</p>
      </div>
      <ol className="rw-road" aria-label="Getting started steps">
        {stops.map((x, i) => (
          <li key={x.id} className={`rw-stop${x.done ? ' done' : ''}${x === next ? ' next' : ''}`}>
            <span className="rw-dot" aria-hidden="true">{x.done ? '✓' : i + 1}</span>
            <div className="rw-body">
              <h2>{x.title}{x.optional && <span className="muted small"> · optional</span>}</h2>
              <p className="muted">{x.why}</p>
              {!x.done && <a className={`btn small${x === next ? ' primary' : ''}`} href={x.href}>{x.cta}</a>}
              {x.done && <span className="small rw-ok">Done</span>}
            </div>
          </li>
        ))}
      </ol>
      <div className="panel" style={{ marginTop: 24 }}>
        <h3>After the road: a weekly rhythm that works</h3>
        <ul>
          <li>One daily challenge in {domainOf(f).name} (it is on the Today page), so your streak keeps going.</li>
          <li>Finish one learning track at a time, in the suggested order on the Tracks page.</li>
          <li>Before interviews, use Interview mode for timed practice rounds.</li>
        </ul>
        <p className="small muted" style={{ marginBottom: 0 }}>Progress on this road is kept in this browser. <button className="linkish" onClick={() => roadway.reset()}>Start the road again</button></p>
      </div>
    </div>
  )
}

/** Small card on the home page: the next stop, until the road is done or hidden. */
export function RoadwayCard() {
  const stops = useStops()
  const r = useRoadway()
  const done = stops.filter((x) => x.done).length
  const next = stops.find((x) => !x.done && !x.optional)
  if (r.dismissed || !next) return null
  return (
    <section className="rw-card" aria-label="Getting started">
      <div className="wrap rw-card-in">
        <div className="rw-prog" aria-hidden="true">{stops.map((x) => <i key={x.id} className={x.done ? 'on' : ''} />)}</div>
        <div className="rw-card-txt">
          <b>{done === 0 ? 'New here? Follow the roadway.' : `Getting started: ${done} of ${stops.length}`}</b>
          <span className="muted small">Next: {next.title}</span>
        </div>
        <div className="rw-card-acts">
          <a className="btn small primary" href={next.href}>{next.cta}</a>
          <a className="btn small" href="#start">See the whole road</a>
          <button className="btn small" onClick={() => roadway.dismiss()} aria-label="Hide the getting started card">Hide</button>
        </div>
      </div>
    </section>
  )
}
