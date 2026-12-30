import { useState } from 'react'
import { bySlug, DOMAINS, SIDES, domainOf, type Domain, type Side } from '../../content/challenges'
import { useField } from '../../lib/field'
import { api, useSession, type Role } from '../../lib/backend'
import { go } from '../../lib/route'
import { Heatmap } from '../Home'
import { Avatar, ErrorLine, MembersOnly, RoleBadge, useAction, useRpc, UserLink } from './shared'
import { StatusPill, type IdeaRow } from './Ideas'
import { EditProfile, MyProgress } from './Dashboard'
import { useProgress } from '../../lib/store'
import { AchievementCards } from '../Achievements'
import '../achievements.css'
import { PERKS, RANKS, passesLeft, rankOf, shieldsLeft, solveBadges, type SolveBadge } from '../../lib/rewards'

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

export type ProfileTab = 'profile' | 'progress' | 'rewards' | 'edit'
const PTABS: [ProfileTab, string][] = [['profile', 'Profile'], ['progress', 'Progress'], ['rewards', 'Rewards'], ['edit', 'Edit profile']]

/** id: a member's id, or 'me' for your own profile; tab is used on your own profile only */
export function ProfilePage({ id, tab = 'profile' }: { id: string; tab?: ProfileTab }) {
  return <MembersOnly what="see member profiles"><ProfileFor id={id} tab={tab} /></MembersOnly>
}

function ProfileFor({ id, tab }: { id: string; tab: ProfileTab }) {
  const s = useSession()
  return <Profile id={id === 'me' ? s.me!.id : id} tab={tab} />
}

/** A picture with the ring of the member's rank round it (rank frames unlock at Apprentice). */
export function RankAvatar({ name, src, points, size = '' }: { name: string; src?: string | null; points: number; size?: '' | 'sm' | 'xl' }) {
  const r = rankOf(points)
  return <span className={`rank-frame rf-${r.rank.id} ${size}`} title={`${r.rank.name} rank`}><Avatar name={name} src={src} size={size} /></span>
}

function Profile({ id, tab }: { id: string; tab: ProfileTab }) {
  const s = useSession()
  const { data: p, error } = useRpc<PublicProfile | null>('public_profile', { p_id: id }, [id])
  const a = useAction()
  if (error) return <div className="wrap page-h"><ErrorLine msg={error.includes('uuid') ? 'No such member.' : error} /></div>
  if (!p) return <div className="wrap page-h"><p className="muted">Loading profile…</p></div>
  const me = s.me?.id === p.id
  const streakBest = bestStreak(p.days)
  const bs = badges(p, streakBest)
  const inField = (d: Domain) => p.solved.filter((x) => (x.domain ?? 'cyber') === d)
  const r = rankOf(p.points)
  const ladder = solveBadges(p.solved.map((x) => ({ slug: x.slug, domain: x.domain })))
  const shown: ProfileTab = me ? tab : 'profile'
  return (
    <div className="wrap profile">
      <section className={`prof-head ${r.rank.id === 'legend' ? 'holo' : ''}`}>
        <RankAvatar name={p.display_name} src={p.avatar} points={p.points} size="xl" />
        <div>
          <h1>{p.display_name}</h1>
          {p.tagline && <p className="tagline">{p.tagline}</p>}
          <p className="muted"><RoleBadge role={p.role} /> {p.college && <span>{p.college}. </span>}Member since {new Date(p.created_at).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</p>
          <FollowBar id={p.id} me={me} />
          {(p.github || p.linkedin) && (
            <p className="prof-btns">
              {p.github && <a className="btn small" href={`https://github.com/${encodeURIComponent(p.github)}`} target="_blank" rel="noreferrer nofollow" aria-label={`${p.display_name} on GitHub`}>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.6 0 0 3.6 0 8c0 3.5 2.3 6.5 5.5 7.6.4.1.5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.4.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8.6-.2 1.3-.3 2-.3s1.4.1 2 .3c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.7-3.6 3.9.3.3.5.8.5 1.5v2.2c0 .2.1.5.6.4C13.7 14.5 16 11.5 16 8c0-4.4-3.6-8-8-8z"/></svg>
                GitHub</a>}
              {p.linkedin && <a className="btn small" href={`https://www.linkedin.com/in/${encodeURIComponent(p.linkedin)}`} target="_blank" rel="noreferrer nofollow" aria-label={`${p.display_name} on LinkedIn`}>
                <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="4" fill="#0A66C2" /><path fill="#ffffff" d="M7.1 9.5H4.6V19h2.5V9.5zM5.9 5.2a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9zM19.4 13.6c0-2.5-1.3-4.3-3.7-4.3-1.2 0-2 .6-2.4 1.3V9.5h-2.4V19h2.5v-5c0-1.3.3-2.4 1.8-2.4s1.6 1.4 1.6 2.5V19h2.6v-5.4z" /></svg>
                LinkedIn</a>}
            </p>
          )}
          <div className="tags">
            {me ? null : p.dms_open && (
              <button className="btn small primary" disabled={a.busy} onClick={() => a.run(async () => go(`chat-${(await (await api()).rpc<{ id: number }>('open_dm', { p_other: p.id })).id}`))}>Message</button>
            )}
          </div>
          <ErrorLine msg={a.error} />
        </div>
        <div className="prof-rank">
          <b>#{p.rank}</b><span>of {p.members} members</span>
          <b>{p.points}</b><span>points</span>
          <span className={`rank-chip rc-${r.rank.id}`}>{r.rank.name}</span>
        </div>
      </section>

      {me && (
        <div className="dtabs prof-tabs" role="tablist">
          {PTABS.map(([k, l]) => <a key={k} role="tab" aria-selected={shown === k} href={k === 'profile' ? '#me' : `#me-${k}`}>{l}</a>)}
          {RANK_STAFF(s.me?.role) && <a className="dash-link" href="#dashboard">Team dashboard</a>}
        </div>
      )}
      {shown === 'progress' && <div className="dbody"><MyProgress me={s.me!} /></div>}
      {shown === 'rewards' && <><Rewards points={p.points} ladder={ladder} /><div className="dbody"><AchievementCards userId={p.id} name={p.display_name} solved={p.solved} /></div></>}
      {shown === 'edit' && <div className="dbody"><EditProfile me={s.me!} /></div>}
      {shown === 'profile' && <>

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
          <h3 className="sub">Solve ladder</h3>
          <BadgeGrid list={ladder.filter((b) => b.got || b.id.startsWith('total-'))} />
        </div>
      </div>
      </>}
    </div>
  )
}

const RANK_STAFF = (role?: Role) => !!role && role !== 'student'

function BadgeGrid({ list }: { list: SolveBadge[] }) {
  return (
    <div className="medals">
      {list.map((b) => (
        <div key={b.id} className={`medal m-${b.tier} ${b.got ? 'got' : ''}`} title={b.how}>
          <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M13 2h14l-3 11h-8z" className="ribbon" />
            <circle cx="20" cy="25" r="12" className="disc" />
            <path d="M20 18l2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" className="star" />
          </svg>
          <div><b>{b.name}</b><span className="muted small">{b.got ? b.how.replace(/^Solve/, 'Solved') : `${b.have}/${b.need} · ${b.how}`}</span></div>
        </div>
      ))}
    </div>
  )
}

function Rewards({ points, ladder }: { points: number; ladder: SolveBadge[] }) {
  const prog = useProgress()
  const r = rankOf(points)
  const passes = passesLeft(prog)
  const shields = shieldsLeft(prog)
  return (
    <div className="rewards">
      <section className={`xp-card rc-${r.rank.id}`}>
        <div className="xp-top">
          <div><span className="muted small">Your rank</span><h2>{r.rank.name}</h2><p className="muted small">{r.rank.motto}</p></div>
          <div className="xp-pts"><b>{points}</b><span>points</span></div>
        </div>
        <div className="xp-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(r.share * 100)} aria-label="Progress to the next rank"><span style={{ width: `${Math.max(3, r.share * 100)}%` }} /></div>
        <p className="small">{r.next ? <><b>{r.toNext}</b> points to <b>{r.next.name}</b>. Solving a challenge gives 100 to 300.</> : 'Top rank reached. Every point from here is bragging rights.'}</p>
        <ol className="rank-road">
          {RANKS.map((x, i) => <li key={x.id} className={i < r.index ? 'done' : i === r.index ? 'now' : ''}><i className={`rf-dot rc-${x.id}`} /><span>{x.name}</span><small>{x.min}</small></li>)}
        </ol>
      </section>

      <div className="inv">
        <div className="inv-item"><span className="inv-ico" aria-hidden="true">?</span><div><b>{Math.max(0, passes)}</b><span>hint {passes === 1 ? 'pass' : 'passes'}</span><small className="muted">Open a hint without losing points. Use one from any challenge's Hints tab.</small></div></div>
        <div className="inv-item"><span className="inv-ico sh" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 1l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V4z" fill="currentColor" /></svg></span><div><b>{Math.max(0, shields)}</b><span>streak {shields === 1 ? 'shield' : 'shields'}</span><small className="muted">Used for you when you miss a day (up to 2 days in a row){(prog.shielded?.length ?? 0) > 0 ? `. Saved your streak ${prog.shielded!.length} ${prog.shielded!.length === 1 ? 'time' : 'times'} so far.` : '.'}</small></div></div>
      </div>

      <h3 className="sub">Unlocks</h3>
      <div className="perks">
        {PERKS.map((k) => {
          const got = points >= k.at
          return (
            <div key={k.id} className={`perk ${got ? 'got' : ''}`}>
              <span className="perk-at">{got ? 'Unlocked' : `${k.at} pts`}</span>
              <b>{k.name}</b>
              <p className="small muted">{k.what}</p>
              {!got && <div className="meter"><span style={{ width: `${Math.min(100, (points / k.at) * 100)}%` }} /></div>}
            </div>
          )
        })}
      </div>

      <h3 className="sub">Solve badges</h3>
      <p className="muted small">Bronze, silver, gold and platinum for how many challenges you solve, overall and in each field. Just for fun: they are not certificates.</p>
      <BadgeGrid list={ladder} />
      <p className="muted small" style={{ marginTop: 14 }}>Hint passes and streak shields are kept in this browser with your local progress.</p>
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
                <td><span className={`lb-who ${r.points >= 1500 ? 'glow' : ''}`}><RankAvatar name={r.name} src={r.avatar} points={r.points} size="sm" /><span><UserLink id={r.id} name={r.name} />{r.role !== 'student' && <> <RoleBadge role={r.role} /></>}{r.tagline && <span className="muted small lb-tag">{r.tagline}</span>}</span></span></td>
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

interface FollowInfo { followers: number; following: number; i_follow: boolean; follows_me: boolean }
interface FollowRow { id: string; display_name: string; college: string | null; tagline: string | null }

/** follower counts, a Follow button on other members' profiles, and the lists behind the counts */
function FollowBar({ id, me }: { id: string; me: boolean }) {
  const { data, reload } = useRpc<FollowInfo>('follow_info', { p_user: id }, [id])
  const [list, setList] = useState<'followers' | 'following' | null>(null)
  const a = useAction()
  if (!data) return null
  const toggle = () => a.run(async () => (await api()).rpc(data.i_follow ? 'unfollow' : 'follow', { p_user: id }), reload)
  return (
    <div>
      <div className="prof-follow">
        {!me && <button className={`btn small ${data.i_follow ? '' : 'primary'}`} disabled={a.busy} onClick={toggle} aria-pressed={data.i_follow}>{data.i_follow ? 'Following' : data.follows_me ? 'Follow back' : 'Follow'}</button>}
        <button className="linkish" onClick={() => setList(list === 'followers' ? null : 'followers')} aria-expanded={list === 'followers'}><b>{data.followers}</b> {data.followers === 1 ? 'follower' : 'followers'}</button>
        <button className="linkish" onClick={() => setList(list === 'following' ? null : 'following')} aria-expanded={list === 'following'}><b>{data.following}</b> following</button>
        {!me && data.follows_me && !data.i_follow && <span className="muted small">Follows you</span>}
      </div>
      <ErrorLine msg={a.error} />
      {list && <FollowList id={id} kind={list} />}
    </div>
  )
}

function FollowList({ id, kind }: { id: string; kind: 'followers' | 'following' }) {
  const { data } = useRpc<FollowRow[]>('list_follows', { p_user: id, p_kind: kind }, [id, kind])
  if (!data) return <p className="muted small">Loading…</p>
  if (data.length === 0) return <p className="muted small">{kind === 'followers' ? 'No followers yet.' : 'Not following anyone yet.'}</p>
  return (
    <div className="follow-list">
      {data.map((m) => <a key={m.id} href={`#u-${m.id}`}><b>{m.display_name}</b> {m.college && <span className="muted small">{m.college}</span>}</a>)}
    </div>
  )
}
