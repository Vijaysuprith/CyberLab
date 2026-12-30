// Daily Cyber Lab archive (#daily) and the Learn hub (#learn).
import { DAILY_LABS, type DailyLab } from '../content/dailylab'
import { bySlug } from '../content/challenges'
import { termById } from '../content/glossary'
import { visualById, VISUALS } from './AlgoLab'
import { GLOSSARY } from '../content/glossary'
import { useField } from '../lib/field'

const fmt = (d: string) => new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

export function DailyLabPage({ date }: { date?: string }) {
  const one = date ? DAILY_LABS.find((d) => d.date === date) : undefined
  if (date && one) return <div className="wrap" style={{ paddingBottom: 48 }}><a className="back" href="#daily" style={{ display: 'inline-block', marginTop: 24 }}>Daily Cyber Lab</a><LabCard d={one} open /></div>
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <h1>Daily Cyber Lab</h1>
        <p>One topic a day, rotating between attack, defence and forensics: what it is, a hands-on lab to try on your own machine or a legal training platform, how defenders respond, and three self-check questions. Pairs with the challenges here.</p>
      </div>
      <div className="dl-list">{DAILY_LABS.map((d, i) => <LabCard key={d.date} d={d} open={i === 0} />)}</div>
      <p className="muted small">Practise attack techniques only in your own lab or on platforms that allow it, such as PortSwigger Web Security Academy, TryHackMe or OverTheWire.</p>
    </div>
  )
}

function LabCard({ d, open = false }: { d: DailyLab; open?: boolean }) {
  const side = d.track === 'Attack' ? 'attack' : d.track === 'Defence' ? 'defence' : 'forensics'
  return (
    <details className="dl" open={open}>
      <summary>
        <span className="dl-date">{fmt(d.date)}</span>
        <span className={`tag ${side}`}><i />{d.track}</span>
        <b>{d.topic}</b>
      </summary>
      <div className="dl-body prose">
        <p>{d.summary}</p>
        <h3>Hands-on lab</h3>
        <ol>{d.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        <h3>{d.track === 'Defence' ? 'How attackers try to get around it' : 'How defenders spot or stop it'}</h3>
        <ul>{d.detect.map((s) => <li key={s}>{s}</li>)}</ul>
        <h3>Check yourself</h3>
        {d.quiz.map((q) => <details key={q.q} className="dl-q"><summary>{q.q}</summary><p>{q.a}</p></details>)}
        <div className="dl-links">
          {d.challenges?.map((s) => { const c = bySlug(s); return c && <a key={s} className="btn small" href={`#c-${s}`}>Practise: {c.title}{c.live ? '' : ' (soon)'}</a> })}
          {d.visuals?.map((v) => { const x = visualById(v); return x && <a key={v} className="btn small" href={`#algo-${v}`}>See it: {x.title}</a> })}
        </div>
        {d.terms && d.terms.length > 0 && <p className="small">Key terms: {d.terms.map((t, i) => { const x = termById(t); return x && <span key={t}>{i > 0 && ', '}<a href={`#term-${t}`}>{x.term}</a></span> })}</p>}
        <p className="small">Sources: {d.refs.map((r, i) => <span key={r.url}>{i > 0 && ' · '}<a href={r.url} target="_blank" rel="noreferrer">{r.label}</a></span>)}</p>
      </div>
    </details>
  )
}

export function LearnPage() {
  const f = useField()
  const cards: [string, string, string, string][] = [
    ['#algo', 'Algorithm Lab', `${VISUALS.length} interactive visualisers across every field: sorting and trees, attacks and ciphers, k-means and gradient descent, load balancing and autoscaling. It follows the field you pick.`, 'algo'],
    ['#start', 'Your roadway', 'New here? The path through SkillDeck, stop by stop, ticking itself off as you go.', 'defence'],
    ['#guides', 'Topic guides', 'Big ideas explained end to end: what it is, under the hood, code, real-world use and practice. New: BST, AVL and red-black trees.', 'ds'],
    ['#glossary', 'Glossary', `${GLOSSARY.length} key terms explained in plain English, each linked to a challenge or animation.`, 'ds'],
    ['#careers', 'Careers and interviews', 'What security, data and software teams expect, and the questions they ask, with model answers.', 'attack'],
    ['#premium', 'Premium console', 'Skill Quests, Industry Projects and what comes next in one place, with your plan and progress.', 'attack'],
    ['#quests', 'Skill Quests (Premium, free in beta)', 'Learn a topic, live it in a story, then beat the Arena game and a boss lab. SQL injection and phishing are open now.', 'attack'],
    ['#projects', 'Industry Projects (Premium, free in beta)', 'Work a real security job in a company terminal: 16 projects across network lab, authorised attack tests, blue-team defence and digital forensics.', 'attack'],
    ['#interview', 'Interview mode', 'A timed round of 3 or 5 questions for one role. Answer out loud, compare with the model answer, revisit what you missed.', 'defence'],
    ['#daily', 'Daily Cyber Lab', `A new security topic every day with a hands-on lab. ${DAILY_LABS.length} so far.`, 'forensics'],
    ['#tracks', 'Learning tracks', 'Every challenge in the current field, in a suggested order.', 'defence'],
  ]
  if (f === 'cyber') cards.push(['#pulse', 'Industry Pulse', 'Real incidents and the lesson each one teaches.', 'attack'])
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h"><h1>Learn</h1><p>Everything that helps you understand before you code.</p></div>
      <div className="learn-grid">
        {cards.map(([href, t, b, c]) => <a key={href} href={href} className={`learn-card lc-${c}`}><b>{t}</b><span className="muted">{b}</span></a>)}
      </div>
    </div>
  )
}
