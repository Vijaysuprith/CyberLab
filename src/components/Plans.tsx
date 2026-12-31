// Plans (pricing) and the policy pages a payment gateway and the Play Store ask for.
import { useState } from 'react'
import { api, MODE, RANK, useSession } from '../lib/backend'
import { ErrorLine, useAction, useRpc } from './community/shared'
import { usePlan, quote, rupees, discountFor } from '../lib/premium'
import { payForFields } from '../lib/payments'
import { DOMAINS, type Domain } from '../content/challenges'
import { JOB_ROLES, type RoleId } from '../content/roles'
import { domainOf } from '../content/challenges'

const PLANS = [
  {
    id: 'free', name: 'Free', price: '₹0', per: 'forever', cta: '',
    blurb: 'Every challenge in every field, at every level.',
    items: ['All challenges in Security, Data & ML, DSA and Cloud, with lessons, hints and editorials', 'Algorithm Lab, topic guides, glossary, careers and interview practice', 'Challenge discussions and study rooms (up to 20 messages a day)', 'Ideas board, reviews, shared solutions, leaderboards, streaks and achievement cards'],
  },
  {
    id: 'pro', name: 'Field passes', price: '₹49', per: 'per field, for 30 days', cta: 'I would buy field passes',
    blurb: 'Pick the fields you are studying. 5% off for two, 10% off for three or all four.',
    items: ['The ordered course for each field you pick: modules in the order they build on each other, with progress', 'Security pass: Skill Quests and Industry Projects', 'Your field\'s subscriber lounge, direct messages and unlimited chat', 'Everything new we add to that field'],
  },
  {
    id: 'campus', name: 'Campus', price: 'Custom', per: 'per college, club or batch', cta: 'My college would want this',
    blurb: 'For faculty, placement cells and student clubs.',
    items: ['Passes for every student in the group', 'Private contests and leaderboards for your batch', 'Cohort dashboard: who is stuck where, by topic', 'Your own study rooms and announcements'],
  },
] as const

export function PlansPage() {
  const s = useSession()
  const plan = usePlan()
  const payOn = useRpc<{ payments_enabled?: boolean }>('get_settings', {}, [], true).data?.payments_enabled === true
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <h1>Plans</h1>
        <p>Every challenge stays free. Field passes add a guided course, Skill Quests and Industry Projects, and subscriber chat for the fields you choose. Online payment is being set up: tell us which passes you would buy and it helps decide what gets built first.</p>
      </div>
      <div className="plans">
        {PLANS.map((p) => (
          <div key={p.id} className={`plan ${p.id === 'pro' ? 'hot' : ''}`}>
            {p.id === 'pro' && <span className="plan-flag">{payOn ? 'Available now' : 'Coming soon'}</span>}
            <h2>{p.name}</h2>
            <p className="price"><b>{p.price}</b> <span className="muted small">{p.per}</span></p>
            <p className="muted">{p.blurb}</p>
            <ul>{p.items.map((x) => <li key={x}>{x}</li>)}</ul>
            {p.id === 'pro' && <PassPicker />}
            {p.id === 'free'
              ? (s.me ? <span className="muted small">{plan?.active ? <>You have {plan.fields.length} field {plan.fields.length === 1 ? 'pass' : 'passes'}: open the <a href="#premium">Premium console</a>.</> : 'You are on Free.'}</span> : <a className="btn" href="#login">Create a free account</a>)
              : <Interest plan={p.id} label={p.cta} />}
          </div>
        ))}
      </div>
      <ComingNext />
      <div className="panel" style={{ marginTop: 22 }}>
        <h3>Our promises</h3>
        <ul>
          <li>Every challenge stays free, in every field and at every level.</li>
          <li>No certificates, marks or job guarantees: SkillDeck is a practice community, not an exam.</li>
          <li>Prices are in Indian rupees. A pass is a one-time payment for 30 days with no automatic renewal. See the <a href="#refunds">refund policy</a>.</li>
        </ul>
      </div>
      {s.me && RANK[s.me.role] >= RANK.super_admin && <InterestSummary />}
    </div>
  )
}

function Interest({ plan, label }: { plan: 'pro' | 'campus'; label: string }) {
  const s = useSession()
  const { data, reload } = useRpc<{ plan: string }[] | null>('my_plan_interest', {}, [s.me?.id])
  const [note, setNote] = useState('')
  const [open, setOpen] = useState(false)
  const a = useAction()
  if (!s.me) return <a className="btn" href="#login">Sign in to vote for {plan === 'pro' ? 'field passes' : 'Campus'}</a>
  const mine = data?.[0]?.plan
  if (mine === plan) return <p className="ok-line">Thanks, you said you would use this. <button className="link-btn" onClick={() => a.run(async () => (await api()).remove('plan_interest', { user_id: s.me!.id }), reload)}>Undo</button></p>
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>{label}</button>
  return (
    <form className="interest" onSubmit={(e) => { e.preventDefault(); a.run(async () => {
      const b = await api()
      if (mine) await b.update('plan_interest', { user_id: s.me!.id }, { plan, note: note.trim() })
      else await b.insert('plan_interest', { plan, note: note.trim() })
    }, reload) }}>
      <label htmlFor={`n-${plan}`}>What would make it worth paying for? <span className="muted small">optional</span></label>
      <textarea id={`n-${plan}`} rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="btn primary small" disabled={a.busy}>Count me in</button>
      <ErrorLine msg={a.error} />
    </form>
  )
}

// ---------------------------------------------------------------- planned: Industry Projects and Team Up
function ComingNext() {
  const [role, setRole] = useState<RoleId>('backend-developer')
  const r = JOB_ROLES.find((x) => x.id === role)!
  return (
    <section className="next-plans" aria-labelledby="next-h">
      <h2 id="next-h">Coming next</h2>
      <p className="muted">Knowing an algorithm is not the same as using it in a product. These two plans are about building real things, alone or with a team. Tell us which you want and we will build it first.</p>
      <div className="feature-cards">
        <div className="plan hot">
          <span className="plan-flag">Premium, planned</span>
          <h2>Industry Projects</h2>
          <p className="muted">Pick the job you want. Work through a real-world project the way a team in that job would: a product brief, tickets with hidden tests, code review notes, and a write-up you can show in interviews.</p>
          <ul>
            <li>Every project shows <b>where the algorithm runs</b> in the product, and links to the challenge that teaches it</li>
            <li>Developer roles build features; data roles answer business questions; security roles work sandboxed case files and practice apps</li>
            <li>Runs in your browser like the challenges, with harder multi-file projects once the server judge launches</li>
          </ul>
          <div className="role-pick" role="group" aria-label="Pick a job role">
            {JOB_ROLES.map((x) => <button key={x.id} aria-pressed={x.id === role} onClick={() => setRole(x.id)}>{x.name}</button>)}
          </div>
          <div className="role-detail">
            <p><b>{r.name}</b> <span className="muted small">{domainOf(r.domain).name}{r.domain === 'cloud' ? ' (field coming soon)' : ''}</span><br /><span className="muted">{r.blurb}</span></p>
            {r.projects.map((p) => (
              <div key={p.title} className="proj">
                <b>{p.title}</b>
                <p className="small">{p.brief}</p>
                <div className="tags">{p.uses.map((u) => <span key={u} className="tag">{u}</span>)}</div>
              </div>
            ))}
          </div>
          <FeatureInterest feature="industry_projects" role={role} label={`I want ${r.name} projects`} />
        </div>
        <div className="plan">
          <span className="plan-flag soft">Free, with premium extras</span>
          <h2>Team Up</h2>
          <p className="muted">Find people anywhere in the world who like what you like, form a small team and build a real application together.</p>
          <ul>
            <li>Post a project idea and the skills you need, or browse teams looking for someone like you</li>
            <li>Matching by interests, field, role and time zone</li>
            <li>A team room with chat, a task board and milestones; start from an Industry Project brief if you want</li>
            <li>Safe by default: no phone numbers or emails needed, report and block in every room, moderators watching</li>
          </ul>
          <p className="small"><b>Free:</b> browse, join up to 2 teams, start 1. <b>Premium extras:</b> more teams, private team workspaces, mentor matching.</p>
          <FeatureInterest feature="team_up" label="I would join a team" />
        </div>
      </div>
    </section>
  )
}

function FeatureInterest({ feature, role, label }: { feature: 'industry_projects' | 'team_up'; role?: RoleId; label: string }) {
  const s = useSession()
  const { data, reload } = useRpc<{ feature: string; role_pick: string | null }[] | null>('my_feature_interest', {}, [s.me?.id])
  const [note, setNote] = useState('')
  const [open, setOpen] = useState(false)
  const a = useAction()
  if (!s.me) return <a className="btn" href="#login">Sign in to vote for this</a>
  const mine = data?.find((x) => x.feature === feature)
  const name = JOB_ROLES.find((x) => x.id === mine?.role_pick)?.name
  if (mine && (!role || mine.role_pick === role)) return (
    <p className="ok-line">Thanks, counted{name ? ` for ${name}` : ''}. <button className="link-btn" onClick={() => a.run(async () => (await api()).remove('feature_interest', { user_id: s.me!.id, feature }), reload)}>Undo</button></p>
  )
  if (mine && role) return (
    <p className="small">You voted for {name ?? 'this plan'}. <button className="link-btn" disabled={a.busy} onClick={() => a.run(async () => (await api()).update('feature_interest', { user_id: s.me!.id, feature }, { role_pick: role }), reload)}>Switch my vote to {JOB_ROLES.find((x) => x.id === role)!.name}</button></p>
  )
  if (!open) return <button className="btn primary" onClick={() => setOpen(true)}>{label}</button>
  return (
    <form className="interest" onSubmit={(e) => { e.preventDefault(); a.run(async () => (await api()).insert('feature_interest', role ? { feature, role_pick: role, note: note.trim() } : { feature, note: note.trim() }), reload) }}>
      <label htmlFor={`f-${feature}`}>{feature === 'team_up' ? 'What would you like to build with a team?' : 'What would you most want to build?'} <span className="muted small">optional</span></label>
      <textarea id={`f-${feature}`} rows={2} maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
      <button className="btn primary small" disabled={a.busy}>Count me in</button>
      <ErrorLine msg={a.error} />
    </form>
  )
}

function InterestSummary() {
  const { data, error } = useRpc<{ pro: number; campus: number; notes: { plan: string; note: string; name: string; college: string | null }[] }>('plan_interest_summary')
  return (
    <div className="panel" style={{ marginTop: 16 }}>
      <h3>Interest so far (only super admins and the owner see this)</h3>
      <ErrorLine msg={error} />
      {data && <p>Pro: <b>{data.pro}</b>, Campus: <b>{data.campus}</b></p>}
      {data?.notes.slice(0, 20).map((n, i) => <p key={i} className="small"><b>{n.name}</b> ({n.plan}{n.college ? `, ${n.college}` : ''}): {n.note}</p>)}
    </div>
  )
}

// ---------------------------------------------------------------- policy pages
const REPO = 'https://github.com/Vijaysuprith/CyberLab'
const UPDATED = '6 December 2026'

export function LegalPage({ kind }: { kind: 'about' | 'privacy' | 'terms' | 'refunds' | 'contact' }) {
  return (
    <div className="wrap legal">
      <div className="page-h">
        <h1>{{ about: 'About SkillDeck', privacy: 'Privacy policy', terms: 'Terms of use', refunds: 'Cancellation and refund policy', contact: 'Contact us' }[kind]}</h1>
        {kind !== 'about' && kind !== 'contact' && <p>Last updated {UPDATED}. Written in plain English. This is a draft for a student project and will be reviewed before any payment is taken.</p>}
      </div>
      <div className="prose" style={{ paddingBottom: 48 }}>
        {kind === 'about' && <>
          <p>SkillDeck is a free practice platform for computer science students, started by Vijay Suprith, an M.Tech student in Bengaluru. Like LeetCode, every challenge is judged by hidden tests; unlike most practice sites, it covers several fields in one place: cybersecurity, data science and machine learning, data structures and algorithms, and soon cloud computing.</p>
          <p>Each challenge teaches the idea first, shows what happens under the hood, then asks you to write code. The Algorithm Lab animates algorithms step by step, the glossary explains the words, and the careers section shows what employers expect.</p>
          <p>Attack practice happens only in sandboxed labs inside the page. SkillDeck is a friendly practice community: it does not issue certificates or marks.</p>
          <p>The code is open source on <a href={REPO} target="_blank" rel="noreferrer">GitHub</a>.</p>
        </>}
        {kind === 'contact' && <>
          <p>The quickest way to reach the team is the <a href="#chat">chat</a> (signed-in members) or the <a href="#ideas">ideas board</a> for new challenge ideas.</p>
          <p>For bugs, security reports or anything else, open an issue on <a href={`${REPO}/issues`} target="_blank" rel="noreferrer">GitHub</a>. Please report security problems privately, as described in <a href={`${REPO}/blob/main/SECURITY.md`} target="_blank" rel="noreferrer">SECURITY.md</a>.</p>
          <p>Based in Bengaluru, Karnataka, India.</p>
        </>}
        {kind === 'privacy' && <>
          <h2>What we collect</h2>
          <ul>
            <li><b>Without an account:</b> nothing is sent to us. Your progress, saved code and chosen field stay in your browser's local storage.</li>
            <li><b>With an account:</b> your email address and sign-in method (email, Google, GitHub or LinkedIn), the display name, photo, tagline, about text, interests, college and links you choose to add, the challenges you attempt and solve with test results, and what you post: chat messages, ideas, comments, reviews and shared solutions.</li>
            <li><b>Google, GitHub or LinkedIn sign-in:</b> we receive your name, email and profile picture from that service. We never see your password there.</li>
            <li><b>Payments:</b> if you buy a field pass, you pay in Razorpay's own window. Razorpay handles your card, UPI or bank details under its own privacy policy; we receive only the payment id, the amount, the fields and whether it succeeded, which we keep to give your passes and handle refunds.</li>
          </ul>
          <h2>Who can see it</h2>
          <p>Signed-in members can see your public profile (name, photo, tagline, about, interests, college, links, solved challenges and badges), the leaderboard and what you post in shared spaces. Direct messages are visible only to the two people in them; admins can see content that is reported to them. Your email address is never shown to other members.</p>
          <h2>Where it is stored</h2>
          <p>Accounts and posts are stored with Supabase, our database provider. Code you run is executed in your own browser. We do not sell your data, show ads or use advertising trackers.</p>
          <h2>Your choices</h2>
          <ul>
            <li>Edit or remove your photo and profile details at any time from your profile (Edit profile).</li>
            <li>Delete shared solutions and posts you wrote.</li>
            <li>Ask for your account and data to be deleted through the <a href="#contact">contact page</a>; we will do it within 30 days.</li>
          </ul>
          <h2>Children</h2>
          <p>SkillDeck is meant for college students and adults. If you are under 18, use it with a parent's or guardian's permission.</p>
          <h2>Changes</h2>
          <p>If this policy changes in a way that matters, we will say so in the site announcement banner before it takes effect.</p>
        </>}
        {kind === 'terms' && <>
          <h2>Using SkillDeck</h2>
          <ul>
            <li>Be kind. No harassment, hate, spam or sharing other people's personal information. Admins can hide posts and mute accounts that break this.</li>
            <li>Practise attacks only in SkillDeck's labs and on systems you own or have written permission to test. Using what you learn against anyone else's systems is illegal in India and most countries, and you are responsible for what you do.</li>
            <li>Do not try to break, overload or get around the security of SkillDeck itself. If you find a problem, report it as described in SECURITY.md.</li>
            <li>Points, ranks and badges are for fun. They are not certificates, marks or proof of skill.</li>
          </ul>
          <h2>Your content</h2>
          <p>You keep ownership of the code and text you post. By sharing it on SkillDeck you let other members read it and learn from it on the site.</p>
          <h2>Paid plans</h2>
          <p>Every challenge is free. Optional field passes are paid once through Razorpay and last 30 days; the price is shown before you pay and the <a href="#refunds">refund policy</a> applies. Payment details go to Razorpay, never to SkillDeck.</p>
          <h2>No warranty</h2>
          <p>SkillDeck is provided as is by a student team. We try hard to keep it accurate and available, but we cannot promise it will always be either.</p>
        </>}
        {kind === 'refunds' && <>
          <p>Every challenge on SkillDeck is free. Field passes (Rs 49 per field for 30 days, 5% off for two fields, 10% off for three or four) are paid once through Razorpay. This policy applies to them.</p>
          <ul>
            <li><b>No automatic renewal.</b> A pass lasts 30 days from payment and then simply ends. Nothing is charged again unless you choose to renew; renewing early adds 30 days to your current end date.</li>
            <li><b>7-day refund:</b> if a new pass is not for you, ask within 7 days of paying for a full refund.</li>
            <li><b>Charged but no pass:</b> passes are added automatically once Razorpay confirms the payment. If yours has not appeared within an hour, contact us and we will add it or refund you in full.</li>
            <li><b>Charged by mistake</b> (for example a double payment): full refund.</li>
            <li>Refunds go back to the original payment method through Razorpay; your bank may take a few working days after we approve them.</li>
            <li>Ask for a refund through the <a href="#contact">contact page</a>, with the payment id shown in your Premium console.</li>
          </ul>
        </>}
      </div>
    </div>
  )
}

export function LegalLinks() {
  return (
    <span className="legal-links">
      <a href="#about">About</a> <a href="#plans">Plans</a> <a href="#privacy">Privacy</a> <a href="#terms">Terms</a> <a href="#refunds">Refunds</a> <a href="#contact">Contact</a>
      {MODE === 'demo' && <span className="muted"> (demo mode)</span>}
    </span>
  )
}

/** choose fields, see the monthly price with the multi-field discount */
function PassPicker() {
  const [pick, setPick] = useState<Domain[]>(['dsa'])
  const live = DOMAINS.filter((d) => d.live)
  const n = pick.length
  const full = n * 49
  return (
    <div>
      <div className="pp-fields" role="group" aria-label="Fields to include">
        {live.map((d) => {
          const on = pick.includes(d.id)
          return (
            <label key={d.id} className={on ? 'on' : ''}>
              <input type="checkbox" checked={on} onChange={() => setPick(on ? pick.filter((x) => x !== d.id) : [...pick, d.id])} /> {d.short}
            </label>
          )
        })}
      </div>
      <p style={{ margin: 0 }}><span className="pp-total">{rupees(quote(n))}</span> <span className="muted small">a month for {n} {n === 1 ? 'field' : 'fields'}</span></p>
      {discountFor(n) > 0 && <p className="small muted" style={{ margin: '4px 0 10px' }}><s>{rupees(full)}</s> · {Math.round(discountFor(n) * 100)}% off for {n} fields</p>}
      <PayButton fields={pick} />
    </div>
  )
}

/** shown only when the owner has switched online payments on */
function PayButton({ fields }: { fields: Domain[] }) {
  const s = useSession()
  const { data: settings } = useRpc<{ payments_enabled?: boolean }>('get_settings', {}, [], true)
  const [state, setState] = useState<{ busy: boolean; msg?: string; ok?: boolean }>({ busy: false })
  if (settings?.payments_enabled !== true) return null
  if (!s.me) return <a className="btn primary" href="#login" style={{ margin: '6px 0 10px' }}>Sign in to buy</a>
  const pay = async () => {
    setState({ busy: true })
    const r = await payForFields(fields)
    if (r.ok) setState({ busy: false, ok: true, msg: `Paid. Your ${r.fields.length === 1 ? 'pass is' : 'passes are'} active for 30 days. Reloading…` })
    else setState({ busy: false, msg: r.cancelled ? undefined : r.error })
    if (r.ok) setTimeout(() => location.reload(), 1800)
  }
  return (
    <div style={{ margin: '6px 0 10px' }}>
      <button className="btn primary" disabled={state.busy || fields.length === 0} onClick={pay}>{state.busy ? 'Opening Razorpay…' : `Pay ${rupees(quote(fields.length))} with Razorpay`}</button>
      <p className="small muted" style={{ margin: '6px 0 0' }}>30 days of access, renew any time; renewing early adds 30 days to the current end date. UPI, cards and netbanking through Razorpay; SkillDeck never sees your payment details.</p>
      {state.msg && <p className={`small ${state.ok ? '' : 'form-err'}`} role="status">{state.msg}</p>}
    </div>
  )
}
