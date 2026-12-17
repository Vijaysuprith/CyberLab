import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { QUESTS, QUESTS_SOON, XP, questById, type Quest, type Round, type Panel, type Email, type Flag, type GameTheme } from '../content/quests'
import type { SqlBoss, PhishBoss, LearnCard } from '../content/quests/types'
import { bySlug } from '../content/challenges'
import { SqlError, tokenize, where, type Row } from '../lib/minisql'
import { useSession } from '../lib/backend'
import './quests.css'

// Skill Quests: learn -> story -> arena (game) -> boss lab. Premium, free in beta for anyone signed in.
// The Learn stage is open to everyone as a preview. Progress is kept in this browser for now.

type Stage = 'learn' | 'story' | 'arena' | 'boss'
const STAGES: { id: Stage; label: string; icon: string; game: string }[] = [
  { id: 'learn', label: 'Learn', icon: '📘', game: 'Tutorial' },
  { id: 'story', label: 'Story', icon: '💬', game: 'Cutscene' },
  { id: 'arena', label: 'Arena', icon: '⚔️', game: 'Battle' },
  { id: 'boss', label: 'Boss', icon: '👾', game: 'Boss fight' },
]
interface Saved { learn?: boolean; story?: boolean; arena?: { stars: number; xp: number }; boss?: { xp: number } }
const KEY = (id: string) => `skilldeck.quest.${id}`
function load(id: string): Saved {
  try { const v = JSON.parse(localStorage.getItem(KEY(id)) || 'null'); if (v && typeof v === 'object') return v } catch { /* ignore */ }
  return {}
}
function save(id: string, s: Saved) { try { localStorage.setItem(KEY(id), JSON.stringify(s)) } catch { /* storage may be blocked */ } }
const xpOf = (s: Saved) => (s.learn ? XP.learn : 0) + (s.story ? XP.story : 0) + (s.arena?.xp ?? 0) + (s.boss?.xp ?? 0)
const unlocked = (s: Saved, st: Stage) => st === 'learn' || (st === 'story' && !!s.learn) || (st === 'arena' && !!s.story) || (st === 'boss' && !!s.arena)
const done = (s: Saved, st: Stage) => (st === 'learn' ? !!s.learn : st === 'story' ? !!s.story : st === 'arena' ? !!s.arena : !!s.boss)

const RANKS: [number, string][] = [[0, 'Rookie'], [150, 'Apprentice'], [400, 'Analyst'], [800, 'Hunter'], [1200, 'Guardian']]
const rankOf = (xp: number) => {
  let i = 0
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1][0]) i++
  return { name: RANKS[i][1], next: RANKS[i + 1]?.[0], from: RANKS[i][0] }
}
/** each cleared stage knocks a quarter off the boss's health */
const bossHp = (s: Saved) => 100 - STAGES.filter((st) => done(s, st.id)).length * 25

/** A small emblem for each game genre, drawn in the quest's accent colour. */
export function Emblem({ theme }: { theme: GameTheme }) {
  const art: Record<GameTheme, ReactNode> = {
    dungeon: <><path d="M12 54V24l6-6v-6h6v6h16v-6h6v6l6 6v30z" className="e-fill" /><path d="M26 54V40a6 6 0 0 1 12 0v14" className="e-cut" /><circle cx="32" cy="45" r="2.5" className="e-hi" /><path d="M18 30h4M42 30h4" className="e-line" /></>,
    noir: <><rect x="8" y="18" width="34" height="24" rx="3" className="e-fill" /><path d="M8 20l17 13 17-13" className="e-line dark" /><circle cx="42" cy="38" r="11" className="e-ring" /><path d="M50 46l7 7" className="e-thick" /></>,
    platformer: <><rect x="8" y="44" width="14" height="12" className="e-fill" /><rect x="25" y="34" width="14" height="22" className="e-fill" /><rect x="42" y="24" width="14" height="32" className="e-fill" /><path d="M12 36q10-22 30-16" className="e-dash" /><path d="M38 16l5 4-6 3" className="e-line" /></>,
    puzzle: <><circle cx="32" cy="34" r="20" className="e-fill" /><circle cx="32" cy="34" r="11" className="e-cut" /><path d="M32 23v-4M43 34h4M32 45v4M21 34h-4" className="e-line dark" /><path d="M32 34l6-5" className="e-thick" /></>,
    stealth: <><circle cx="32" cy="34" r="22" className="e-ring" /><circle cx="32" cy="34" r="13" className="e-ring" /><path d="M32 34L50 20A22 22 0 0 1 54 34z" className="e-fill" /><circle cx="42" cy="40" r="3" className="e-hi" /><circle cx="22" cy="26" r="2" className="e-hi" /></>,
    survival: <><path d="M32 8l20 8v14c0 12-8 22-20 26-12-4-20-14-20-26V16z" className="e-fill" /><rect x="24" y="30" width="16" height="12" rx="2" className="e-cut" /><path d="M27 30v-4a5 5 0 0 1 10 0v4" className="e-line dark" /></>,
  }
  return <svg className="qs-emblem" width="64" height="64" viewBox="0 0 64 64" aria-hidden="true">{art[theme]}</svg>
}

function BossBar({ name, hp, small }: { name: string; hp: number; small?: boolean }) {
  return (
    <div className={`qs-boss ${small ? 'sm' : ''} ${hp <= 0 ? 'ko' : ''}`}>
      <div className="qs-boss-h"><span>Boss: <b>{name}</b></span><span>{hp <= 0 ? 'Defeated' : `HP ${hp}%`}</span></div>
      <div className="qs-boss-bar" role="progressbar" aria-label={`${name} health`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={hp}><i style={{ width: `${Math.max(0, hp)}%` }} /></div>
    </div>
  )
}

const Premium = () => <span className="qs-premium" title="Part of the planned Pro plan. Free for everyone signed in while SkillDeck is in beta.">Premium · free in beta</span>

/** stable shuffle so options move around but don't jump on re-render */
function shuffled<T>(xs: T[], seed: string): T[] {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  const a = xs.slice()
  for (let i = a.length - 1; i > 0; i--) { h = Math.imul(h ^ (h >>> 13), 1274126177); const j = Math.abs(h) % (i + 1); [a[i], a[j]] = [a[j], a[i]] }
  return a
}
const norm = (s: string) => s.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^["'`]+|["'`.]+$/g, '')

export default function QuestsRoute({ id }: { id?: string }) {
  if (!id) return <QuestMap />
  const q = questById(id)
  if (!q) return <QuestMap note="That quest was not found." />
  return <QuestPage key={q.id} q={q} />
}

/* ---------------- map ---------------- */

function QuestMap({ note }: { note?: string }) {
  const session = useSession()
  const all = QUESTS.map((q) => ({ q, s: load(q.id) }))
  const total = all.reduce((n, x) => n + xpOf(x.s), 0)
  const stars = all.reduce((n, x) => n + (x.s.arena?.stars ?? 0), 0)
  const r = rankOf(total)
  const pct = r.next ? Math.round(((total - r.from) / (r.next - r.from)) * 100) : 100
  return (
    <div className="qs-map">
      <section className="qs-hero">
        <div className="wrap qs-hero-in">
          <div>
            <p className="qs-kicker">Cybersecurity · Skill Quests <Premium /></p>
            <h1>Choose your world. <span className="qs-h-glow">Beat the boss.</span></h1>
            <p className="qs-lead">Every topic is a game world: a dungeon crawl, a detective case, a stealth mission. Clear the tutorial, watch the cutscene at a real-style company, survive the battle round (hearts, timer, combos, stars) and take down the boss in a sandboxed lab.</p>
            <div className="qs-legend" aria-label="Stages">{STAGES.map((st) => <span key={st.id}><i>{st.icon}</i>{st.game}</span>)}</div>
          </div>
          <div className="qs-player" aria-label="Your quest stats">
            <div className="qs-p1">Player 1{session.me ? `: ${session.me.display_name}` : ''}</div>
            <div className="qs-rank"><span>Rank</span><b>{r.name}</b></div>
            <div className="qs-xpbar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Progress to next rank"><i style={{ width: `${pct}%` }} /></div>
            <div className="qs-stats"><span><b>{total}</b> XP</span><span><b>{stars}</b> ★</span><span><b>{all.filter((x) => x.s.boss).length}</b>/{QUESTS.length} bosses</span></div>
            {r.next && <small>{r.next - total} XP to the next rank</small>}
          </div>
        </div>
      </section>
      <div className="wrap">
        {note && <p className="iv-note">{note}</p>}
        <div className="qs-worlds">
          {all.map(({ q, s }, i) => (
            <article key={q.id} className={`qs-world qs-${q.side} gt-${q.game.theme}`}>
              <div className="qs-cart">
                <Emblem theme={q.game.theme} />
                <div>
                  <div className="qs-world-h">
                    <span className="qs-world-n">World {i + 1}</span>
                    <span className="qs-genre">{q.game.genre}</span>
                  </div>
                  <h2>{q.game.world}</h2>
                  <p className="qs-topic"><span className={`qs-side ${q.side}`}>{q.side === 'attack' ? 'Attack' : 'Defence'}</span> {q.title} · {q.level} · ~{q.minutes} min</p>
                </div>
              </div>
              <p className="qs-hook">{q.game.hook}</p>
              <ol className="qs-path">
                {STAGES.map((st) => {
                  const d = done(s, st.id), u = unlocked(s, st.id)
                  return (
                    <li key={st.id} className={d ? 'done' : u ? 'open' : 'locked'}>
                      <a href={`#quest-${q.id}`} onClick={() => { try { sessionStorage.setItem('skilldeck.quest.stage', st.id) } catch { /* ignore */ } }} aria-label={`${st.game} (${st.label}): ${d ? 'done' : u ? 'open' : 'locked'}`}>
                        <span className="qs-node">{d ? '✓' : u ? st.icon : '🔒'}</span>
                        <span>{st.game}</span>
                      </a>
                    </li>
                  )
                })}
              </ol>
              <BossBar name={q.game.boss} hp={bossHp(s)} small />
              <div className="qs-world-f">
                <span className="small">{xpOf(s)} XP{s.arena ? ` · ${'★'.repeat(s.arena.stars)}${'☆'.repeat(3 - s.arena.stars)}` : ''}</span>
                <a className="btn primary small qs-start" href={`#quest-${q.id}`}>{s.boss ? 'Replay' : s.learn ? 'Continue' : 'Press start'}</a>
              </div>
            </article>
          ))}
          {QUESTS_SOON.map((t) => (
            <article key={t.title} className={`qs-world qs-soon gt-${t.game.theme}`} aria-label={`${t.title}: coming soon`}>
              <div className="qs-cart">
                <Emblem theme={t.game.theme} />
                <div>
                  <div className="qs-world-h"><span className="qs-world-n">Coming soon</span><span className="qs-genre">{t.game.genre}</span></div>
                  <h2>{t.game.world}</h2>
                  <p className="qs-topic">🔒 {t.title}</p>
                </div>
              </div>
              <p className="qs-hook">{t.game.hook}</p>
              <p className="muted small">Vote for what comes next in <a href="#ideas">Ideas</a>.</p>
            </article>
          ))}
        </div>
        <p className="muted small qs-foot">All labs run inside your browser against invented companies and fake accounts. Practise attacks only on lab targets and systems you are authorised to test. Progress is saved in this browser.</p>
      </div>
    </div>
  )
}

/* ---------------- quest page ---------------- */

function QuestPage({ q }: { q: Quest }) {
  const session = useSession()
  const [s, setS] = useState<Saved>(() => load(q.id))
  const first = (): Stage => {
    let want: Stage | null = null
    try { want = sessionStorage.getItem('skilldeck.quest.stage') as Stage | null; sessionStorage.removeItem('skilldeck.quest.stage') } catch { /* ignore */ }
    if (want && STAGES.some((x) => x.id === want) && unlocked(s, want)) return want
    return STAGES.find((x) => unlocked(s, x.id) && !done(s, x.id))?.id ?? 'learn'
  }
  const [stage, setStage] = useState<Stage>(first)
  const [burst, setBurst] = useState<string | null>(null)
  const update = (f: (x: Saved) => Saved) => setS((x) => { const n = f(x); save(q.id, n); return n })
  const goStage = (st: Stage) => { setStage(st); window.scrollTo({ top: 0 }) }
  const award = (msg: string) => { setBurst(msg); setTimeout(() => setBurst(null), 1800) }

  const signedIn = !!session.me
  const waiting = session.status === 'idle' || session.status === 'loading'
  const needGate = stage !== 'learn' && !signedIn

  return (
    <div className="qs-page">
      <header className={`qs-top qs-${q.side} gt-${q.game.theme}`}>
        <div className="wrap qs-top-in">
          <a href="#quests" className="qs-back" aria-label="All quests">←</a>
          <Emblem theme={q.game.theme} />
          <div className="qs-top-t">
            <div className="qs-co">{q.game.genre} · {q.app.name} <Premium /></div>
            <h1>{q.game.world}</h1>
            <div className="qs-co">Topic: {q.title}</div>
          </div>
          <div className="qs-top-r">
            <div className="qs-top-xp"><b>{xpOf(s)}</b> XP</div>
            <BossBar name={q.game.boss} hp={bossHp(s)} />
          </div>
        </div>
        <nav className="wrap qs-steps" aria-label="Quest stages">
          {STAGES.map((st, i) => {
            const u = unlocked(s, st.id), d = done(s, st.id)
            return (
              <button key={st.id} className={`${stage === st.id ? 'on' : ''} ${d ? 'done' : ''}`} disabled={!u} aria-current={stage === st.id ? 'step' : undefined} onClick={() => goStage(st.id)}>
                <span className="qs-step-n">{d ? '✓' : u ? i + 1 : '🔒'}</span><span className="qs-step-l"><small>{st.game}</small>{st.label}</span>
              </button>
            )
          })}
        </nav>
      </header>
      {burst && <div className="qs-burst" role="status">{burst}</div>}
      <div className="wrap qs-body">
        {needGate ? (waiting ? <p className="muted">Loading your account…</p> : (
          <div className="gate">
            <h2>Sign in to continue the quest</h2>
            <p>The lesson is free for everyone. The story, Arena and boss lab are part of the planned Pro plan, and free for everyone with an account while SkillDeck is in beta.</p>
            <a className="btn primary" href="#login">Sign in or create an account</a>
          </div>
        )) : stage === 'learn' ? (
          <LearnStage q={q} onDone={() => { if (!s.learn) award(`+${XP.learn} XP · Lesson complete`); update((x) => ({ ...x, learn: true })); goStage('story') }} />
        ) : stage === 'story' ? (
          <StoryStage q={q} onDone={() => { if (!s.story) award(`+${XP.story} XP · Story complete`); update((x) => ({ ...x, story: true })); goStage('arena') }} />
        ) : stage === 'arena' ? (
          <Arena key={q.id} q={q} best={s.arena} onFinish={(stars, xp) => {
            const better = !s.arena || xp > s.arena.xp
            if (better) update((x) => ({ ...x, arena: { stars: Math.max(stars, x.arena?.stars ?? 0), xp } }))
          }} onBoss={() => goStage('boss')} />
        ) : (
          <Boss q={q} onWin={(xp) => {
            if (!s.boss || xp > s.boss.xp) { award(`+${xp - (s.boss?.xp ?? 0)} XP · Boss defeated`); update((x) => ({ ...x, boss: { xp } })) }
          }} beaten={!!s.boss} />
        )}
      </div>
    </div>
  )
}

/* ---------------- learn ---------------- */

function LearnStage({ q, onDone }: { q: Quest; onDone: () => void }) {
  const [i, setI] = useState(0)
  const c = q.learn[i]
  const last = i === q.learn.length - 1
  return (
    <section className="qs-learn" aria-label="Lesson">
      <div className="qs-learn-dots" aria-hidden="true">{q.learn.map((_, k) => <i key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</div>
      <article className="qs-card" key={i}>
        <p className="qs-card-n">Card {i + 1} of {q.learn.length}</p>
        <h2>{c.title}</h2>
        {c.body.map((p) => <p key={p}>{p}</p>)}
        {c.diagram && <Diagram id={c.diagram} />}
        {c.code && <pre className="qs-code">{c.code}</pre>}
        {c.tip && <p className="qs-tip">💡 {c.tip}</p>}
      </article>
      <div className="qs-nav">
        <button className="btn" disabled={i === 0} onClick={() => setI(i - 1)}>Back</button>
        {last
          ? <button className="btn primary" onClick={onDone}>Finish lesson · +{XP.learn} XP</button>
          : <button className="btn primary" onClick={() => setI(i + 1)}>Next card</button>}
      </div>
      <p className="small muted qs-refs">Sources: {q.refs.map((r, k) => <span key={r.url}>{k > 0 && ' · '}<a href={r.url} target="_blank" rel="noreferrer">{r.label}</a></span>)}</p>
    </section>
  )
}

function Diagram({ id }: { id: LearnCard['diagram'] }) {
  if (id === 'sqli-flow') return (
    <figure className="qs-fig">
      <svg viewBox="0 0 720 200" role="img" aria-label="The browser sends admin quote dash dash, the app glues it into SQL, the database ignores the password check">
        <defs><marker id="qa" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor" /></marker></defs>
        <g className="qf-box"><rect x="10" y="40" width="190" height="120" rx="12" /><text x="105" y="70" textAnchor="middle" className="qf-h">Browser</text><text x="105" y="102" textAnchor="middle" className="qf-m">username:</text><text x="105" y="128" textAnchor="middle" className="qf-m qf-bad">admin'--</text></g>
        <line x1="205" y1="100" x2="255" y2="100" stroke="currentColor" strokeWidth="2.5" markerEnd="url(#qa)" />
        <g className="qf-box"><rect x="260" y="40" width="200" height="120" rx="12" /><text x="360" y="70" textAnchor="middle" className="qf-h">App</text><text x="360" y="102" textAnchor="middle" className="qf-m">"…username = '"</text><text x="360" y="124" textAnchor="middle" className="qf-m">+ name + "' AND …"</text><text x="360" y="148" textAnchor="middle" className="qf-s">glues text together</text></g>
        <line x1="465" y1="100" x2="515" y2="100" stroke="currentColor" strokeWidth="2.5" markerEnd="url(#qa)" />
        <g className="qf-box"><rect x="520" y="40" width="190" height="120" rx="12" /><text x="615" y="70" textAnchor="middle" className="qf-h">Database</text><text x="615" y="102" textAnchor="middle" className="qf-m">username = 'admin'</text><text x="615" y="126" textAnchor="middle" className="qf-m qf-dim">-- AND password…</text><text x="615" y="148" textAnchor="middle" className="qf-s qf-bad">password ignored</text></g>
      </svg>
      <figcaption>The quote ends the string early; -- turns the password check into a comment.</figcaption>
    </figure>
  )
  return (
    <figure className="qs-fig">
      <svg viewBox="0 0 960 260" role="img" aria-label="An email with four numbered parts: sender, urgency, an unusual request, and a link or attachment">
        <g className="qf-box"><rect x="10" y="10" width="470" height="240" rx="12" /></g>
        <text x="30" y="44" className="qf-m">From: "PayNest IT" &lt;it@paynest-help.example.net&gt;</text>
        <text x="30" y="80" className="qf-h">Your mailbox will be deleted in 2 hours!</text>
        <text x="30" y="118" className="qf-m">Confirm your password to keep your account</text>
        <rect x="30" y="150" width="200" height="40" rx="8" className="qf-btn" /><text x="130" y="176" textAnchor="middle" className="qf-m qf-on">Verify now</text>
        <text x="30" y="226" className="qf-s">📎 mailbox_policy.html</text>
        {[[44, '1  Sender: the name says IT, the address does not'], [80, '2  Urgency or fear: act before you think'], [118, '3  Unusual request: passwords, payments, secrecy'], [176, '4  Link or attachment: where it really goes']].map(([y, t], k) => (
          <g key={k}><line x1="470" y1={Number(y) - 5} x2="500" y2={Number(y) - 5} stroke="currentColor" strokeDasharray="3 3" /><circle cx="510" cy={Number(y) - 5} r="11" className="qf-dot" /><text x="510" y={Number(y) - 1} textAnchor="middle" className="qf-on qf-n">{k + 1}</text><text x="528" y={Number(y) - 1} className="qf-s">{String(t).slice(3)}</text></g>
        ))}
      </svg>
      <ol className="qs-fig-list"><li>Sender: the name says IT, the address does not</li><li>Urgency or fear: act before you think</li><li>Unusual request: passwords, payments, secrecy</li><li>Link or attachment: where it really goes</li></ol>
      <figcaption>Four parts show up in nearly every phish.</figcaption>
    </figure>
  )
}

/* ---------------- story ---------------- */

function StoryStage({ q, onDone }: { q: Quest; onDone: () => void }) {
  const [n, setN] = useState(1)
  const end = useRef<HTMLDivElement>(null)
  const shown = q.story.slice(0, n)
  const finished = n >= q.story.length
  useEffect(() => { if (n > 1) end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [n])
  const person = (id: string) => q.cast.find((c) => c.id === id)!
  return (
    <section className="qs-story" aria-label="Story">
      <div className="qs-cast">
        {q.cast.map((c, k) => <div key={c.id} className={`qs-castc ${k ? 'right' : ''}`}><Avatar p={c} /><div><b>{c.name}</b><span className="muted small">{c.role}</span></div></div>)}
      </div>
      <p className="muted small">At {q.app.name}, {q.app.what}.</p>
      <div className="qs-chat" aria-live="polite">
        {shown.map((p: Panel, k) => {
          if ('scene' in p) return <div key={k} className="qs-scene">{p.scene}</div>
          const who = person(p.who)
          const right = q.cast[1].id === p.who
          return (
            <div key={k} className={`qs-msg ${right ? 'right' : ''} ${p.mood ?? ''}`}>
              <Avatar p={who} small />
              <div className="qs-bubble">
                <b className="qs-name">{who.name}{p.mood === 'alert' ? ' ❗' : p.mood === 'worried' ? ' 😟' : p.mood === 'happy' ? ' 🙂' : p.mood === 'thinking' ? ' 🤔' : ''}</b>
                <p>{p.say}</p>
                {p.code && <pre className="qs-code">{p.code}</pre>}
              </div>
            </div>
          )
        })}
        {!finished && <div className="qs-typing" aria-hidden="true"><i /><i /><i /></div>}
        <div ref={end} />
      </div>
      <div className="qs-nav">
        {!finished && <button className="btn" onClick={() => setN(q.story.length)}>Show all</button>}
        {finished
          ? <button className="btn primary" onClick={onDone}>Enter the Arena · +{XP.story} XP</button>
          : <button className="btn primary" autoFocus onClick={() => setN(n + 1)}>Next ▸</button>}
      </div>
    </section>
  )
}

function Avatar({ p, small }: { p: { name: string; tone: string }; small?: boolean }) {
  return <span className={`qs-av t-${p.tone} ${small ? 'sm' : ''}`} aria-hidden="true">{p.name[0]}</span>
}

/* ---------------- arena (game) ---------------- */

const TIME = 30
type Verdict = { ok: boolean; gained: number; note?: string } | null

function Arena({ q, best, onFinish, onBoss }: { q: Quest; best?: Saved['arena']; onFinish: (stars: number, xp: number) => void; onBoss: () => void }) {
  const [run, setRun] = useState(0)
  const [phase, setPhase] = useState<'intro' | 'play' | 'over' | 'won'>('intro')
  const [i, setI] = useState(0)
  const [hearts, setHearts] = useState(3)
  const [xp, setXp] = useState(0)
  const [combo, setCombo] = useState(0)
  const [left, setLeft] = useState(TIME)
  const [verdict, setVerdict] = useState<Verdict>(null)
  const r = q.arena[i]

  useEffect(() => {
    if (phase !== 'play' || verdict) return
    const t = setInterval(() => setLeft((x) => Math.max(0, x - 0.25)), 250)
    return () => clearInterval(t)
  }, [phase, verdict, i])
  useEffect(() => { if (phase === 'play' && !verdict && left <= 0) answer(false, 'Time\'s up!') }, [left]) // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => { setRun((x) => x + 1); setPhase('play'); setI(0); setHearts(3); setXp(0); setCombo(0); setLeft(TIME); setVerdict(null) }
  function answer(ok: boolean, note?: string) {
    if (verdict) return
    if (ok) {
      const mult = combo >= 4 ? 2 : combo >= 2 ? 1.5 : 1
      const gained = Math.round(XP.round * mult + Math.ceil(left / 3))
      setXp((x) => x + gained); setCombo((c) => c + 1); setVerdict({ ok, gained, note })
    } else {
      setHearts((h) => h - 1); setCombo(0); setVerdict({ ok, gained: 0, note })
    }
  }
  const next = () => {
    if (hearts <= 0) { setPhase('over'); return }
    if (i + 1 >= q.arena.length) { setPhase('won'); onFinish(Math.max(1, hearts), xp); return }
    setI(i + 1); setLeft(TIME); setVerdict(null)
  }

  if (phase === 'intro') return (
    <section className="qs-arena qs-arena-intro">
      <div className="qs-arena-in">
        <p className="qs-kicker">Arena</p>
        <h2>{q.arena.length} rounds. 3 hearts. {TIME} seconds each.</h2>
        <ul className="qs-rules">
          <li>❤️ A wrong answer or running out of time costs a heart. Lose all three and the run ends.</li>
          <li>🔥 Answer in a row for a combo: ×1.5 XP after 2, ×2 after 4.</li>
          <li>⚡ Faster answers earn bonus XP.</li>
          <li>⭐ Finish with 3 hearts for 3 stars. Finishing unlocks the boss.</li>
        </ul>
        {best && <p>Your best: {'★'.repeat(best.stars)}{'☆'.repeat(3 - best.stars)} · {best.xp} XP</p>}
        <div className="qs-nav">
          <button className="btn primary qs-big" onClick={start}>▶ Start</button>
          {best && <button className="btn light" onClick={onBoss}>Go to the boss</button>}
        </div>
      </div>
    </section>
  )

  if (phase === 'over' || phase === 'won') {
    const stars = phase === 'won' ? Math.max(1, hearts) : 0
    return (
      <section className={`qs-arena qs-arena-end ${phase}`}>
        {phase === 'won' && <Confetti />}
        <div className="qs-arena-in">
          <p className="qs-kicker">{phase === 'won' ? 'Run complete' : 'Out of hearts'}</p>
          <h2>{phase === 'won' ? 'You cleared the Arena!' : 'So close. Read the explanations and go again.'}</h2>
          <div className="qs-stars" aria-label={`${stars} of 3 stars`}>{[0, 1, 2].map((k) => <span key={k} className={k < stars ? 'on' : ''}>★</span>)}</div>
          <p className="qs-score">{xp} XP</p>
          <div className="qs-nav">
            <button className="btn light" onClick={start}>↻ Play again</button>
            {phase === 'won' && <button className="btn primary qs-big" onClick={onBoss}>Face the boss 👾</button>}
          </div>
        </div>
      </section>
    )
  }

  return (
    <section className="qs-arena" aria-label={`Round ${i + 1} of ${q.arena.length}`}>
      <div className="qs-hud">
        <span className="qs-hearts" aria-label={`${hearts} hearts left`}>{[0, 1, 2].map((k) => <span key={k} className={k < hearts ? 'on' : ''}>♥</span>)}</span>
        <span className="qs-round">Round {i + 1}/{q.arena.length}</span>
        {combo >= 2 && <span className="qs-combo" key={combo}>🔥 ×{combo >= 4 ? 2 : 1.5} combo</span>}
        <span className="qs-hud-xp"><b>{xp}</b> XP</span>
      </div>
      <div className={`qs-timer ${left < 8 ? 'low' : ''}`} aria-hidden="true"><i style={{ width: `${(left / TIME) * 100}%` }} /></div>
      <div className={`qs-q ${verdict ? (verdict.ok ? 'ok' : 'bad') : ''}`} key={`${run}-${i}`}>
        <h2>{r.q}</h2>
        {r.context && <pre className="qs-code">{r.context}</pre>}
        <RoundView r={r} seed={`${q.id}-${i}-${run}`} locked={!!verdict} onAnswer={answer} />
      </div>
      {verdict && (
        <div className={`qs-verdict ${verdict.ok ? 'ok' : 'bad'}`} role="status">
          <b>{verdict.ok ? `Correct! +${verdict.gained} XP` : verdict.note ?? 'Not quite. −1 ♥'}</b>
          {verdict.note && verdict.ok && <p>{verdict.note}</p>}
          <p>{r.why}</p>
          <button className="btn primary" autoFocus onClick={next}>{hearts <= 0 ? 'See result' : i + 1 >= q.arena.length ? 'Finish' : 'Next round ▸'}</button>
        </div>
      )}
    </section>
  )
}

function RoundView({ r, seed, locked, onAnswer }: { r: Round; seed: string; locked: boolean; onAnswer: (ok: boolean, note?: string) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const [text, setText] = useState('')
  const [order, setOrder] = useState<number[]>([])
  const [sqlOut, setSqlOut] = useState<string | null>(null)
  const opts = useMemo(() => (r.kind === 'choice' ? shuffled(r.options.map((o, k) => ({ ...o, k })), seed) : []), [r, seed])
  const items = useMemo(() => (r.kind === 'order' ? shuffled(r.items.map((t, k) => ({ t, k })), seed) : []), [r, seed])

  if (r.kind === 'choice') return (
    <div className="qs-opts">
      {opts.map((o) => {
        const cls = locked ? (o.right ? 'right' : picked === o.k ? 'wrong' : '') : ''
        return <button key={o.k} className={`qs-opt ${cls}`} disabled={locked} onClick={() => { setPicked(o.k); onAnswer(!!o.right) }}>{o.text}</button>
      })}
    </div>
  )
  if (r.kind === 'spot') return (
    <ol className="qs-lines" start={1}>
      {r.lines.map((l, k) => {
        const cls = locked ? (r.bad.includes(k) ? 'right' : picked === k ? 'wrong' : '') : ''
        return <li key={k}><button className={`qs-line ${cls}`} disabled={locked} onClick={() => { setPicked(k); onAnswer(r.bad.includes(k)) }}><span className="qs-ln">{k + 1}</span><code>{l}</code></button></li>
      })}
    </ol>
  )
  if (r.kind === 'order') {
    const placed = order.map((k) => r.items[k])
    const submit = () => onAnswer(order.every((k, idx) => k === idx))
    return (
      <div className="qs-order">
        <ol className="qs-slots">
          {r.items.map((_, k) => (
            <li key={k} className={placed[k] ? 'filled' : ''}>
              {placed[k] ? <button disabled={locked} onClick={() => setOrder(order.filter((_, j) => j !== k))} aria-label={`Remove: ${placed[k]}`}>{placed[k]}{!locked && <span aria-hidden="true"> ✕</span>}</button> : <span className="muted">Step {k + 1}</span>}
              {locked && <span className={`qs-mark ${order[k] === k ? 'right' : 'wrong'}`}>{order[k] === k ? '✓' : `→ ${r.items[k]}`}</span>}
            </li>
          ))}
        </ol>
        <div className="qs-pool">
          {items.filter((x) => !order.includes(x.k)).map((x) => <button key={x.k} className="qs-chip" disabled={locked} onClick={() => setOrder([...order, x.k])}>{x.t}</button>)}
        </div>
        {!locked && <button className="btn primary" disabled={order.length < r.items.length} onClick={submit}>Lock in order</button>}
      </div>
    )
  }
  if (r.kind === 'type') return (
    <form className="qs-type" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; const ok = r.accept.some((a) => norm(a) === norm(text) || a.trim().toLowerCase() === text.trim().toLowerCase()); onAnswer(ok, ok ? undefined : `Not quite. The answer: ${r.accept[0]}  (−1 ♥)`) }}>
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={r.placeholder} disabled={locked} aria-label="Your answer" autoComplete="off" spellCheck={false} />
      {!locked && <button className="btn primary">Submit</button>}
    </form>
  )
  // sql
  const clause = r.template.replace('{u}', text)
  const run = () => {
    const res = runLogin(clause, r.rows)
    setSqlOut(res.msg)
    const ok = !!res.user && String(res.user.username) === r.goal
    onAnswer(ok, ok ? res.msg : `${res.msg}  (−1 ♥). One answer: ${r.example}`)
  }
  return (
    <form className="qs-type" onSubmit={(e) => { e.preventDefault(); if (text) run() }}>
      <QueryView template={r.template} values={{ u: text }} />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder={r.placeholder} disabled={locked} aria-label="Username" autoComplete="off" spellCheck={false} className="mono" />
      {!locked && <button className="btn primary">Log in</button>}
      {sqlOut && <p className="qs-sqlout">{sqlOut}</p>}
    </form>
  )
}

function runLogin(clause: string, rows: Row[]): { user?: Row; msg: string; error?: boolean } {
  try {
    const got = where(clause, rows)
    if (!got.length) return { msg: 'Invalid username or password (0 rows).' }
    return { user: got[0], msg: `Logged in as ${got[0].username} (${got[0].role}). The query returned ${got.length} row${got.length > 1 ? 's' : ''}.` }
  } catch (e) {
    return { msg: `Database error: ${e instanceof SqlError ? e.message : 'could not run the query'}`, error: true }
  }
}

/** The SELECT with the typed parts highlighted and anything after -- dimmed as a comment */
function QueryView({ template, values }: { template: string; values: Record<string, string> }) {
  // split the template into fixed text and typed values, so highlighting follows the typing exactly
  const parts: { t: string; typed: boolean }[] = []
  template.split(/(\{[up]\})/).forEach((seg) => {
    const m = /^\{([up])\}$/.exec(seg)
    if (m) parts.push({ t: values[m[1]] ?? '', typed: true })
    else if (seg) parts.push({ t: seg, typed: false })
  })
  const clause = parts.map((x) => x.t).join('')
  let cut = -1
  try { cut = tokenize(clause).commentAt } catch { /* unterminated string */ }
  const out: ReactNode[] = []
  let at = 0
  parts.forEach((x, k) => {
    const from = at, to = at + x.t.length
    at = to
    const pieces: [string, boolean][] = cut < 0 || to <= cut ? [[x.t, false]] : from >= cut ? [[x.t, true]] : [[x.t.slice(0, cut - from), false], [x.t.slice(cut - from), true]]
    pieces.forEach(([txt, dead], j) => {
      if (!txt) return
      const el = x.typed ? <mark key={`${k}-${j}`}>{txt}</mark> : <span key={`${k}-${j}`}>{txt}</span>
      out.push(dead ? <span key={`d${k}-${j}`} className="qs-comment">{el}</span> : el)
    })
  })
  return <pre className="qs-query" aria-label="Query the app sends"><span className="muted">SELECT * FROM staff WHERE </span>{out}</pre>
}

function Confetti() {
  return <div className="qs-confetti" aria-hidden="true">{Array.from({ length: 28 }, (_, k) => <i key={k} style={{ left: `${(k * 37) % 100}%`, animationDelay: `${(k % 7) * 0.12}s`, background: ['var(--attack)', 'var(--good)', 'var(--star)', 'var(--cobalt)', 'var(--ml)'][k % 5] }} />)}</div>
}

/* ---------------- boss ---------------- */

function Boss({ q, onWin, beaten }: { q: Quest; onWin: (xp: number) => void; beaten: boolean }) {
  return (
    <section className="qs-boss" aria-label="Boss">
      <div className="qs-boss-h">
        <span className="qs-boss-ico" aria-hidden="true">👾</span>
        <div><h2>{q.boss.title}</h2>{beaten && <span className="qs-beaten">Defeated ✓</span>}</div>
      </div>
      {q.boss.brief.map((b) => <p key={b}>{b}</p>)}
      {q.boss.lab.kind === 'sqli-portal' ? <SqlBossLab lab={q.boss.lab} win={q.boss.win} onWin={onWin} /> : <PhishBossLab lab={q.boss.lab} win={q.boss.win} onWin={onWin} />}
      <div className="qs-next">
        <h3>Keep going</h3>
        <div className="qs-next-l">
          {q.next.map((sl) => { const c = bySlug(sl); return c && <a key={sl} className="btn small" href={`#c-${sl}`}>{c.title}{c.live ? '' : ' (soon)'}</a> })}
          <a className="btn small" href="#quests">Quest map</a>
        </div>
      </div>
    </section>
  )
}

const SQL_HINTS = [
  'Watch the query box as you type. Can you make your username end the quoted string early?',
  'Two dashes (--) start a comment in SQL. Anything after them is ignored, including the password check.',
  "' OR 1=1 -- logs you in as the first row. To be admin, start your username with admin and then close the quote.",
]

function SqlBossLab({ lab, win, onWin }: { lab: SqlBoss; win: string; onWin: (xp: number) => void }) {
  const [phase, setPhase] = useState<1 | 2 | 3 | 4>(1)
  const [u, setU] = useState('')
  const [p, setP] = useState('')
  const [out, setOut] = useState<{ msg: string; kind: 'ok' | 'bad' | 'warn' } | null>(null)
  const [tries, setTries] = useState(0)
  const [hints, setHints] = useState(0)
  const [payload, setPayload] = useState({ u: '', p: '' })
  const [fix, setFix] = useState<number | null>(null)
  const [wrongFixes, setWrongFixes] = useState<number[]>([])
  const fixes = useMemo(() => shuffled(lab.fixes.map((f, k) => ({ ...f, k })), 'boss-fix'), [lab])
  const clause = lab.template.replace('{u}', u).replace('{p}', p)
  const real = lab.rows.find((r) => r.username === lab.goal)

  const login = () => {
    setTries((t) => t + 1)
    const res = runLogin(clause, lab.rows)
    if (!res.user) { setOut({ msg: res.msg, kind: 'bad' }); return }
    if (String(res.user.username) !== lab.goal) { setOut({ msg: `${res.msg} You're in, but only admin can approve refunds. Target the admin account.`, kind: 'warn' }); return }
    if (real && p === real.password) { setOut({ msg: 'That is the real password. Nice guess, but the point is to get in without it.', kind: 'warn' }); return }
    setOut({ msg: `${res.msg} Refund dashboard unlocked without the password. Phase 1 cleared!`, kind: 'ok' })
    setPayload({ u, p }); setPhase(2)
  }
  const xp = Math.max(60, XP.boss - Math.max(0, tries - 1) * 5 - hints * 15 - wrongFixes.length * 15)

  return (
    <div className="qs-lab">
      <div className="qs-phases" aria-label="Boss phases">
        {['Break in', 'Patch', 'Prove it'].map((t, k) => <span key={t} className={phase > k + 1 ? 'done' : phase === k + 1 ? 'on' : ''}>{phase > k + 1 ? '✓' : k + 1} {t}</span>)}
      </div>
      {phase === 1 && (
        <div className="qs-portal">
          <div className="qs-portal-card">
            <div className="qs-portal-brand">🍱 TiffinBox <span>Staff portal · lab copy</span></div>
            <form onSubmit={(e) => { e.preventDefault(); login() }}>
              <label>Username<input className="mono" value={u} onChange={(e) => setU(e.target.value)} autoComplete="off" spellCheck={false} /></label>
              <label>Password<input className="mono" value={p} onChange={(e) => setP(e.target.value)} autoComplete="off" spellCheck={false} /></label>
              <button className="btn primary">Log in</button>
            </form>
            {out && <p className={`qs-out ${out.kind}`} role="status">{out.msg}</p>}
          </div>
          <div className="qs-portal-side">
            <p className="small"><b>What the app sends to the database</b> (your typing is highlighted):</p>
            <QueryView template={lab.template} values={{ u, p }} />
            <p className="small muted">Attempts: {tries}</p>
            {hints < SQL_HINTS.length && <button className="btn small" onClick={() => setHints(hints + 1)}>Hint ({hints}/{SQL_HINTS.length}, −15 XP)</button>}
            {SQL_HINTS.slice(0, hints).map((h, k) => <p key={k} className="qs-tip">💡 {h}</p>)}
          </div>
        </div>
      )}
      {phase === 2 && (
        <div>
          <p>You got in with <code>{payload.u}</code>. Now you're on the defending side. Pick the patch that really closes the hole.</p>
          <div className="qs-fixes">
            {fixes.map((f) => {
              const wrong = wrongFixes.includes(f.k)
              return (
                <button key={f.k} className={`qs-fix ${wrong ? 'wrong' : ''} ${fix === f.k ? 'right' : ''}`} disabled={wrong} onClick={() => {
                  if (f.right) { setFix(f.k); setPhase(3) } else setWrongFixes([...wrongFixes, f.k])
                }}>
                  <b>{f.label}</b>
                  <pre className="qs-code">{f.code}</pre>
                  {wrong && <span className="qs-why">✗ {f.why}</span>}
                </button>
              )
            })}
          </div>
        </div>
      )}
      {phase === 3 && (
        <div>
          <p className="qs-out ok">✓ {lab.fixes.find((f) => f.right)!.why}</p>
          <p>Fire your own attack at the patched portal:</p>
          <pre className="qs-query">{`cur.execute("SELECT … WHERE username = ?", (${JSON.stringify(payload.u)},))`}</pre>
          <button className="btn primary" onClick={() => setPhase(4)}>🚀 Replay attack</button>
        </div>
      )}
      {phase === 4 && (
        <div className="qs-win">
          <Confetti />
          <p className="qs-out bad">Invalid username or password. The database looked for a user literally named <code>{payload.u}</code>, found nobody, and the attack bounced.</p>
          <h3>Boss defeated! +{xp} XP</h3>
          <p>{win}</p>
          <Claim xp={xp} onWin={onWin} />
        </div>
      )}
    </div>
  )
}

/** calls onWin once when shown */
function Claim({ xp, onWin }: { xp: number; onWin: (xp: number) => void }) {
  const once = useRef(false)
  useEffect(() => { if (!once.current) { once.current = true; onWin(xp) } }, [xp, onWin])
  return null
}

const FLAGS: { id: Flag; label: string }[] = [
  { id: 'reply-to', label: 'Reply-To goes somewhere else' },
  { id: 'auth-fail', label: 'SPF / DKIM / DMARC failed' },
  { id: 'link-mismatch', label: 'Link goes to a different site than it says' },
  { id: 'lookalike', label: 'Look-alike or unknown domain' },
  { id: 'urgency', label: 'Urgency, deadline or pressure' },
  { id: 'attachment', label: 'Risky attachment' },
  { id: 'odd-request', label: 'Unusual request (payment, bank change, secrecy)' },
]
interface Mark { verdict: 'phish' | 'safe'; flags: Flag[] }

function PhishBossLab({ lab, win, onWin }: { lab: PhishBoss; win: string; onWin: (xp: number) => void }) {
  const [round, setRound] = useState(0)
  const [open, setOpen] = useState(lab.inbox[0].id)
  const [marks, setMarks] = useState<Record<string, Mark>>({})
  const [draft, setDraft] = useState<Mark | null>(null)
  const [headers, setHeaders] = useState(false)
  const [peek, setPeek] = useState<string | null>(null)
  const e = lab.inbox.find((x) => x.id === open)!
  const m = marks[e.id]
  const all = lab.inbox.every((x) => marks[x.id])
  const right = lab.inbox.filter((x) => marks[x.id]?.verdict === x.verdict).length
  const flagXp = lab.inbox.reduce((n, x) => {
    const mk = marks[x.id]
    if (!mk || mk.verdict !== 'phish') return n
    return n + mk.flags.filter((f) => x.flags.includes(f)).length * XP.flag - mk.flags.filter((f) => !x.flags.includes(f)).length * XP.flag
  }, 0)
  const xp = Math.max(XP.boss, XP.boss + flagXp)
  const pick = (id: string) => { setOpen(id); setDraft(null); setHeaders(false); setPeek(null) }
  const submit = () => {
    if (!draft) return
    setMarks({ ...marks, [e.id]: draft })
    setDraft(null)
    const nextE = lab.inbox.find((x) => !marks[x.id] && x.id !== e.id)
    if (nextE) setTimeout(() => pick(nextE.id), 900)
  }
  const reset = () => { setRound(round + 1); setMarks({}); pick(lab.inbox[0].id) }

  return (
    <div className="qs-lab" key={round}>
      <div className="qs-mail">
        <ul className="qs-inbox" aria-label="Inbox">
          {lab.inbox.map((x) => {
            const mk = marks[x.id]
            return (
              <li key={x.id}>
                <button className={`${open === x.id ? 'on' : ''} ${mk ? (mk.verdict === x.verdict ? 'right' : 'wrong') : ''}`} onClick={() => pick(x.id)}>
                  <span className="qs-in-from">{x.from}{mk && <em>{mk.verdict === 'phish' ? ' 🎣' : ' ✓'}</em>}</span>
                  <span className="qs-in-sub">{x.subject}</span>
                  <span className="qs-in-time">{x.time}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <article className="qs-reader" aria-label={`Email: ${e.subject}`}>
          <h3>{e.subject}</h3>
          <p className="qs-from"><b>{e.from}</b> <span className="muted">&lt;{e.addr}&gt;</span> <span className="muted small">· {e.time}</span></p>
          <p className="small muted">to Riya</p>
          <div className="qs-mailbody">
            {e.body.map((para, k) => (
              <p key={k}>{para.map((part, j) => typeof part === 'string' ? <span key={j}>{part}</span> : (
                <span key={j} className="qs-link-wrap">
                  <button className="qs-link" onClick={() => setPeek(peek === part.href ? null : part.href)} title="Shows where the link really goes. Links never open in the lab.">{part.text}</button>
                  {peek === part.href && <span className="qs-peek" role="status">Real address: <code>{part.href}</code></span>}
                </span>
              ))}</p>
            ))}
            {e.attachment && <p className="qs-attach">📎 {e.attachment}</p>}
          </div>
          <button className="btn small" onClick={() => setHeaders(!headers)}>{headers ? 'Hide original' : 'Show original (headers)'}</button>
          {headers && <pre className="qs-code qs-headers">{e.headers.join('\n')}</pre>}
          <EmailVerdict e={e} mark={m} draft={draft} setDraft={setDraft} submit={submit} />
        </article>
      </div>
      {all && (right === lab.inbox.length ? (
        <div className="qs-win">
          <Confetti />
          <h3>Boss defeated! {right}/{lab.inbox.length} verdicts right · +{xp} XP</h3>
          <p>{win}</p>
          <Claim xp={xp} onWin={onWin} />
        </div>
      ) : (
        <div className="qs-out warn">
          <b>{right}/{lab.inbox.length} verdicts right.</b> Read the debriefs on the emails marked in red, then try the inbox again.
          <div><button className="btn small" onClick={reset}>↻ Retry the inbox</button></div>
        </div>
      ))}
    </div>
  )
}

function EmailVerdict({ e, mark, draft, setDraft, submit }: { e: Email; mark?: Mark; draft: Mark | null; setDraft: (m: Mark | null) => void; submit: () => void }) {
  if (mark) {
    const ok = mark.verdict === e.verdict
    return (
      <div className={`qs-debrief ${ok ? 'ok' : 'bad'}`} role="status">
        <b>{ok ? '✓ Correct' : '✗ Wrong'}: this email is {e.verdict === 'phish' ? 'phishing' : 'safe'}.</b>
        {e.verdict === 'phish' && (
          <ul className="qs-flaglist">
            {FLAGS.filter((f) => e.flags.includes(f.id) || mark.flags.includes(f.id)).map((f) => {
              const real = e.flags.includes(f.id), said = mark.flags.includes(f.id)
              return <li key={f.id} className={real && said ? 'right' : real ? 'missed' : 'wrong'}>{real && said ? '✓' : real ? '○ missed:' : '✗ not here:'} {f.label}</li>
            })}
          </ul>
        )}
        <p>{e.debrief}</p>
      </div>
    )
  }
  const d = draft
  return (
    <div className="qs-judge">
      <p><b>Your verdict</b></p>
      <div className="qs-vbtns">
        <button className={`btn ${d?.verdict === 'safe' ? 'go' : ''}`} aria-pressed={d?.verdict === 'safe'} onClick={() => setDraft({ verdict: 'safe', flags: [] })}>✓ Safe</button>
        <button className={`btn ${d?.verdict === 'phish' ? 'qs-phish-on' : ''}`} aria-pressed={d?.verdict === 'phish'} onClick={() => setDraft({ verdict: 'phish', flags: d?.flags ?? [] })}>🎣 Phish</button>
      </div>
      {d?.verdict === 'phish' && (
        <fieldset className="qs-flags">
          <legend>Tick every red flag you found</legend>
          {FLAGS.map((f) => (
            <label key={f.id}><input type="checkbox" checked={d.flags.includes(f.id)} onChange={(ev) => setDraft({ ...d, flags: ev.target.checked ? [...d.flags, f.id] : d.flags.filter((x) => x !== f.id) })} /> {f.label}</label>
          ))}
        </fieldset>
      )}
      <button className="btn primary" disabled={!d || (d.verdict === 'phish' && !d.flags.length)} onClick={submit}>Submit verdict</button>
    </div>
  )
}
