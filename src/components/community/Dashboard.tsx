import { useEffect, useState } from 'react'
import { go } from '../../lib/route'
import { CHALLENGES, DOMAINS, KINDS, SIDES, bySlug, domainOf, type Domain } from '../../content/challenges'
import { loadCommunity } from '../../lib/community'
import { PLAN } from '../../content/plan'
const PLANNED = new Set(PLAN.map((r) => r[0]))
import { ChallengeEditor, newDraftContent, type Draft } from './ChallengeEditor'
import { JOB_ROLES } from '../../content/roles'
import { useField } from '../../lib/field'
import { api, atLeast, MODE, RANK, refreshMe, ROLE_LABEL, useSession, type Me, type Role } from '../../lib/backend'
import { earned, streak, useProgress } from '../../lib/store'
import { Heatmap } from '../Home'
import { ago, Avatar, ErrorLine, MembersOnly, RoleBadge, shrinkImage, useAction, useRpc } from './shared'
import { StatusPill, VoteButton, type IdeaRow } from './Ideas'
import '../premium.css'

type Tab = 'business' | 'ops' | 'ideas' | 'drafts' | 'stats' | 'moderation' | 'people' | 'subscribers' | 'audit' | 'settings'
const TABS: [Tab, string, Role][] = [
  ['business', 'Business', 'owner'],
  ['ops', 'Operations', 'admin'],
  ['ideas', 'Idea queue', 'developer'],
  ['drafts', 'Drafts', 'developer'],
  ['stats', 'Challenge stats', 'developer'],
  ['moderation', 'Moderation', 'admin'],
  ['people', 'People', 'admin'],
  ['subscribers', 'Subscribers', 'super_admin'],
  ['audit', 'Audit log', 'admin'],
  ['settings', 'Settings', 'super_admin'],
]

export function DashboardPage() {
  return <MembersOnly what="see your dashboard"><Dashboard /></MembersOnly>
}

// The dashboard holds team tools only. Everyone's own progress, rewards and settings live on their profile (#me).
function Dashboard() {
  const me = useSession().me!
  const staff = RANK[me.role] >= RANK.admin
  const tabs = TABS.filter(([, , r]) => RANK[me.role] >= RANK[r])
  const [tab, setTab] = useState<Tab>(me.role === 'owner' ? 'business' : staff ? 'ops' : 'ideas')
  useEffect(() => { if (me.role === 'student') go('me') }, [me.role])
  if (me.role === 'student') return null
  const title: Record<Role, string> = { student: 'Your dashboard', developer: 'Developer dashboard', admin: 'Admin dashboard', super_admin: 'Super admin dashboard', owner: 'Owner dashboard' }
  return (
    <div className="wrap dash">
      <div className="page-h row-h">
        <div>
          <h1>{title[me.role]}</h1>
          <p>Signed in as <b>{me.display_name}</b> <RoleBadge role={me.role} />{me.college && <span className="muted"> {me.college}</span>}. Your own progress, rewards and profile settings are on <a href="#me">your profile</a>.</p>
        </div>
      </div>
      {tabs.length > 1 && (
        <div className="dtabs" role="tablist">
          {tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
        </div>
      )}
      <div className="dbody">
        {tab === 'business' && <OwnerHome go={setTab} />}
        {tab === 'ops' && <OpsHome me={me} go={setTab} />}
        {tab === 'ideas' && <IdeaQueue />}
        {tab === 'drafts' && <Drafts me={me} />}
        {tab === 'stats' && <Stats me={me} />}
        {tab === 'moderation' && <Moderation />}
        {tab === 'people' && <People me={me} />}
        {tab === 'subscribers' && <Subscribers />}
        {tab === 'audit' && <Audit me={me} />}
        {tab === 'settings' && <Settings />}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- progress (shown on your own profile)
export function MyProgress({ me }: { me: Me }) {
  const p = useProgress()
  const pts = Object.entries(p.solved).reduce((s, [slug, v]) => s + earned(bySlug(slug)?.points || 0, v.hints), 0)
  const f = useField()
  const next = CHALLENGES.find((c) => c.live && c.domain === f && !p.solved[c.slug])
  const daily = bySlug(domainOf(f).daily)!
  const { data: ideas, reload } = useRpc<IdeaRow[]>('list_proposals')
  const mine = ideas?.filter((i) => i.author_id === me.id) ?? []
  const { data: chans } = useRpc<{ id: number; kind: string; title: string }[]>('list_channels')
  const dms = chans?.filter((c) => c.kind === 'dm') ?? []
  return (
    <div className="cols">
      <div>
        <div className="stats">
          <div className="stat"><b>{streak(p.days, p.shielded)}</b><span>day streak</span></div>
          <div className="stat"><b>{Object.keys(p.solved).length}</b><span>solved</span></div>
          <div className="stat"><b>{pts}</b><span>points</span></div>
        </div>
        <div className="next-up">
          <div><span className="muted small">Today's challenge</span><a className="t" href={`#c-${daily.slug}`}>{daily.title}</a></div>
          {p.solved[daily.slug] ? <span className="status st-adopted">Solved</span> : <a className="btn small primary" href={`#c-${daily.slug}`}>Start</a>}
        </div>
        {next && next.slug !== daily.slug && (
          <div className="next-up"><div><span className="muted small">Next up for you</span><a className="t" href={`#c-${next.slug}`}>{next.title}</a></div><a className="btn small" href={`#c-${next.slug}`}>Open</a></div>
        )}
        <h3 className="sub">Activity, last 16 weeks</h3>
        <Heatmap days={p.days} />
        <h3 className="sub">Your fields</h3>
        <div className="bars field-prog">
          {DOMAINS.filter((d) => d.live).map((d) => {
            const all = CHALLENGES.filter((c) => c.live && c.domain === d.id)
            const done = all.filter((c) => p.solved[c.slug]).length
            return (
              <div className="b" key={d.id}>
                <span>{d.short}</span>
                <div className="meter"><span className={d.id} style={{ width: `${all.length ? (done / all.length) * 100 : 0}%` }} /></div>
                <span className="muted" style={{ textAlign: 'right' }}>{done}/{all.length}</span>
              </div>
            )
          })}
        </div>
        <Suggestions solved={p.solved} field={f} />
        <h3 className="sub">Your ideas</h3>
        {mine.length === 0 ? <div className="empty">You have not shared an idea yet. <a href="#new-idea">Suggest a challenge</a>; if a developer adopts it, you get credited.</div> : (
          <div className="ideas compact">
            {mine.map((i) => (
              <a key={i.id} href={`#idea-${i.id}`} className="idea">
                <VoteButton id={i.id} votes={i.votes} voted={i.voted} onDone={reload} />
                <div className="idea-main"><span className="t">{i.title}</span><div className="meta"><span>{i.comments} comments</span><span>{ago(i.created_at)}</span></div></div>
                <StatusPill s={i.status} />
              </a>
            ))}
          </div>
        )}
      </div>
      <div>
        <h3 className="sub" style={{ marginTop: 0 }}>Conversations</h3>
        {dms.length === 0 ? <p className="muted">No direct messages yet. Find classmates from the <a href="#chat">chat</a>.</p> : (
          <div className="linklist">{dms.map((d) => <a key={d.id} href={`#chat-${d.id}`}>@ {d.title}</a>)}</div>
        )}
        <NextPlans />
      </div>
    </div>
  )
}

/** Profile settings, the developer application and what your role can do (the Edit tab of your profile). */
export function EditProfile({ me }: { me: Me }) {
  return (
    <div className="cols">
      <div><Profile me={me} /></div>
      <div>
        {me.role === 'student' && <Apply me={me} />}
        {RANK[me.role] >= RANK.developer && <><RoleSummary role={me.role} /><p><a className="btn small" href="#dashboard">Open the team dashboard</a></p></>}
      </div>
    </div>
  )
}

function RoleSummary({ role }: { role: Role }) {
  const items: Record<Role, string[]> = {
    student: [],
    developer: ['Adopt ideas from the Idea queue', 'Write and submit drafts for review', 'Watch solve rates in Challenge stats'],
    admin: ['Everything a developer can do', 'Clear the Moderation queue', 'Publish drafts and approve developers', 'Change people between student and developer'],
    super_admin: ['Everything an admin can do', 'Create and remove admins', 'Read the full audit log', 'Change platform settings'],
    owner: ['Everything a super admin can do', 'Create and remove super admins', 'See growth, plan demand and the team on the Business tab'],
  }
  return <div className="panel"><h3>What you can do as {ROLE_LABEL[role].toLowerCase()}</h3><ul>{items[role].map((i) => <li key={i}>{i}</li>)}</ul></div>
}

const INTEREST_IDEAS = ['web security', 'digital forensics', 'soc', 'malware analysis', 'ctf', 'cloud security', 'python', 'pandas', 'machine learning', 'deep learning', 'statistics', 'dsa', 'competitive programming', 'system design', 'linux', 'networking']

function Profile({ me }: { me: Me }) {
  const [f, setF] = useState({
    name: me.display_name, college: me.college ?? '', dms: me.dms_open, avatar: me.avatar ?? null as string | null,
    tagline: me.tagline ?? '', bio: me.bio ?? '', interests: me.interests ?? [] as string[], github: me.github ?? '', linkedin: me.linkedin ?? '',
  })
  const [topic, setTopic] = useState('')
  const [ok, setOk] = useState(false)
  const a = useAction()
  const pic = useAction()
  const set = (patch: Partial<typeof f>) => { setF((x) => ({ ...x, ...patch })); setOk(false) }
  const addTopic = (t: string) => {
    const v = t.trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 30)
    if (v && !f.interests.includes(v) && f.interests.length < 8 && !/[<>]/.test(v)) set({ interests: [...f.interests, v] })
    setTopic('')
  }
  // accept a full profile URL or a bare handle
  const handle = (v: string, host: RegExp) => v.trim().replace(host, '').replace(/[/?#].*$/, '')
  const gh = handle(f.github, /^(https?:\/\/)?(www\.)?github\.com\//i)
  const li = handle(f.linkedin, /^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\//i)
  const ghBad = gh !== '' && !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(gh)
  const liBad = li !== '' && !/^[A-Za-z0-9-]{3,100}$/.test(li)
  const save = () => a.run(async () => (await api()).update('profiles', { id: me.id }, {
    display_name: f.name.trim(), college: f.college.trim() || null, dms_open: f.dms, avatar: f.avatar,
    tagline: f.tagline.trim() || null, bio: f.bio.trim() || null, interests: f.interests, github: gh || null, linkedin: li || null,
  }), async () => { setOk(true); await refreshMe() })
  return (
    <form className="panel prof-edit" onSubmit={(e) => { e.preventDefault(); save() }}>
      <h3>Your profile</h3>
      <div className="pic-row">
        <Avatar name={f.name || '?'} src={f.avatar} size="xl" />
        <div>
          <label className="btn small file-btn">Change photo
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="sr" onChange={(e) => {
              const file = e.target.files?.[0]; e.target.value = ''
              if (file) pic.run(async () => set({ avatar: await shrinkImage(file) }))
            }} />
          </label>
          {f.avatar && <button type="button" className="link-btn" onClick={() => set({ avatar: null })}>Remove photo</button>}
          <p className="muted small" style={{ margin: '6px 0 0' }}>Cropped to a square and shrunk in your browser before saving. Everyone signed in can see it.</p>
          <ErrorLine msg={pic.error} />
        </div>
      </div>
      <label htmlFor="pn">Display name</label><input id="pn" value={f.name} onChange={(e) => set({ name: e.target.value })} maxLength={40} />
      <label htmlFor="pt">Tagline <span className="muted small">a line that describes you, {80 - f.tagline.length} left</span></label>
      <input id="pt" value={f.tagline} onChange={(e) => set({ tagline: e.target.value })} maxLength={80} placeholder="Aspiring SOC analyst who loves a good log file" />
      <label htmlFor="pc">College or course</label><input id="pc" value={f.college} onChange={(e) => set({ college: e.target.value })} maxLength={80} />
      <label htmlFor="pb">About you <span className="muted small">{500 - f.bio.length} left</span></label>
      <textarea id="pb" rows={3} value={f.bio} onChange={(e) => set({ bio: e.target.value })} maxLength={500} placeholder="What you are learning, what you want to build, what you can help others with" />
      <label htmlFor="pi">Interests <span className="muted small">up to 8</span></label>
      <div className="chip-edit">
        {f.interests.map((t) => <span key={t} className="chip">{t}<button type="button" aria-label={`Remove ${t}`} onClick={() => set({ interests: f.interests.filter((x) => x !== t) })}>×</button></span>)}
        {f.interests.length < 8 && <input id="pi" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={30} placeholder="Type and press Enter"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTopic(topic) } }} onBlur={() => topic && addTopic(topic)} />}
      </div>
      {f.interests.length < 8 && <div className="chip-ideas">{INTEREST_IDEAS.filter((t) => !f.interests.includes(t)).slice(0, 10).map((t) => <button type="button" key={t} onClick={() => addTopic(t)}>+ {t}</button>)}</div>}
      <div className="two">
        <div><label htmlFor="pg">GitHub username</label><input id="pg" value={f.github} onChange={(e) => set({ github: e.target.value })} maxLength={120} placeholder="your-handle" />{ghBad && <span className="form-err small">Letters, numbers and dashes only</span>}</div>
        <div><label htmlFor="pl">LinkedIn profile</label><input id="pl" value={f.linkedin} onChange={(e) => set({ linkedin: e.target.value })} maxLength={140} placeholder="linkedin.com/in/your-name" />{liBad && <span className="form-err small">Paste your linkedin.com/in/ link</span>}</div>
      </div>
      <label className="check"><input type="checkbox" checked={f.dms} onChange={(e) => set({ dms: e.target.checked })} /> Allow direct messages</label>
      <div><button className="btn small primary" disabled={a.busy || pic.busy || f.name.trim().length < 2 || ghBad || liBad}>Save profile</button>{ok && <span className="ok-line"> Saved. <a href="#me">See your public profile</a></span>}</div>
      <ErrorLine msg={a.error} />
    </form>
  )
}

function Apply({ me }: { me: Me }) {
  const [note, setNote] = useState('')
  const a = useAction()
  const app = me.application
  return (
    <div className="panel">
      <h3>Become a developer</h3>
      {app?.status === 'pending' && <p>Your application is waiting for an admin. <span className="status st-under_review">Pending</span></p>}
      {app?.status === 'declined' && <p>Your last application was not approved. Keep solving and talk to the admins in chat.</p>}
      {!app && (
        <form onSubmit={(e) => { e.preventDefault(); a.run(async () => (await api()).insert('developer_applications', { note: note.trim() }), refreshMe) }}>
          <p className="muted small">Developers write challenges and adopt ideas from the community. Tell the admins what you would build.</p>
          <textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} aria-label="Why you want to be a developer" placeholder="What would you build, and what have you solved so far?" />
          <button className="btn small primary" disabled={a.busy || note.trim().length < 10}>Apply</button>
          <ErrorLine msg={a.error} />
        </form>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- developer
function IdeaQueue() {
  const { data, reload } = useRpc<IdeaRow[]>('list_proposals')
  const queue = data?.filter((i) => i.status === 'open' || i.status === 'under_review') ?? []
  return (
    <>
      <p className="muted">Open ideas, most upvoted first. Open one to mark it under review, adopt it into a draft, or decline it with a reason.</p>
      <div className="ideas">
        {queue.map((p) => (
          <a key={p.id} href={`#idea-${p.id}`} className="idea">
            <VoteButton id={p.id} votes={p.votes} voted={p.voted} onDone={reload} />
            <div className="idea-main"><span className="t">{p.title}</span>
              <div className="meta"><span className={`tag ${p.side}`}><i />{p.side}</span><span>{p.track}</span><span>by {p.author}</span><span>{p.comments} comments</span></div></div>
            <StatusPill s={p.status} />
          </a>
        ))}
        {data && queue.length === 0 && <div className="empty">The queue is empty.</div>}
      </div>
    </>
  )
}

function Drafts({ me }: { me: Me }) {
  const { data, error, reload } = useRpc<Draft[]>('my_drafts')
  const [open, setOpen] = useState<number | null>(null)
  const a = useAction()
  const admin = atLeast(me, 'admin')
  const mine = data?.filter((d) => d.author_id === me.id) ?? []
  const review = admin ? data?.filter((d) => d.status === 'in_review') ?? [] : []
  const published = admin ? data?.filter((d) => d.status === 'published') ?? [] : []
  const current = data?.find((d) => d.id === open)
  if (current) {
    const mode = admin && current.status === 'in_review' ? 'review' : current.author_id === me.id && (current.status === 'draft' || current.status === 'rejected') ? 'edit' : 'view'
    return <ChallengeEditor key={current.id} d={current} mode={mode} onClose={() => { setOpen(null); reload() }} onChanged={reload} />
  }
  return (
    <>
      <ErrorLine msg={error || a.error} />
      <p className="muted">Write a whole challenge here: a code, patch, lab or investigate challenge, with its lesson, task, hints, industry notes and editorial. Start from scratch, or build a planned one. "Run checks" runs it in your browser the same way the site's build does: the solution must pass every test and the starter must fail one. An admin runs the checks again and publishes it, and it goes live for everyone, no code push needed.</p>
      {admin && (
        <>
          <h3 className="sub" style={{ marginTop: 0 }}>Waiting for your approval</h3>
          {review.length === 0 ? <p className="muted">Nothing to review.</p> : review.map((d) => (
            <div key={d.id} className="row-card">
              <div><b>{d.title}</b> <code>{d.slug}</code><div className="muted small">by {d.author}, sent {ago(d.updated_at)}{d.credit ? `, idea by ${d.credit}` : ''}</div>{d.content.summary && <p className="small" style={{ margin: '4px 0 0' }}>{d.content.summary}</p>}</div>
              <button className="btn small primary" onClick={() => setOpen(d.id)}>Review</button>
            </div>
          ))}
        </>
      )}
      <h3 className="sub">Your drafts</h3>
      <NewDraft onDone={(id) => { reload(); setOpen(id) }} />
      {mine.length === 0 ? <div className="empty">No drafts yet. Start one above, or adopt an idea from the <b>Idea queue</b>.</div> : mine.map((d) => (
        <div key={d.id} className="row-card">
          <div>
            <div className="c-h"><b>{d.title}</b> <code>{d.slug}</code> <DraftStatus s={d.status} /></div>
            <div className="muted small">
              {d.problems.length ? `${d.problems.length} thing${d.problems.length === 1 ? '' : 's'} to finish` : 'Every section filled in'}
              {' · '}{d.check_current && d.checked?.ok ? 'checks passed' : 'checks not run for this code'}{' · '}saved {ago(d.updated_at)}
            </div>
            {d.review_note && <div className="note small"><b>Reviewer:</b> {d.review_note}</div>}
          </div>
          <button className="btn small" onClick={() => setOpen(d.id)}>{d.status === 'draft' || d.status === 'rejected' ? 'Open editor' : 'View'}</button>
        </div>
      ))}
      {admin && published.length > 0 && (
        <>
          <h3 className="sub">Published community challenges</h3>
          {published.map((d) => <Published key={d.id} d={d} onDone={reload} />)}
        </>
      )}
    </>
  )
}

const DraftStatus = ({ s }: { s: Draft['status'] }) => (
  <span className={`status st-${s === 'published' ? 'adopted' : s === 'rejected' ? 'declined' : s === 'in_review' ? 'under_review' : 'open'}`}>{s === 'rejected' ? 'sent back' : s.replace('_', ' ')}</span>
)

type PlanRow = (typeof PLAN)[number]

function NewDraft({ onDone }: { onDone: (id: number) => void }) {
  const [open, setOpen] = useState<false | 'new' | 'plan'>(false)
  const [title, setTitle] = useState('')
  const [slug, setSlug] = useState('')
  const [pick, setPick] = useState<PlanRow | null>(null)
  const [dom, setDom] = useState<Domain>('cyber')
  const [q, setQ] = useState('')
  const [claimed, setClaimed] = useState<string[] | null>(null)
  const f = useField()
  const a = useAction()
  const auto = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50)
  const s = slug || auto
  // built challenges and planned ones (already in the database catalog) keep their ids; planned ones are built from the plan list
  const taken = !!bySlug(s)?.live || PLANNED.has(s)
  const okSlug = /^[a-z0-9-]{3,60}$/.test(s) && !taken
  useEffect(() => {
    if (open !== 'plan' || claimed) return
    api().then((b) => b.rpc<string[]>('claimed_plan_slugs')).then((x) => setClaimed(x ?? []), () => setClaimed([]))
  }, [open, claimed])
  const domOf = (r: PlanRow): Domain => (r[0].startsWith('cyber-') ? 'cyber' : r[0].startsWith('dsa-') ? 'dsa' : 'data')
  const open_ = PLAN.filter((r) => !bySlug(r[0])?.live && !(claimed ?? []).includes(r[0]) && domOf(r) === dom
    && (!q.trim() || `${r[1]} ${r[4]}`.toLowerCase().includes(q.trim().toLowerCase())))
  const create = (sl: string, t: string, d: Domain, plan?: PlanRow) => a.run(async () => {
    const b = await api()
    await b.insert('drafts', { slug: sl, title: t, content: newDraftContent(d, t, plan && { side: plan[2], kind: plan[3], track: plan[4], level: plan[5] }) })
    const dr = (await b.rpc<Draft[]>('my_drafts')).find((x) => x.slug === sl)
    if (dr) onDone(dr.id)
  })
  if (!open) return (
    <p className="tags">
      <button className="btn small primary" onClick={() => setOpen('new')}>New challenge</button>
      <button className="btn small" onClick={() => { setOpen('plan'); setDom(f === 'cloud' ? 'cyber' : f) }}>Build one from the plan</button>
    </p>
  )
  if (open === 'plan') return (
    <form className="row-card col" onSubmit={(e) => { e.preventDefault(); if (pick) create(pick[0], pick[1], domOf(pick), pick) }}>
      <p className="muted small" style={{ margin: 0 }}>These challenges are planned for the 100-per-field path but nobody has built them yet. Pick one: its id, field, side, kind, track and level are set for you, and publishing it fills its "coming soon" slot.</p>
      <div className="tags">
        <select value={dom} onChange={(e) => { setDom(e.target.value as Domain); setPick(null) }} aria-label="Field">
          {DOMAINS.filter((x) => x.live).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
        </select>
        <input type="search" placeholder="Search titles and tracks" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search the plan" />
      </div>
      {claimed === null ? <p className="muted small">Loading the plan…</p> : open_.length === 0 ? <p className="muted small">Nothing left to build here{q ? ' that matches' : ''}.</p> : (
        <div className="plan-pick" role="listbox" aria-label="Planned challenges">
          {open_.map((r) => (
            <button type="button" key={r[0]} aria-pressed={pick?.[0] === r[0]} onClick={() => setPick(r)}>
              <b>{r[1]}</b><div className="muted small">{r[4]} · {SIDES[r[2]]} · {KINDS[r[3]]} · {r[5]} · <code>{r[0]}</code></div>
            </button>
          ))}
        </div>
      )}
      <div className="tags">
        <button className="btn small primary" disabled={a.busy || !pick}>Start this draft</button>
        <button type="button" className="btn small" onClick={() => { setOpen(false); setPick(null) }}>Cancel</button>
      </div>
      <ErrorLine msg={a.error && /duplicate|unique/i.test(a.error) ? 'Someone started a draft for this one a moment ago. Pick another.' : a.error} />
    </form>
  )
  return (
    <form className="row-card col" onSubmit={(e) => { e.preventDefault(); create(s, title.trim(), f === 'cloud' ? 'cyber' : f) }}>
      <label>Title<input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="Find the phishing email in an inbox export" /></label>
      <label>Short id for the address <span className="muted small">#c-{s || 'your-id'}; lowercase letters, digits and dashes</span>
        <input value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} maxLength={60} placeholder={auto || 'phishing-inbox'} /></label>
      {taken && <span className="form-err small">{PLANNED.has(s) && !bySlug(s)?.live ? 'That id is a planned challenge: use "Build one from the plan" to write it.' : 'That id is already used by another challenge.'}</span>}
      <div className="tags">
        <button className="btn small primary" disabled={a.busy || title.trim().length < 5 || !okSlug}>Create and open the editor</button>
        <button type="button" className="btn small" onClick={() => setOpen(false)}>Cancel</button>
      </div>
      <ErrorLine msg={a.error} />
    </form>
  )
}

function Published({ d, onDone }: { d: Draft; onDone: () => void }) {
  const [note, setNote] = useState('')
  const a = useAction()
  return (
    <div className="row-card">
      <div><a className="t" href={`#c-${d.slug}`}><b>{d.title}</b></a> <code>{d.slug}</code><div className="muted small">by {d.author}</div></div>
      <div className="pub">
        <input placeholder="Why take it down? (sent to the author)" value={note} onChange={(e) => setNote(e.target.value)} aria-label={`Reason to unpublish ${d.title}`} />
        <button className="btn small" disabled={a.busy || note.trim().length < 5} onClick={() => a.run(async () => { await (await api()).rpc('unpublish_draft', { p_id: d.id, p_note: note.trim() }); await loadCommunity() }, onDone)}>Unpublish</button>
      </div>
      <ErrorLine msg={a.error} />
    </div>
  )
}

type Stat = { attempts: number; people: number; solvers: number; solve_rate: number; most_failed: string | null; rating: number | null; reviews: number }
function Stats({ me }: { me: Me }) {
  const { data, error } = useRpc<Record<string, Stat>>('challenge_stats')
  // admins see every challenge; developers see only the challenges they published from the editor
  const all = atLeast(me, 'admin')
  const rows = all
    ? CHALLENGES.filter((c) => c.live).map((c) => ({ c: { slug: c.slug, title: c.title }, s: data?.[c.slug] }))
    : Object.entries(data ?? {}).map(([slug, s]) => ({ c: { slug, title: bySlug(slug)?.title ?? slug }, s }))
  return (
    <>
      <ErrorLine msg={error} />
      {!all && data && rows.length === 0 && <p className="muted">Stats appear here once a challenge you wrote in the editor is published and people try it.</p>}
      <p className="muted">From submissions on this platform. A low solve rate with one test failing most often usually means the lesson or a hint should cover that case.</p>
      {rows.length > 0 && <div style={{ overflowX: 'auto' }}>
        <table className="list">
          <thead><tr><th>Challenge</th><th style={{ textAlign: 'right' }}>People</th><th style={{ textAlign: 'right' }}>Solve rate</th><th>Most failed test</th><th style={{ textAlign: 'right' }}>Rating</th></tr></thead>
          <tbody>
            {rows.map(({ c, s }) => (
              <tr key={c.slug}>
                <td><a className="t" href={`#c-${c.slug}`}>{c.title}</a></td>
                <td className="num">{s?.people ?? 0}</td>
                <td className="num"><div className="mini-meter"><span style={{ width: `${s?.solve_rate ?? 0}%` }} /></div>{s ? `${s.solve_rate}%` : 'none'}</td>
                <td className="small">{s?.most_failed ?? <span className="muted">none</span>}</td>
                <td className="num">{s?.rating ? `${s.rating} (${s.reviews})` : <span className="muted">none</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>}
    </>
  )
}

// ---------------------------------------------------------------- admin
type Report = { id: number; target_kind: string; target_id: string; reason: string; snapshot: string; status: string; resolution: string | null; created_at: string; reporter: string; target_author: string | null; target_author_id: string | null }
type Platform = { users: Record<Role, number>; learners?: number; active_today: number; messages_today: number; open_reports: number; drafts_in_review: number; pending_applications: number; open_proposals: number; submissions_14d: { day: string; n: number }[] }

function Moderation() {
  const [status, setStatus] = useState<'open' | 'resolved'>('open')
  const { data, error, reload } = useRpc<Report[]>('list_reports', { p_status: status }, [status])
  const { data: pf, reload: reloadPf } = useRpc<Platform>('platform_stats')
  const a = useAction()
  const rpc = async (fn: string, args: Record<string, unknown>) => (await api()).rpc(fn, args)
  const done = () => { reload(); reloadPf() }
  return (
    <>
      {pf && (
        <div className="stats four">
          <div className="stat"><b>{Object.values(pf.users ?? {}).reduce((x, y) => x + y, 0)}</b><span>members</span></div>
          <div className="stat"><b>{pf.active_today}</b><span>active today</span></div>
          <div className="stat"><b>{pf.messages_today}</b><span>messages today</span></div>
          <div className={`stat ${pf.open_reports ? 'alert' : ''}`}><b>{pf.open_reports}</b><span>open reports</span></div>
        </div>
      )}
      <div className="seg" role="group" aria-label="Report status" style={{ marginBottom: 14 }}>
        <button aria-pressed={status === 'open'} onClick={() => setStatus('open')}>Open</button>
        <button aria-pressed={status === 'resolved'} onClick={() => setStatus('resolved')}>Resolved</button>
      </div>
      <ErrorLine msg={error || a.error} />
      {data?.length === 0 && <div className="empty">{status === 'open' ? 'No open reports. The community is behaving.' : 'No resolved reports yet.'}</div>}
      {data?.map((r) => (
        <div key={r.id} className="row-card col">
          <div className="c-h"><b>{r.target_kind}</b><span className="muted small">by {r.target_author ?? 'unknown'}, reported by {r.reporter} {ago(r.created_at)}</span></div>
          <blockquote>{r.snapshot}</blockquote>
          <p className="small"><b>Reason:</b> {r.reason}</p>
          {r.status === 'open' ? (
            <div className="tags">
              <button className="btn small" disabled={a.busy} onClick={() => a.run(async () => { await rpc('moderate', { p_kind: r.target_kind, p_id: r.target_id, p_hide: true }); await rpc('resolve_report', { p_id: r.id, p_resolution: 'Content hidden' }) }, done)}>Hide it</button>
              {r.target_author_id && <button className="btn small" disabled={a.busy} onClick={() => a.run(async () => { await rpc('moderate', { p_kind: r.target_kind, p_id: r.target_id, p_hide: true }); await rpc('mute_user', { p_target: r.target_author_id, p_minutes: 1440 }); await rpc('resolve_report', { p_id: r.id, p_resolution: 'Hidden, author muted 24 h' }) }, done)}>Hide and mute 24 h</button>}
              <button className="btn small" disabled={a.busy} onClick={() => a.run(() => rpc('resolve_report', { p_id: r.id, p_resolution: 'No action needed' }), done)}>Dismiss</button>
            </div>
          ) : <p className="muted small">Resolved: {r.resolution}</p>}
        </div>
      ))}
    </>
  )
}

type U = { id: string; display_name: string; college: string | null; role: Role; muted_until: string | null; created_at: string; solved: number }
function People({ me }: { me: Me }) {
  const [q, setQ] = useState('')
  const { data, error, reload } = useRpc<U[]>('list_users', { p_query: q }, [q])
  const { data: apps, reload: reloadApps } = useRpc<{ user_id: string; name: string; college: string | null; note: string; created_at: string }[]>('list_applications')
  const a = useAction()
  const rpc = async (fn: string, args: Record<string, unknown>) => (await api()).rpc(fn, args)
  // who can set which roles: mirrors set_user_role in migration 0007
  const options: Role[] = me.role === 'owner' ? ['student', 'developer', 'admin', 'super_admin']
    : me.role === 'super_admin' ? ['student', 'developer', 'admin'] : ['student', 'developer']
  const top = RANK[options[options.length - 1]]
  return (
    <>
      <h3 className="sub" style={{ marginTop: 0 }}>Developer applications</h3>
      {apps?.length === 0 && <p className="muted">No pending applications.</p>}
      {apps?.map((x) => (
        <div key={x.user_id} className="row-card">
          <div><b>{x.name}</b> <span className="muted small">{x.college}, {ago(x.created_at)}</span><p className="small" style={{ margin: '4px 0 0' }}>{x.note}</p></div>
          <div className="tags">
            <button className="btn small go" onClick={() => a.run(() => rpc('decide_application', { p_user: x.user_id, p_approve: true }), () => { reload(); reloadApps() })}>Approve</button>
            <button className="btn small" onClick={() => a.run(() => rpc('decide_application', { p_user: x.user_id, p_approve: false }), () => { reload(); reloadApps() })}>Decline</button>
          </div>
        </div>
      ))}
      <h3 className="sub">Members</h3>
      <div className="filters" style={{ marginTop: 0 }}><input type="search" placeholder="Search by name or college" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search members" /></div>
      <ErrorLine msg={error || a.error} />
      <div style={{ overflowX: 'auto' }}>
        <table className="list">
          <thead><tr><th>Name</th><th>Role</th><th style={{ textAlign: 'right' }}>Solved</th><th>Status</th><th><span className="sr">Actions</span></th></tr></thead>
          <tbody>
            {data?.map((u) => {
              const self = u.id === me.id
              const locked = self || u.role === 'owner' || RANK[u.role] > top
              const muted = u.muted_until && new Date(u.muted_until) > new Date()
              return (
                <tr key={u.id}>
                  <td><b>{u.display_name}</b>{self && <span className="muted"> (you)</span>}<div className="muted small">{u.college}</div></td>
                  <td>
                    {locked ? <RoleBadge role={u.role} /> : (
                      <select value={u.role} aria-label={`Role for ${u.display_name}`} onChange={(e) => a.run(() => rpc('set_user_role', { p_target: u.id, p_role: e.target.value }), reload)}>
                        {options.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
                      </select>
                    )}
                  </td>
                  <td className="num">{u.solved}</td>
                  <td className="small">{muted ? `Muted until ${new Date(u.muted_until!).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : 'Active'}</td>
                  <td>{!locked && (muted
                    ? <button className="link-btn" onClick={() => a.run(() => rpc('mute_user', { p_target: u.id, p_minutes: 0 }), reload)}>Unmute</button>
                    : <button className="link-btn danger" onClick={() => a.run(() => rpc('mute_user', { p_target: u.id, p_minutes: 1440 }), reload)}>Mute 24 h</button>)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="muted small" style={{ marginTop: 12 }}>{{
        owner: 'As owner you can create and remove super admins and admins. The owner role itself can only be changed in the database.',
        super_admin: 'As super admin you can create and remove admins. Only the owner can create or remove super admins.',
      }[me.role as string] ?? 'Admins move people between student and developer. Only a super admin can create or remove admins.'} Nobody can change their own role.</p>
    </>
  )
}

function Audit({ me }: { me: Me }) {
  const { data, error } = useRpc<{ id: number; action: string; target: string; detail: Record<string, unknown>; actor: string | null; created_at: string }[]>('list_audit', { p_limit: 200 })
  return (
    <>
      <p className="muted">{RANK[me.role] >= RANK.super_admin ? 'Every privileged action on the platform, newest first.' : 'Your own privileged actions. Super admins see everyone\'s.'}</p>
      <ErrorLine msg={error} />
      <div style={{ overflowX: 'auto' }}>
        <table className="list">
          <thead><tr><th>When</th><th>Who</th><th>Action</th><th>Detail</th></tr></thead>
          <tbody>
            {data?.map((l) => (
              <tr key={l.id}><td className="small" style={{ whiteSpace: 'nowrap' }}>{ago(l.created_at)}</td><td>{l.actor ?? 'system'}</td><td><code>{l.action}</code></td>
                <td className="small mono">{Object.entries(l.detail ?? {}).filter(([, v]) => v !== null).map(([k, v]) => `${k}: ${typeof v === 'string' ? v : JSON.stringify(v)}`).join(', ')}</td></tr>
            ))}
          </tbody>
        </table>
      </div>
      {data?.length === 0 && <div className="empty">Nothing logged yet.</div>}
    </>
  )
}

// ---------------------------------------------------------------- super admin
// ---------------------------------------------------------------- subscribers: field passes (migration 0016)
interface PassRow { domain: Domain; starts_at: string; ends_at: string | null; note: string | null; granted_by: string | null; active: boolean }
interface Sub { id: string; display_name: string; college: string | null; role: Role; fields: PassRow[] }
interface SubList { totals: { members: number; passes: number; cyber: number; data: number; dsa: number; cloud: number; expiring: number }; gate: boolean; members: Sub[] }
const day = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '')
const LIVE_FIELDS = DOMAINS.filter((d) => d.live)

function Subscribers() {
  const [q, setQ] = useState('')
  const { data, error, reload } = useRpc<SubList>('list_subscribers', { p_query: q }, [q])
  const a = useAction()
  const rpc = async (fn: string, args: Record<string, unknown>) => (await api()).rpc(fn, args)
  const [form, setForm] = useState<{ id: string; fields: Domain[]; ends: string; note: string } | null>(null)
  const grant = () => form && a.run(async () => {
    await rpc('grant_fields', { p_user: form.id, p_domains: form.fields, p_ends_at: form.ends ? new Date(form.ends + 'T23:59:59').toISOString() : null, p_note: form.note.trim() || null })
    const drop = (data?.members.find((m) => m.id === form.id)?.fields ?? []).filter((f) => f.active && !form.fields.includes(f.domain)).map((f) => f.domain)
    if (drop.length) await rpc('revoke_fields', { p_user: form.id, p_domains: drop })
  }, () => { setForm(null); reload() })
  const t = data?.totals
  const minDay = new Date(Date.now() + 864e5).toISOString().slice(0, 10)
  return (
    <>
      <p className="muted" style={{ marginTop: 0 }}>Field passes are ₹49 a month per field (5% off for two, 10% off for three or four). Online payment is not connected yet, so passes are given here. Members see them in the <a href="#premium">Premium console</a>. Every grant and revoke goes in the audit log.</p>
      {t && (
        <div className="stats">
          <div className="stat"><b>{t.members}</b><span>subscribers</span></div>
          {LIVE_FIELDS.map((d) => <div className="stat" key={d.id}><b>{t[d.id]}</b><span>{d.short} passes</span></div>)}
          <div className="stat"><b>{t.expiring}</b><span>ending in 7 days</span></div>
        </div>
      )}
      {data && (
        <div className="setting"><div><b>Paid features on</b><p className="muted small">Off (beta): everything is open to everyone. On: the ordered course needs that field's pass, Skill Quests and Industry Projects need the Security pass, and free members chat in challenge discussions and study rooms only, up to 20 messages a day; direct messages and lounges need a pass. Challenges always stay free. The team is never limited.</p></div>
          <Toggle on={data.gate === true} onChange={(v) => a.run(() => rpc('set_setting', { p_key: 'premium_gate', p_value: v }), reload)} /></div>
      )}
      <Payments />
      <h3 className="sub">{q ? 'Members matching your search' : 'Subscribers'}</h3>
      <div className="filters" style={{ marginTop: 0 }}><input type="search" placeholder="Search any member by name or college to give a pass" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search members" /></div>
      <ErrorLine msg={error || a.error} />
      {data?.members.length === 0 && <p className="muted">{q ? 'Nobody matches that search.' : 'No subscribers yet. Search for a member above to give them a pass.'}</p>}
      <div style={{ overflowX: 'auto' }}>
        <table className="list">
          <thead><tr><th>Member</th><th>Passes</th><th><span className="sr">Actions</span></th></tr></thead>
          <tbody>
            {data?.members.map((m) => {
              const active = m.fields.filter((f) => f.active)
              return (
                <tr key={m.id}>
                  <td><b>{m.display_name}</b> <RoleBadge role={m.role} /><div className="muted small">{m.college}</div></td>
                  <td className="small">
                    {m.fields.length === 0 && <span className="muted">Free</span>}
                    {m.fields.map((f) => (
                      <div key={f.domain}><b>{domainOf(f.domain).short}</b> <span className={`status ${f.active ? 'st-adopted' : 'st-declined'}`}>{f.active ? 'Active' : 'Ended'}</span> <span className="muted">{f.ends_at ? `until ${day(f.ends_at)}` : 'no end date'}{f.granted_by ? `, by ${f.granted_by}` : ''}</span></div>
                    ))}
                  </td>
                  <td>
                    {form?.id === m.id ? (
                      <div className="pm-sub-form">
                        <div className="pp-fields" style={{ margin: 0 }}>
                          {LIVE_FIELDS.map((d) => {
                            const on = form.fields.includes(d.id)
                            return <label key={d.id} className={on ? 'on' : ''}><input type="checkbox" checked={on} onChange={() => setForm({ ...form, fields: on ? form.fields.filter((x) => x !== d.id) : [...form.fields, d.id] })} /> {d.short}</label>
                          })}
                        </div>
                        <label>Ends (optional)<input type="date" value={form.ends} min={minDay} onChange={(e) => setForm({ ...form, ends: e.target.value })} /></label>
                        <label>Note<input value={form.note} maxLength={300} placeholder="e.g. paid by UPI on 30 Dec" onChange={(e) => setForm({ ...form, note: e.target.value })} /></label>
                        <button className="btn small go" disabled={a.busy || form.fields.length === 0} onClick={grant}>Save</button>
                        <button className="btn small" onClick={() => setForm(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="tags">
                        <button className="btn small" onClick={() => setForm({ id: m.id, fields: active.length ? active.map((f) => f.domain) : ['dsa'], ends: active[0]?.ends_at ? active[0].ends_at.slice(0, 10) : '', note: active[0]?.note ?? '' })}>{active.length ? 'Change' : 'Give passes'}</button>
                        {active.length > 0 && <button className="btn small" disabled={a.busy} onClick={() => a.run(() => rpc('revoke_fields', { p_user: m.id, p_domains: null }), reload)}>Revoke all</button>}
                      </div>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </>
  )
}

interface PayList { totals: { paid: number; revenue_paise: number; month_paise: number; open: number }; enabled: boolean; recent: { name: string; fields: Domain[]; amount_paise: number; status: string; created_at: string; paid_at: string | null; payment_id: string | null }[] }
const inr = (paise: number) => `₹${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: paise % 100 ? 2 : 0, maximumFractionDigits: 2 })}`

/** online payments (migration 0018): the switch that shows the Pay button, revenue and recent payments */
function Payments() {
  const { data, reload } = useRpc<PayList>('list_payments')
  const a = useAction()
  if (!data) return null
  const t = data.totals
  return (
    <>
      <div className="setting"><div><b>Online payments (Razorpay)</b><p className="muted small">On: the Plans page shows "Pay with Razorpay" and passes are added automatically after Razorpay confirms the payment. Turn it on only after the Razorpay keys and webhook are set up (docs/PAYMENTS.md).</p></div>
        <Toggle on={data.enabled === true} onChange={(v) => a.run(async () => (await api()).rpc('set_setting', { p_key: 'payments_enabled', p_value: v }), reload)} /></div>
      <ErrorLine msg={a.error} />
      <div className="stats">
        <div className="stat"><b>{inr(t.month_paise)}</b><span>this month</span></div>
        <div className="stat"><b>{inr(t.revenue_paise)}</b><span>all time</span></div>
        <div className="stat"><b>{t.paid}</b><span>payments</span></div>
      </div>
      {data.recent.length > 0 && (
        <details style={{ marginTop: 10 }}><summary>Recent payments ({data.recent.length})</summary>
          <div style={{ overflowX: 'auto' }}>
            <table className="list">
              <thead><tr><th>Member</th><th>Fields</th><th style={{ textAlign: 'right' }}>Amount</th><th>Status</th><th>When</th></tr></thead>
              <tbody>{data.recent.map((r, i) => (
                <tr key={i}><td>{r.name}</td><td>{r.fields.map((f) => domainOf(f).short).join(', ')}</td><td className="num">{inr(r.amount_paise)}</td>
                  <td><span className={`status ${r.status === 'paid' ? 'st-adopted' : r.status === 'failed' ? 'st-declined' : ''}`}>{r.status === 'created' ? 'Not paid' : r.status === 'paid' ? 'Paid' : 'Failed'}</span>{r.payment_id && <div className="muted small">{r.payment_id}</div>}</td>
                  <td className="small">{day(r.paid_at ?? r.created_at)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </details>
      )}
    </>
  )
}

function Settings() {
  const { data, reload } = useRpc<Record<string, unknown>>('get_settings')
  const { data: pf } = useRpc<Platform>('platform_stats')
  const a = useAction()
  const [ann, setAnn] = useState<string | null>(null)
  const set = (k: string, v: unknown) => a.run(async () => (await api()).rpc('set_setting', { p_key: k, p_value: v }), reload)
  if (!data) return null
  return (
    <div className="cols">
      <div>
        <div className="setting"><div><b>Chat</b><p className="muted small">Turn off all posting (admins can still post).</p></div>
          <Toggle on={data.chat_enabled !== false} onChange={(v) => set('chat_enabled', v)} /></div>
        <div className="setting"><div><b>New sign-ups</b><p className="muted small">Close registration, for example during an exam.</p></div>
          <Toggle on={data.signups_enabled !== false} onChange={(v) => set('signups_enabled', v)} /></div>
        <div className="setting"><div><b>Daily challenge: Cybersecurity</b><p className="muted small">Shown on the Today page for that field.</p></div>
          <select value={String(data.daily_challenge)} onChange={(e) => set('daily_challenge', e.target.value)} aria-label="Daily cybersecurity challenge">
            {CHALLENGES.filter((c) => c.live && c.domain === 'cyber').map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}</select></div>
        <div className="setting"><div><b>Daily challenge: Data Science & ML</b><p className="muted small">Shown on the Today page for that field.</p></div>
          <select value={String(data.daily_challenge_data ?? 'ml-spam-filter')} onChange={(e) => set('daily_challenge_data', e.target.value)} aria-label="Daily data challenge">
            {CHALLENGES.filter((c) => c.live && c.domain === 'data').map((c) => <option key={c.slug} value={c.slug}>{c.title}</option>)}</select></div>
        <div className="setting col"><b>Announcement banner</b>
          <input value={ann ?? String(data.announcement ?? '')} onChange={(e) => setAnn(e.target.value)} maxLength={200} placeholder="Shown at the top of every page; leave empty for none" aria-label="Announcement" />
          <div><button className="btn small" onClick={() => set('announcement', (ann ?? '').trim())}>Save announcement</button></div></div>
        <ErrorLine msg={a.error} />
      </div>
      <div>
        {pf && (
          <div className="panel">
            <h3>Platform</h3>
            <ul className="kv">
              {(['student', 'developer', 'admin', 'super_admin', 'owner'] as Role[]).map((r) => <li key={r}><span>{ROLE_LABEL[r]}s</span><b>{pf.users?.[r] ?? 0}</b></li>)}
              <li><span>Open ideas</span><b>{pf.open_proposals}</b></li>
              <li><span>Drafts in review</span><b>{pf.drafts_in_review}</b></li>
              <li><span>Pending developer applications</span><b>{pf.pending_applications}</b></li>
              <li><span>Backend</span><b>{MODE === 'demo' ? 'Demo (this browser)' : 'Supabase'}</b></li>
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- student extras
const LEVEL_ORDER = { Easy: 0, Medium: 1, Hard: 2 } as const

function Suggestions({ solved, field }: { solved: Record<string, unknown>; field: string }) {
  const open = CHALLENGES.filter((c) => c.live && c.domain === field && !solved[c.slug])
  if (open.length === 0) return null
  // the track where you have the smallest share solved is where practice helps most
  const tracks = [...new Set(open.map((c) => c.track))].map((t) => {
    const all = CHALLENGES.filter((c) => c.live && c.domain === field && c.track === t)
    return { t, share: all.filter((c) => solved[c.slug]).length / all.length }
  }).sort((a, b) => a.share - b.share)
  const easiest = (xs: typeof open) => [...xs].sort((a, b) => LEVEL_ORDER[a.level] - LEVEL_ORDER[b.level] || a.minutes - b.minutes)
  const weak = easiest(open.filter((c) => c.track === tracks[0].t))[0]
  const picks = [weak, ...easiest(open).filter((c) => c.slug !== weak.slug).slice(0, 2)]
  return (
    <>
      <h3 className="sub">Suggested for you</h3>
      <div className="suggest">
        {picks.map((c, i) => (
          <a key={c.slug} href={`#c-${c.slug}`}>
            <b>{c.title}</b><span className={`lvl-${c.level} small`}>{c.level}</span>
            <span className="muted">{i === 0 ? `Your least practised track: ${c.track}` : c.track} · about {c.minutes} min</span>
          </a>
        ))}
      </div>
    </>
  )
}

function NextPlans() {
  const { data } = useRpc<{ feature: string; role_pick: string | null }[]>('my_feature_interest')
  const ip = data?.find((x) => x.feature === 'industry_projects')
  const tu = data?.find((x) => x.feature === 'team_up')
  const role = JOB_ROLES.find((r) => r.id === ip?.role_pick)
  return (
    <div className="panel">
      <h3>Coming next</h3>
      <p className="small" style={{ margin: 0 }}><b>Industry Projects:</b> build a real-world project for the job you want, and see where each algorithm runs in a product. {role ? <span className="ok-line">You asked for {role.name} projects.</span> : null}</p>
      <p className="small" style={{ margin: 0 }}><b>Team Up:</b> find people worldwide with the same interests and build an app together. {tu ? <span className="ok-line">You are on the list.</span> : null}</p>
      <div><a className="btn small" href="#plans">{ip || tu ? 'See the plans' : 'Tell us what you want'}</a></div>
    </div>
  )
}

// ---------------------------------------------------------------- small charts
const isoDay = (d: Date) => d.toISOString().slice(0, 10)
/** the last n days (or Monday-starting weeks), oldest first, with 0 where there is no row */
function series(rows: { key: string; n: number }[], n: number, step: 'day' | 'week') {
  const by = new Map(rows.map((r) => [r.key.slice(0, 10), r.n]))
  const now = new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), new Date().getUTCDate()))
  if (step === 'week') now.setUTCDate(now.getUTCDate() - ((now.getUTCDay() + 6) % 7))
  return Array.from({ length: n }, (_, i) => {
    const d = new Date(now)
    d.setUTCDate(d.getUTCDate() - (n - 1 - i) * (step === 'week' ? 7 : 1))
    return { key: isoDay(d), n: by.get(isoDay(d)) ?? 0 }
  })
}
const short = (k: string) => new Date(k + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' })

function ColChart({ data, label, unit }: { data: { key: string; n: number }[]; label: string; unit: string }) {
  const max = Math.max(1, ...data.map((d) => d.n))
  return (
    <figure style={{ margin: 0 }}>
      <div className="colchart" role="img" aria-label={`${label}: ${data.map((d) => `${short(d.key)} ${d.n}`).join(', ')}`}>
        {data.map((d) => <div className="c" key={d.key} title={`${short(d.key)}: ${d.n} ${unit}`}><span className={d.n ? '' : 'zero'} style={{ height: `${(d.n / max) * 100}%` }} /></div>)}
      </div>
      <figcaption className="colchart-x"><span>{short(data[0].key)}</span><span>{label}, most {max}</span><span>{short(data[data.length - 1].key)}</span></figcaption>
    </figure>
  )
}

function Bars({ rows, className = 'funnel' }: { rows: { label: string; n: number; of?: number; cls?: string }[]; className?: string }) {
  const max = Math.max(1, ...rows.map((r) => r.of ?? r.n))
  return (
    <div className={`bars ${className}`}>
      {rows.map((r) => (
        <div className="b" key={r.label}>
          <span>{r.label}</span>
          <div className="meter"><span className={r.cls} style={{ width: `${(r.n / (r.of ?? max)) * 100}%` }} /></div>
          <span className="muted" style={{ textAlign: 'right' }}>{r.n}</span>
        </div>
      ))}
    </div>
  )
}

// ---------------------------------------------------------------- admin and super admin: operations
type AuditRow = { id: number; action: string; target: string; detail: Record<string, unknown>; actor: string | null; created_at: string }

function OpsHome({ me, go }: { me: Me; go: (t: Tab) => void }) {
  const { data: pf, error } = useRpc<Platform>('platform_stats')
  const { data: log } = useRpc<AuditRow[]>('list_audit', { p_limit: 6 })
  if (!pf) return <ErrorLine msg={error} />
  const members = pf.learners ?? pf.users?.student ?? 0
  const subs = series((pf.submissions_14d ?? []).map((d) => ({ key: d.day, n: d.n })), 14, 'day')
  const todo: [string, number, Tab][] = [
    ['Reports waiting for a decision', pf.open_reports, 'moderation'],
    ['Drafts waiting to be published', pf.drafts_in_review, 'drafts'],
    ['Developer applications', pf.pending_applications, 'people'],
    ['Open ideas from members', pf.open_proposals, 'ideas'],
  ]
  return (
    <div className="cols">
      <div>
        <div className="stats four">
          <div className="stat"><b>{members}</b><span>learners</span></div>
          <div className="stat"><b>{pf.active_today}</b><span>learners active today</span></div>
          <div className="stat"><b>{subs.reduce((x, d) => x + d.n, 0)}</b><span>learner submissions, 14 days</span></div>
          <div className="stat"><b>{pf.messages_today}</b><span>messages today</span></div>
        </div>
        <h3 className="sub" style={{ marginTop: 6 }}>Needs you</h3>
        <div className="todo">
          {todo.map(([l, n, t]) => (
            <button key={l} className={n === 0 ? 'calm' : t === 'moderation' ? 'hot' : ''} onClick={() => go(t)}>
              <span>{l}</span><b className="n">{n}</b>
            </button>
          ))}
        </div>
        <h3 className="sub">Learner submissions per day</h3>
        <ColChart data={subs} label="Submissions per day" unit="submissions" />
        <p className="muted small">Numbers count learners (students) only. The team can solve challenges too, but is not counted here.</p>
      </div>
      <div>
        <div className="panel">
          <h3>Members by role</h3>
          <ul className="kv">{(['student', 'developer', 'admin', 'super_admin', 'owner'] as Role[]).map((r) => <li key={r}><span>{ROLE_LABEL[r]}</span><b>{pf.users?.[r] ?? 0}</b></li>)}</ul>
        </div>
        <div className="panel">
          <h3>{RANK[me.role] >= RANK.super_admin ? 'Latest team actions' : 'Your latest actions'}</h3>
          {log?.length === 0 && <p className="muted small">Nothing logged yet.</p>}
          {log?.map((l) => <div key={l.id} className="team-row"><span><b>{l.actor ?? 'system'}</b> <code>{l.action}</code></span><span className="muted">{ago(l.created_at)}</span></div>)}
          <div><button className="link-btn" onClick={() => go('audit')}>Full audit log</button></div>
        </div>
        <div className="panel">
          <h3>What you look after</h3>
          <ul>
            <li>Keep chat and comments friendly: clear reports within a day</li>
            <li>Publish drafts only when the solution passes and the starter fails</li>
            {RANK[me.role] >= RANK.super_admin ? <li>Platform settings and admins are yours; super admins are the owner's</li> : <li>Ask a super admin for settings or admin changes</li>}
          </ul>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- owner: business view
type OwnerView = {
  members: number; team_size: number; roles: Partial<Record<Role, number>>; new_7d: number; new_30d: number; signups_12w: { week: string; n: number }[]
  active_1d: number; active_7d: number; active_30d: number; submissions_30d: number; solves_by_field: Record<string, number>
  top_colleges: { college: string; n: number }[]
  community: { ideas: number; ideas_adopted: number; messages_30d: number; solutions: number; reviews: number; open_reports: number }
  plan_interest: { pro: number; campus: number; industry_projects: number; team_up: number }
  role_picks: Record<string, number>
  interest_notes: { plan: string; note: string; name: string; college: string | null; at: string }[]
  team: { id: string; name: string; role: Role; last_action: string | null; actions_30d: number }[]
}
// the owner adds, changes and removes super admins, admins and developers here (set_user_role, migration 0007)
const TEAM_ROLES: Role[] = ['developer', 'admin', 'super_admin']
function ManageTeam({ team, go }: { team: OwnerView['team']; go: (t: Tab) => void }) {
  const me = useSession().me!
  const [rows, setRows] = useState(team)
  const [q, setQ] = useState('')
  const { data: found } = useRpc<U[]>('list_users', { p_query: q }, [q])
  const a = useAction()
  const rpc = async (fn: string, args: Record<string, unknown>) => (await api()).rpc(fn, args)
  const setRole = (id: string, name: string, role: Role) => a.run(() => rpc('set_user_role', { p_target: id, p_role: role }), () => {
    setRows((r) => role === 'student' ? r.filter((t) => t.id !== id)
      : r.some((t) => t.id === id) ? r.map((t) => t.id === id ? { ...t, role } : t)
      : [...r, { id, name, role, last_action: null, actions_30d: 0 }])
    setQ('')
  })
  const candidates = q.trim().length >= 2 ? (found ?? []).filter((u) => u.role === 'student').slice(0, 6) : []
  return (
    <div className="panel">
      <h3>Your team</h3>
      <p className="muted small" style={{ margin: 0 }}>As owner you can add, change or remove super admins, admins and developers. Removing someone makes them a learner again.</p>
      {rows.map((t) => (
        <div key={t.id} className="team-row">
          <span><a href={`#u-${t.id}`}>{t.name}</a> {t.id === me.id ? <RoleBadge role={t.role} /> : null}</span>
          {t.id === me.id ? <span className="muted">you</span> : (
            <select value={t.role} aria-label={`Role for ${t.name}`} disabled={a.busy} onChange={(e) => setRole(t.id, t.name, e.target.value as Role)}>
              {TEAM_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
              <option value="student">Remove from team</option>
            </select>
          )}
          <span className="muted" style={{ gridColumn: '1 / -1' }}>{t.last_action ? `Last action ${ago(t.last_action)} · ${t.actions_30d} in 30 days` : 'No privileged actions yet'}</span>
        </div>
      ))}
      <div className="team-add">
        <label htmlFor="team-q">Add someone to the team</label>
        <input id="team-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search learners by name or college" />
        {q.trim().length >= 2 && candidates.length === 0 && <p className="muted small" style={{ margin: 0 }}>No learners match.</p>}
        {candidates.map((u) => (
          <div key={u.id} className="team-row">
            <span><b>{u.display_name}</b>{u.college ? <span className="muted"> {u.college}</span> : null}</span>
            <select value="" aria-label={`Add ${u.display_name} as`} disabled={a.busy} onChange={(e) => e.target.value && setRole(u.id, u.display_name, e.target.value as Role)}>
              <option value="">Add as…</option>
              {TEAM_ROLES.map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}
            </select>
          </div>
        ))}
      </div>
      <ErrorLine msg={a.error} />
      <div><button className="link-btn" onClick={() => go('people')}>Everyone, with mutes and developer applications: People tab</button></div>
    </div>
  )
}

const PLAN_NAME: Record<string, string> = { pro: 'Field passes', campus: 'Campus', industry_projects: 'Industry Projects', team_up: 'Team Up' }

function OwnerHome({ go }: { go: (t: Tab) => void }) {
  const { data: o, error } = useRpc<OwnerView>('owner_overview')
  if (!o) return <ErrorLine msg={error} />
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0)
  const weeks = series(o.signups_12w.map((w) => ({ key: w.week, n: w.n })), 12, 'week')
  const live = CHALLENGES.filter((c) => c.live).length
  const picks = JOB_ROLES.map((r) => ({ label: r.name, n: o.role_picks[r.id] ?? 0 })).filter((r) => r.n > 0).sort((a, b) => b.n - a.n)
  return (
    <>
      <div className="stats four">
        <div className="stat"><b>{o.members}</b><span>learners</span><small>+{o.new_7d} this week, +{o.new_30d} in 30 days · team of {o.team_size ?? 0} not counted</small></div>
        <div className="stat"><b>{o.active_7d}</b><span>learners active this week</span><small>{pct(o.active_7d, o.members)}% of learners</small></div>
        <div className="stat"><b>{o.submissions_30d}</b><span>learner submissions, 30 days</span><small>{live} challenges live</small></div>
        <div className={`stat ${o.plan_interest.industry_projects + o.plan_interest.pro ? 'good' : ''}`}><b>{o.plan_interest.pro + o.plan_interest.campus + o.plan_interest.industry_projects}</b><span>want a paid plan</span><small>nothing is on sale yet</small></div>
      </div>
      <div className="cols">
        <div>
          <h3 className="sub" style={{ marginTop: 6 }}>Sign-ups per week</h3>
          <ColChart data={weeks} label="Sign-ups per week" unit="sign-ups" />
          <h3 className="sub">How many come back</h3>
          <Bars rows={[
            { label: 'Learners', n: o.members },
            { label: 'Solved in 30 days', n: o.active_30d },
            { label: 'Solved in 7 days', n: o.active_7d },
            { label: 'Solved today', n: o.active_1d },
          ]} />
          <h3 className="sub">Demand for plans</h3>
          <Bars rows={(['pro', 'campus', 'industry_projects', 'team_up'] as const).map((k) => ({ label: PLAN_NAME[k], n: o.plan_interest[k] }))} />
          <h3 className="sub">Industry Projects: roles asked for</h3>
          {picks.length === 0 ? <p className="muted">Nobody has picked a role yet. The Plans page asks members which job they want projects for.</p> : <Bars rows={picks} />}
          <h3 className="sub">What members said</h3>
          {o.interest_notes.length === 0 && <p className="muted">No notes yet.</p>}
          {o.interest_notes.slice(0, 8).map((n, i) => <p key={i} className="small" style={{ margin: '0 0 8px' }}><span className="tag">{PLAN_NAME[n.plan] ?? n.plan}</span> <b>{n.name}</b>{n.college ? <span className="muted"> {n.college}</span> : null}: {n.note}</p>)}
        </div>
        <div>
          <div className="panel">
            <h3>Solves by field</h3>
            <Bars className="field-prog" rows={DOMAINS.filter((d) => d.live).map((d) => ({ label: d.short, n: o.solves_by_field[d.id] ?? 0, cls: d.id }))} />
          </div>
          <ManageTeam team={o.team} go={go} />
          <div className="panel">
            <h3>Community health</h3>
            <ul className="kv">
              <li><span>Ideas posted</span><b>{o.community.ideas}</b></li>
              <li><span>Ideas adopted into challenges</span><b>{o.community.ideas_adopted}</b></li>
              <li><span>Chat messages, 30 days</span><b>{o.community.messages_30d}</b></li>
              <li><span>Shared solutions</span><b>{o.community.solutions}</b></li>
              <li><span>Reviews</span><b>{o.community.reviews}</b></li>
              <li><span>Open reports</span><b>{o.community.open_reports}</b></li>
            </ul>
          </div>
          <div className="panel">
            <h3>Top colleges</h3>
            {o.top_colleges.length === 0 ? <p className="muted small">Members have not added a college yet.</p> : <ul className="kv">{o.top_colleges.map((c) => <li key={c.college}><span>{c.college}</span><b>{c.n}</b></li>)}</ul>}
          </div>
        </div>
      </div>
    </>
  )
}

const Toggle = ({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) => (
  <button className={`toggle ${on ? 'on' : ''}`} role="switch" aria-checked={on} onClick={() => onChange(!on)}><span /></button>
)
