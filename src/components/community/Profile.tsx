import { useState } from 'react'
import { bySlug, DOMAINS, SIDES, domainOf, type Domain, type Side } from '../../content/challenges'
import { useField } from '../../lib/field'
import { api, useSession, type Role } from '../../lib/backend'
import { go } from '../../lib/route'
import { Heatmap } from '../Home'
import { Avatar, ErrorLine, MembersOnly, RoleBadge, useAction, useRpc, UserLink } from './shared'
import { StatusPill, type IdeaRow } from './Ideas'

interface PublicProfile {
  id: string; display_name: string; college: string | null; role: Role; created_at: string; dms_open: boolean
  avatar?: string | null; tagline?: string | null; bio?: string | null; interests?: string[]; github?: string | null; linkedin?: string | null
  points: number; rank: number; members: number
  solved: { slug: string; at: string; side: Side; domain?: Domain; points?: number }[]; days: string[]
  attempts: number; reviews: number; chat_messages: number
  ideas: { id: number; title: string; status: IdeaRow['status'] }[]
  solutions_shared: number; solution_votes: number
}

// Fun community badges. Not certificates: they only celebrate activity on this site.
function badges(p: PublicProfile, streakBest: number) {
  const fields = new Set(p.solved.map((s) => s.domain ?? 'cyber'))
  const list: [boolean, string, string][] = [
    [p.solved.length >= 1, 'First blood', 'Solved a first challenge'],
    [p.solved.length >= 5, 'High five', 'Solved 5 challenges'],
    [fields.size >= 2, 'All-rounder', 'Solved challenges in two different fields'],
    [streakBest >= 3, 'On a roll', 'Solved on 3 days in a row'],
    [streakBest >= 7, 'Week warrior', 'Solved on 7 days in a row'],
    [p.chat_messages >= 10, 'Helper', 'Sent 10 messages in study rooms and challenge chats'],
    [p.reviews >= 3, 'Critic', 'Reviewed 3 challenges'],
    [p.solutions_shared >= 1, 'Show and tell', 'Shared a solution'],
    [p.solution_votes >= 5, 'Crowd favourite', 'Got 5 upvotes on shared solutions'],
    [p.ideas.some((i) => i.status === 'adopted'), 'Idea maker', 'Had a problem idea adopted'],
  ]
  return list
}

function bestStreak(days: string[]) {
  const set = new Set(days)
  let best = 0
  for (const d of days) {
    const prev = new Date(d); prev.setDate(prev.getDate() - 1)
    if (set.has(prev.toISOString().slice(0, 10))) continue
    let n = 0; const cur = new Date(d)
    while (set.has(cur.toISOString().slice(0, 10))) { n++; cur.setDate(cur.getDate() + 1) }
    best = Math.max(best, n)
  }
  return best
}

export function ProfilePage({ id }: { id: string }) {
  return <MembersOnly what="see member profiles"><Profile id={id} /></MembersOnly>
}

function Profile({ id }: { id: string }) {
  const s = useSession()
  const { data: p, error } = useRpc<PublicProfile | null>('public_profile', { p_id: id }, [id])
  const a = useAction()
  if (error) return <div className="wrap page-h"><ErrorLine msg={error.includes('uuid') ? 'No such member.' : error} /></div>
  if (!p) return <div className="wrap page-h"><p className="muted">Loading profile…</p></div>
  const me = s.me?.id === p.id
  const streakBest = bestStreak(p.days)
  const bs = badges(p, streakBest)
  const inField = (d: Domain) => p.solved.filter((x) => (x.domain ?? 'cyber') === d)
  return (
    <div className="wrap profile">
      <section className="prof-head">
        <Avatar name={p.display_name} src={p.avatar} size="xl" />
        <div>
          <h1>{p.display_name}</h1>
          {p.tagline && <p className="tagline">{p.tagline}</p>}
          <p className="muted"><RoleBadge role={p.role} /> {p.college && <span>{p.college}. </span>}Member since {new Date(p.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
          {(p.github || p.linkedin) && (
            <p className="prof-links">
              {p.github && <a href={`https://github.com/${encodeURIComponent(p.github)}`} target="_blank" rel="noreferrer nofollow">GitHub: {p.github}</a>}
              {p.linkedin && <a href={`https://www.linkedin.com/in/${encodeURIComponent(p.linkedin)}`} target="_blank" rel="noreferrer nofollow">LinkedIn</a>}
            </p>
          )}
          <div className="tags">
            {me ? <a className="btn small" href="#dashboard">Edit profile</a> : p.dms_open && (
              <button className="btn small primary" disabled={a.busy} onClick={() => a.run(async () => go(`chat-${(await (await api()).rpc<{ id: number }>('open_dm', { p_other: p.id })).id}`))}>Message</button>
            )}
          </div>
          <ErrorLine msg={a.error} />
        </div>
        <div className="prof-rank">
          <b>#{p.rank}</b><span>of {p.members} members</span>
          <b>{p.points}</b><span>points</span>
        </div>
      </section>

      {(p.bio || (p.interests && p.interests.length > 0)) && (
        <section className="prof-about">
          {p.bio && <p style={{ whiteSpace: 'pre-line' }}>{p.bio}</p>}
          {p.interests && p.interests.length > 0 && <div className="chips view" aria-label="Interests">{p.interests.map((t) => <span key={t}>{t}</span>)}</div>}
        </section>
      )}

      <div className="cols">
        <div>
          <div className="stats">
            {DOMAINS.filter((d) => d.live).map((d) => (
              <div className="stat" key={d.id}><b className={`c-${d.id}`}>{inField(d.id).length}</b><span>{d.short} solved, {inField(d.id).reduce((s, x) => s + (x.points ?? 0), 0)} pts</span></div>
            ))}
          </div>
          <h3 className="sub">Activity</h3>
          <Heatmap days={p.days} />
          <p className="muted small" style={{ marginTop: 8 }}>{p.attempts} submissions, best streak {streakBest} {streakBest === 1 ? 'day' : 'days'}.</p>

          <h3 className="sub">Solved</h3>
          {p.solved.length === 0 ? <p className="muted">Nothing solved yet.</p> : (
            <div className="linklist">
              {p.solved.map((x) => {
                const c = bySlug(x.slug)
                return <a key={x.slug} href={`#c-${x.slug}`}><span className={`tag ${x.side}`}><i />{SIDES[x.side]}</span> {c?.title ?? x.slug} <span className="muted small">{new Date(x.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></a>
              })}
            </div>
          )}

          {p.ideas.length > 0 && (
            <>
              <h3 className="sub">Problem ideas</h3>
              <div className="linklist">{p.ideas.map((i) => <a key={i.id} href={`#idea-${i.id}`}>{i.title} <StatusPill s={i.status} /></a>)}</div>
            </>
          )}
        </div>
        <div>
          <h3 className="sub" style={{ marginTop: 0 }}>Badges</h3>
          <p className="muted small">Just for fun: they celebrate activity on SkillDeck and are not certificates.</p>
          <div className="badges">
            {bs.map(([got, name, how]) => (
              <div key={name} className={`badge ${got ? 'got' : ''}`} title={how}>
                <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M17 2l13 7.5v15L17 32 4 24.5v-15z" fill={got ? 'var(--cobalt)' : 'var(--panel-2)'} /><path d="M11 17.5l4 4 8-8.5" stroke={got ? '#fff' : 'var(--rule)'} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
                <div><b>{name}</b><span className="muted small">{how}</span></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

interface Row { id: string; name: string; college: string | null; role: Role; points: number; solved: number; last: string; avatar?: string | null; tagline?: string | null }

export function LeaderboardPage() {
  return <MembersOnly what="see the leaderboard"><Leaderboard /></MembersOnly>
}

function Leaderboard() {
  const s = useSession()
  const field = useField()
  const [scope, setScope] = useState<'field' | 'all'>('field')
  const [college, setCollege] = useState('')
  const [q, setQ] = useState('')
  const args: Record<string, unknown> = {}
  if (q) args.p_college = q
  if (scope === 'field') args.p_domain = field
  const { data, error } = useRpc<Row[]>('leaderboard', args, [q, scope, field])
  return (
    <div className="wrap" style={{ paddingBottom: 48 }}>
      <div className="page-h">
        <h1>Leaderboard</h1>
        <p>Points from challenges solved, a friendly ranking. Ties go to whoever got there first.</p>
      </div>
      <div className="seg" role="group" aria-label="Scope" style={{ marginTop: 14 }}>
        <button aria-pressed={scope === 'field'} onClick={() => setScope('field')}>{domainOf(field).name}</button>
        <button aria-pressed={scope === 'all'} onClick={() => setScope('all')}>All fields</button>
      </div>
      <form className="filters" onSubmit={(e) => { e.preventDefault(); setQ(college.trim()) }}>
        <input type="search" placeholder="Filter by college, for example RVCE" value={college} onChange={(e) => setCollege(e.target.value)} aria-label="College" />
        <button className="btn">Filter</button>
        {q && <button type="button" className="btn" onClick={() => { setCollege(''); setQ('') }}>Everyone</button>}
      </form>
      <ErrorLine msg={error} />
      {data && data.length === 0 && <div className="empty">No one has solved anything{q ? ` from "${q}"` : ''} yet. Be the first.</div>}
      {data && data.length > 0 && (
        <table className="list lb">
          <thead><tr><th style={{ width: 56 }}>Rank</th><th>Member</th><th className="hide-s">College</th><th style={{ textAlign: 'right' }}>Solved</th><th style={{ textAlign: 'right' }}>Points</th></tr></thead>
          <tbody>
            {data.map((r, i) => (
              <tr key={r.id} className={r.id === s.me?.id ? 'me-row' : ''}>
                <td className={`rank r${i + 1}`}>{i + 1}</td>
                <td><span className="lb-who"><Avatar name={r.name} src={r.avatar} size="sm" /><span><UserLink id={r.id} name={r.name} />{r.role !== 'student' && <> <RoleBadge role={r.role} /></>}{r.tagline && <span className="muted small lb-tag">{r.tagline}</span>}</span></span></td>
                <td className="hide-s muted">{r.college}</td>
                <td className="num">{r.solved}</td>
                <td className="num"><b>{r.points}</b></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
