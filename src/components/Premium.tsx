// Premium console (#premium): one home for premium content and for the member's own plan.
// Plans are granted by the owner or a super admin until payments exist (migration 0013).
import type { ReactNode } from 'react'
import { useSession, MODE } from '../lib/backend'
import { fieldStore } from '../lib/field'
import { useRpc } from './community/shared'
import { usePlan, useAccess, quote, rupees } from '../lib/premium'
import { DOMAINS, type Domain } from '../content/challenges'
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
const setField = (d: Domain) => fieldStore.set(d)
const fmt = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')

export function PremiumConsole() {
  const s = useSession()
  const plan = usePlan()
  const access = useAccess('cyber')
  const quests = QUESTS.map((q) => ({ q, ...questXp(q.id) }))
  const projects = CATALOG.map((p) => ({ p, ...projectDone(p.id, p.tickets) }))
  const started = projects.filter((x) => x.n > 0)
  return (
    <div className="wrap pm" style={{ paddingBottom: 56 }}>
      <div className="page-h">
        <h1>Premium console</h1>
        <p>Your field passes and everything they include, in one place: the ordered course for each field, Skill Quests, Industry Projects and what comes next, with your progress.</p>
      </div>

      <section className="pm-plan panel" aria-label="Your field passes">
        {!s.me ? (
          <><h2>Sign in to see your passes</h2><p className="muted">Every challenge is free. Field passes add the ordered course, Skill Quests and Industry Projects, the subscriber lounge and unlimited chat.</p><a className="btn primary" href="#login">Sign in</a></>
        ) : !plan ? (
          <p className="muted">Loading your passes…</p>
        ) : (
          <>
            <h2>{plan.active ? `You have ${plan.fields.length} field ${plan.fields.length === 1 ? 'pass' : 'passes'}` : 'You are on Free'}</h2>
            <div className="pm-passes">
              {DOMAINS.filter((d) => d.live).map((d) => {
                const f = plan.fields.find((x) => x.domain === d.id)
                return (
                  <div key={d.id} className={`pm-pass${f ? ' on' : ''}`}>
                    <b>{d.short}</b>
                    <span className="small muted">{f ? (f.ends_at ? `until ${fmt(f.ends_at)}` : 'active') : 'no pass'}</span>
                    <a className="small" href="#course" onClick={() => setField(d.id)}>Open the course</a>
                  </div>
                )
              })}
            </div>
            <p className="muted small">{plan.paid_on
              ? (plan.active ? 'Passes are given by the SkillDeck team while online payments are being set up.' : `Field passes: ${rupees(quote(1))} a month each, ${rupees(quote(2))} for two (5% off), ${rupees(quote(3))} for three and ${rupees(quote(4))} for all four (10% off). Online payment is coming; ask the team meanwhile.`)
              : 'SkillDeck is in beta: everything below is open to you for now. Nothing is on sale yet.'}</p>
            <a className="btn" href="#plans">See field passes</a>
          </>
        )}
        {MODE === 'demo' && <p className="small muted">Demo mode: sign in as the owner to give passes from the dashboard's Subscribers tab.</p>}
        {s.me && <MyPayments />}
      </section>

      <Shelf title="Skill Quests" href="#quests" blurb={`Learn a topic, live it in a story, then beat the Arena game and a boss lab. Part of the Security pass${access.locked ? ': get it to play' : ''}.`}>
        {quests.map(({ q, xp, beaten }) => (
          <a key={q.id} className="pm-card" href={`#quest-${q.id}`}>
            <b>{q.title}</b><span className="muted small">{q.tagline}</span>
            <span className="small">{beaten ? 'Boss beaten' : xp ? `${xp} XP so far` : `About ${q.minutes} min`}</span>
          </a>
        ))}
        {QUESTS_SOON.map((q) => <div key={q.title} className="pm-card soon"><b>{q.title}</b><span className="muted small">{q.game.genre}: coming soon</span></div>)}
      </Shelf>

      <Shelf title="Industry Projects" href="#projects" blurb={`${CATALOG.length} security jobs worked like a real shift, in a company terminal. Part of the Security pass.${started.length ? ` You have started ${started.length}.` : ''}`}>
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

/** Wrap a premium page (Skill Quests, Industry Projects): with paid features on, it needs the Security pass. */
export function PremiumGate({ children }: { children: ReactNode }) {
  const access = useAccess('cyber')
  if (access.loading) return <div className="wrap page-h"><p className="muted">Checking your pass…</p></div>
  if (!access.locked) return <>{children}</>
  return (
    <div className="wrap">
      <div className="gate">
        <h2>Part of the Security pass</h2>
        <p className="muted">Skill Quests and Industry Projects come with the Security field pass ({rupees(quote(1))} a month; 5% off for two fields, 10% off for three or four). Every challenge stays free from the problem list.</p>
        <a className="btn primary" href="#plans">See field passes</a>
      </div>
    </div>
  )
}

/** the member's own payments, with the payment id to quote for a refund */
function MyPayments() {
  const { data } = useRpc<{ fields: Domain[]; amount_paise: number; status: string; created_at: string; paid_at: string | null; payment_id: string | null }[]>('my_payments', {}, [])
  const paid = (data ?? []).filter((p) => p.status === 'paid')
  if (!paid.length) return null
  return (
    <details className="small" style={{ width: '100%' }}><summary>Your payments ({paid.length})</summary>
      <ul>{paid.map((p) => <li key={p.payment_id}>{fmt(p.paid_at)}: ₹{(p.amount_paise / 100).toFixed(2)} for {p.fields.map((f) => DOMAINS.find((d) => d.id === f)?.short).join(', ')} <span className="muted">({p.payment_id})</span></li>)}</ul>
    </details>
  )
}
