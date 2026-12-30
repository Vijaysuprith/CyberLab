// Premium console (#premium): one home for premium content and for the member's own plan.
// Plans are granted by the owner or a super admin until payments exist (migration 0013).
import type { ReactNode } from 'react'
import { useSession, MODE } from '../lib/backend'
import { usePlan, usePremiumAccess, PLAN_NAME } from '../lib/premium'
import { QUESTS, QUESTS_SOON, XP } from '../content/quests'
import { CATALOG } from '../content/projects/catalog'
import './premium.css'

const readJson = <T,>(key: string): T | null => { try { return JSON.parse(localStorage.getItem(key) || 'null') as T } catch { return null } }
const questXp = (id: string) => {
  const s = readJson<{ learn?: boolean; story?: boolean; arena?: { xp: number }; boss?: { xp: number } }>(`skilldeck.quest.${id}`) ?? {}
  return { xp: (s.learn ? XP.learn : 0) + (s.story ? XP.story : 0) + (s.arena?.xp ?? 0) + (s.boss?.xp ?? 0), beaten: !!s.boss }
}
const projectDone = (id: string, tickets: number) => {
  const s = readJson<{ solved?: Record<string, string> }>(`skilldeck.project.${id}`)
  const n = Object.keys(s?.solved ?? {}).length
  return { n, done: n >= tickets }
}
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export function PremiumConsole() {
  const s = useSession()
  const plan = usePlan()
  const access = usePremiumAccess()
  const quests = QUESTS.map((q) => ({ q, ...questXp(q.id) }))
  const projects = CATALOG.map((p) => ({ p, ...projectDone(p.id, p.tickets) }))
  const started = projects.filter((x) => x.n > 0)
  return (
    <div className="wrap pm" style={{ paddingBottom: 56 }}>
      <div className="page-h">
        <h1>Premium console</h1>
        <p>Everything in the planned Pro plan, in one place: Skill Quests, Industry Projects and what comes next, with your plan and your progress.</p>
      </div>

      <section className="pm-plan panel" aria-label="Your plan">
        {!s.me ? (
          <><h2>Sign in to see your plan</h2><p className="muted">Premium content is free for everyone signed in while SkillDeck is in beta.</p><a className="btn primary" href="#login">Sign in</a></>
        ) : !plan ? (
          <p className="muted">Loading your plan…</p>
        ) : plan.active && plan.plan ? (
          <>
            <span className="pm-badge">{PLAN_NAME[plan.plan]} member</span>
            <h2>You have {PLAN_NAME[plan.plan]}</h2>
            <p className="muted">Since {fmt(plan.starts_at)}{plan.ends_at ? `, until ${fmt(plan.ends_at)}` : ', with no end date'}. {plan.source === 'manual' ? 'Given by the SkillDeck team during the beta.' : ''}</p>
          </>
        ) : (
          <>
            <span className="pm-badge free">Free</span>
            <h2>{plan.plan && plan.status ? `Your ${PLAN_NAME[plan.plan]} plan has ended` : 'You are on Free'}</h2>
            <p className="muted">{access.locked
              ? 'Skill Quests and Industry Projects now need a plan. Payments are not open yet: ask the team, or tell us which plan you would use.'
              : 'All premium content below is open to you while SkillDeck is in beta. Nothing is on sale yet.'}</p>
            <a className="btn" href="#plans">See the plans</a>
          </>
        )}
        {MODE === 'demo' && <p className="small muted">Demo mode: sign in as the owner to give plans from the dashboard's Subscribers tab.</p>}
      </section>

      <Shelf title="Skill Quests" href="#quests" blurb="Learn a topic, live it in a story, then beat the Arena game and a boss lab.">
        {quests.map(({ q, xp, beaten }) => (
          <a key={q.id} className="pm-card" href={`#quest-${q.id}`}>
            <b>{q.title}</b><span className="muted small">{q.tagline}</span>
            <span className="small">{beaten ? 'Boss beaten' : xp ? `${xp} XP so far` : `About ${q.minutes} min`}</span>
          </a>
        ))}
        {QUESTS_SOON.map((q) => <div key={q.title} className="pm-card soon"><b>{q.title}</b><span className="muted small">{q.game.genre}: coming soon</span></div>)}
      </Shelf>

      <Shelf title="Industry Projects" href="#projects" blurb={`${CATALOG.length} security jobs worked like a real shift, in a company terminal.${started.length ? ` You have started ${started.length}.` : ''}`}>
        {(started.length ? started : projects.slice(0, 6)).map(({ p, n, done }) => (
          <a key={p.id} className="pm-card" href={`#project-${p.id}`}>
            <b>{p.title}</b><span className="muted small">{p.role} · {p.company}</span>
            <span className="small">{done ? 'Report ready' : n ? `${n} of ${p.tickets} tickets` : `${p.tickets} tickets · ${p.minutes} min`}</span>
          </a>
        ))}
      </Shelf>

      <Shelf title="Coming to Premium" blurb="Planned next. Your interest votes on the Plans page decide the order.">
        {['Team Up: build projects with other members', 'Timed mock rounds in the style of online assessments', 'Real container labs and a server-side judge', 'Quests and projects for Data & ML and DSA'].map((t) => (
          <div key={t} className="pm-card soon"><b>{t}</b></div>
        ))}
      </Shelf>
      <p className="small muted">Progress in quests and projects is saved to your account when you are signed in, so it follows you between devices. No certificates or marks: SkillDeck is a practice community.</p>
    </div>
  )
}

function Shelf({ title, href, blurb, children }: { title: string; href?: string; blurb: string; children: ReactNode }) {
  return (
    <section className="pm-shelf">
      <div className="pm-shelf-h"><h2>{title}</h2>{href && <a className="btn small" href={href}>Open all</a>}</div>
      <p className="muted">{blurb}</p>
      <div className="pm-grid">{children}</div>
    </section>
  )
}

/** Wrap a premium page: when the owner switches the premium gate on, members without a plan see this instead. */
export function PremiumGate({ children }: { children: ReactNode }) {
  const access = usePremiumAccess()
  if (access.loading) return <div className="wrap page-h"><p className="muted">Checking your plan…</p></div>
  if (!access.locked) return <>{children}</>
  return (
    <div className="wrap">
      <div className="gate">
        <h2>This is Premium content</h2>
        <p className="muted">Skill Quests and Industry Projects are part of the Pro and Campus plans. Payments are not open yet; the SkillDeck team can give you a plan during the beta.</p>
        <a className="btn primary" href="#premium">Open the Premium console</a>
      </div>
    </div>
  )
}
