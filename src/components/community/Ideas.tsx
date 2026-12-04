import { useState, type FormEvent } from 'react'
import { TRACKS, SIDES, DOMAINS, domainOf, type Domain, type Side } from '../../content/challenges'
import { useField } from '../../lib/field'
import { api, atLeast, useSession } from '../../lib/backend'
import { go } from '../../lib/route'
import { ago, ErrorLine, MembersOnly, ReportButton, RichText, RoleBadge, useAction, useRpc, UserLink } from './shared'

export interface IdeaRow {
  id: number; title: string; side: Side; track: string; status: 'open' | 'under_review' | 'adopted' | 'declined'
  author: string; author_id: string; created_at: string; votes: number; voted: boolean; comments: number; hidden: boolean
}
export const STATUS_LABEL = { open: 'Open', under_review: 'Under review', adopted: 'Adopted', declined: 'Declined' }
export const StatusPill = ({ s }: { s: IdeaRow['status'] }) => <span className={`status st-${s}`}>{STATUS_LABEL[s]}</span>

export function VoteButton({ id, votes, voted, onDone }: { id: number; votes: number; voted: boolean; onDone: () => void }) {
  const a = useAction()
  const toggle = () => a.run(async () => {
    const b = await api()
    if (voted) await b.remove('proposal_votes', { proposal_id: id, user_id: (await b.rpc<{ id: string }>('get_me')).id })
    else await b.insert('proposal_votes', { proposal_id: id })
  }, onDone)
  return (
    <button className={`vote ${voted ? 'on' : ''}`} onClick={(e) => { e.stopPropagation(); toggle() }} disabled={a.busy} aria-pressed={voted} aria-label={`${voted ? 'Remove upvote' : 'Upvote'}, ${votes} votes`}>
      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2l5 7H2z" fill="currentColor" /></svg>
      <b>{votes}</b>
    </button>
  )
}

export function IdeasPage() {
  return <MembersOnly what="see and share problem ideas"><IdeasList /></MembersOnly>
}

function IdeasList() {
  const [filter, setFilter] = useState<'all' | IdeaRow['status']>('all')
  const field = useField()
  const { data, error, reload } = useRpc<IdeaRow[]>('list_proposals', filter === 'all' ? { p_domain: field } : { p_status: filter, p_domain: field }, [filter, field])
  return (
    <div className="wrap">
      <div className="page-h row-h">
        <div>
          <h1>{domainOf(field).name} ideas</h1>
          <p>Suggest a challenge you wish existed. The community upvotes and discusses; developers adopt the best ones and credit you when they ship.</p>
        </div>
        <a className="btn primary" href="#new-idea">Share an idea</a>
      </div>
      <div className="filters">
        <div className="seg" role="group" aria-label="Status">
          {(['all', 'open', 'under_review', 'adopted', 'declined'] as const).map((s) => (
            <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>{s === 'all' ? 'All' : STATUS_LABEL[s]}</button>
          ))}
        </div>
      </div>
      <ErrorLine msg={error} />
      <div className="ideas">
        {data?.map((p) => (
          <div key={p.id} className={`idea ${p.hidden ? 'is-hidden' : ''}`} onClick={() => go(`idea-${p.id}`)}>
            <VoteButton id={p.id} votes={p.votes} voted={p.voted} onDone={reload} />
            <div className="idea-main">
              <a href={`#idea-${p.id}`} className="t" onClick={(e) => e.stopPropagation()}>{p.title}</a>
              <div className="meta">
                <span className={`tag ${p.side}`}><i />{SIDES[p.side]}</span>
                <span>{p.track}</span>
                <span>by {p.author}</span>
                <span>{ago(p.created_at)}</span>
                <span>{p.comments} {p.comments === 1 ? 'comment' : 'comments'}</span>
                {p.hidden && <span className="status st-declined">Hidden by moderators</span>}
              </div>
            </div>
            <StatusPill s={p.status} />
          </div>
        ))}
        {data && data.length === 0 && <div className="empty">No ideas here yet. <a href="#new-idea">Share the first one</a>.</div>}
      </div>
    </div>
  )
}

export function NewIdeaPage() {
  return <MembersOnly what="share an idea"><NewIdea /></MembersOnly>
}

function NewIdea() {
  const field = useField()
  const [f, setF] = useState({ domain: field as Domain, title: '', side: domainOf(field).sides[0] as Side, track: TRACKS.find((t) => t.domain === field)!.name, body: '', example: '' })
  const a = useAction()
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    a.run(async () => {
      const b = await api()
      await b.insert('proposals', { domain: f.domain, title: f.title.trim(), side: f.side, track: f.track, body: f.body.trim(), example: f.example.trim() })
      const mine = await b.rpc<IdeaRow[]>('list_proposals')
      const me = await b.rpc<{ id: string }>('get_me')
      const id = mine.filter((p) => p.author_id === me.id).sort((x, y) => y.id - x.id)[0]?.id
      go(id ? `idea-${id}` : 'ideas')
    })
  }
  const ok = f.title.trim().length >= 5 && f.body.trim().length >= 20
  return (
    <div className="wrap">
      <div className="page-h"><a className="back" href="#ideas">Problem ideas</a><h1>Share an idea</h1>
        <p>Describe the situation a student would face and what they should do. Good ideas say what evidence or code they get, and what counts as solved.</p></div>
      <form className="card-form wide" onSubmit={submit}>
        <label htmlFor="it">Title</label>
        <input id="it" value={f.title} onChange={set('title')} maxLength={120} placeholder="Find the phishing email in an inbox export" />
        <span className="hint-line">{f.title.trim().length}/120, at least 5</span>
        <label htmlFor="idom">Field</label>
        <select id="idom" value={f.domain} onChange={(e) => { const d = e.target.value as Domain; setF({ ...f, domain: d, side: domainOf(d).sides[0], track: TRACKS.find((t) => t.domain === d)!.name }) }}>
          {DOMAINS.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <div className="two">
          <div><label htmlFor="is">Kind</label>
            <select id="is" value={f.side} onChange={set('side')}>{domainOf(f.domain).sides.map((k) => <option key={k} value={k}>{SIDES[k]}</option>)}</select></div>
          <div><label htmlFor="itr">Track</label>
            <select id="itr" value={f.track} onChange={set('track')}>{TRACKS.filter((t) => t.domain === f.domain).map((t) => <option key={t.name}>{t.name}</option>)}</select></div>
        </div>
        <label htmlFor="ib">Scenario and task</label>
        <textarea id="ib" rows={6} value={f.body} onChange={set('body')} maxLength={4000} placeholder="What is the student given, what do they have to do, how do we know they got it right?" />
        <span className="hint-line">{f.body.trim().length}/4000, at least 20</span>
        <label htmlFor="ie">Example input or evidence (optional)</label>
        <textarea id="ie" rows={4} className="mono" value={f.example} onChange={set('example')} maxLength={2000} />
        <p className="muted small">Ideas must be practised only on lab targets the platform provides. Ideas that target real sites or people are declined.</p>
        <button className="btn primary" disabled={!ok || a.busy}>Post idea</button>
        <ErrorLine msg={a.error} />
      </form>
    </div>
  )
}

interface IdeaFull extends IdeaRow {
  body: string; example: string; decision_note: string | null
  draft: { id: number; slug: string; status: string } | null
  comments_list?: never
}
type Comment = { id: number; body: string; author: string; role: 'student'; author_id: string; hidden: boolean; created_at: string }

export function IdeaPage({ id }: { id: number }) {
  return <MembersOnly what="read this idea"><Idea id={id} /></MembersOnly>
}

function Idea({ id }: { id: number }) {
  const s = useSession()
  const { data, error, reload } = useRpc<(Omit<IdeaFull, 'comments'> & { comments: Comment[] }) | null>('get_proposal', { p_id: id })
  const [text, setText] = useState('')
  const c = useAction()
  if (error) return <div className="wrap page-h"><ErrorLine msg={error} /></div>
  if (!data) return <div className="wrap page-h"><p className="muted">{data === null ? 'Loading…' : ''}</p></div>
  const dev = atLeast(s.me, 'developer')
  const admin = atLeast(s.me, 'admin')
  return (
    <div className="wrap idea-page">
      <div className="page-h">
        <a className="back" href="#ideas">Problem ideas</a>
        <div className="idea-title">
          <VoteButton id={data.id} votes={data.votes} voted={data.voted} onDone={reload} />
          <div>
            <h1>{data.title}</h1>
            <div className="meta">
              <span className={`tag ${data.side}`}><i />{SIDES[data.side]}</span>
              <span>{data.track}</span><span>by <UserLink id={data.author_id} name={data.author} /></span><span>{ago(data.created_at)}</span>
              <StatusPill s={data.status} />
            </div>
          </div>
        </div>
      </div>
      <div className="cols">
        <div>
          {data.hidden && <p className="form-err">Hidden by moderators. Only you and admins can see it.</p>}
          <div className="prose" style={{ paddingTop: 0 }}><RichText text={data.body} /></div>
          {data.example && (<><h3 style={{ margin: '18px 0 8px' }}>Example</h3><pre>{data.example}</pre></>)}
          {data.decision_note && <div className="note"><b>Developer note:</b> {data.decision_note}</div>}
          {data.draft && <div className="note"><b>Adopted.</b> Draft challenge <code>{data.draft.slug}</code> is {data.draft.status === 'draft' ? 'being written' : data.draft.status.replace('_', ' ')}. {data.author} will be credited on the challenge page.</div>}
          <div className="row-actions"><ReportButton kind="proposal" id={String(data.id)} label="Report this idea" />
            {admin && <ModerateBtn kind="proposal" id={String(data.id)} hidden={data.hidden} onDone={reload} />}</div>

          <h2 style={{ margin: '30px 0 12px' }}>Discussion ({data.comments.length})</h2>
          {data.comments.map((m) => (
            <div key={m.id} className={`comment ${m.hidden ? 'is-hidden' : ''}`}>
              <div className="c-h"><b><UserLink id={m.author_id} name={m.author} /></b><RoleBadge role={m.role} /><span className="muted small">{ago(m.created_at)}</span>{m.hidden && <span className="status st-declined">Hidden</span>}</div>
              <RichText text={m.body} />
              <div className="row-actions">
                {m.author_id === s.me?.id
                  ? <button className="link-btn" onClick={() => c.run(async () => (await api()).remove('comments', { id: m.id }), reload)}>Delete</button>
                  : <ReportButton kind="comment" id={String(m.id)} />}
                {admin && <ModerateBtn kind="comment" id={String(m.id)} hidden={m.hidden} onDone={reload} />}
              </div>
            </div>
          ))}
          <form className="composer" onSubmit={(e) => { e.preventDefault(); c.run(async () => (await api()).insert('comments', { target_kind: 'proposal', target_id: String(id), body: text.trim() }), () => { setText(''); reload() }) }}>
            <textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} placeholder="Add to the idea: an example, a twist, a question" aria-label="Comment" />
            <button className="btn primary" disabled={c.busy || !text.trim()}>Comment</button>
          </form>
          <ErrorLine msg={c.error} />
        </div>
        <aside>{dev && <DevPanel idea={data} onDone={reload} />}</aside>
      </div>
    </div>
  )
}

export function ModerateBtn({ kind, id, hidden, onDone }: { kind: string; id: string; hidden: boolean; onDone: () => void }) {
  const a = useAction()
  return (
    <button className="link-btn danger" disabled={a.busy} onClick={() => a.run(async () => (await api()).rpc('moderate', { p_kind: kind, p_id: id, p_hide: !hidden }), onDone)}>
      {hidden ? 'Unhide' : 'Hide'}{a.error && `: ${a.error}`}
    </button>
  )
}

export function DevPanel({ idea, onDone }: { idea: { id: number; title: string; status: IdeaRow['status'] }; onDone: () => void }) {
  const [note, setNote] = useState('')
  const [slug, setSlug] = useState(idea.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 50))
  const a = useAction()
  const rpc = async (fn: string, args: Record<string, unknown>) => (await api()).rpc(fn, args)
  if (idea.status === 'adopted') return <div className="panel"><h3>Developer actions</h3><p className="muted">Adopted. Continue in your dashboard's Drafts tab.</p><a className="btn small" href="#dashboard">Open drafts</a></div>
  return (
    <div className="panel">
      <h3>Developer actions</h3>
      {idea.status === 'open' && <button className="btn small" disabled={a.busy} onClick={() => a.run(() => rpc('set_proposal_status', { p_id: idea.id, p_status: 'under_review', p_note: null }), onDone)}>Mark under review</button>}
      <label htmlFor="slug">Adopt as challenge id</label>
      <input id="slug" className="mono" value={slug} onChange={(e) => setSlug(e.target.value.toLowerCase())} pattern="[a-z0-9-]{3,60}" />
      <button className="btn small primary" disabled={a.busy || !/^[a-z0-9-]{3,60}$/.test(slug)} onClick={() => a.run(() => rpc('adopt_proposal', { p_id: idea.id, p_slug: slug }), onDone)}>Adopt into a draft</button>
      <label htmlFor="dnote">Decline with a reason</label>
      <textarea id="dnote" rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Tell the author why, kindly" />
      <button className="btn small" disabled={a.busy || note.trim().length < 5} onClick={() => a.run(() => rpc('set_proposal_status', { p_id: idea.id, p_status: 'declined', p_note: note }), onDone)}>Decline</button>
      <ErrorLine msg={a.error} />
    </div>
  )
}
