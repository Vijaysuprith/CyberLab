import { useEffect } from 'react'
import { CHALLENGES, bySlug } from './content/challenges'
import { useRoute } from './lib/route'
import { earned, streak, useProgress } from './lib/store'
import { Flame, Toaster } from './components/ui'
import Home from './components/Home'
import Problems from './components/Problems'
import ChallengePage from './components/ChallengePage'
import { ProgressPage, PulsePage, TracksPage } from './components/Pages'
import { startSession, useSession } from './lib/backend'
import { syncProgress } from './lib/sync'
import { AccountChip, DemoBanner, LoginPage } from './components/community/Auth'
import { IdeaPage, IdeasPage, NewIdeaPage } from './components/community/Ideas'
import { ChatPage } from './components/community/Chat'
import { DashboardPage } from './components/community/Dashboard'
import { LeaderboardPage, ProfilePage } from './components/community/Profile'
import { useRpc } from './components/community/shared'
import { FieldPicker, FieldSwitch } from './components/Fields'
import { useField } from './lib/field'

const NAV = [
  ['home', 'Today'],
  ['problems', 'Problems'],
  ['ideas', 'Ideas'],
  ['chat', 'Chat'],
  ['leaderboard', 'Leaderboard'],
  ['tracks', 'Tracks'],
  ['pulse', 'Industry Pulse'],
]

function Announcement() {
  const s = useSession()
  const { data } = useRpc<{ announcement?: string }>('get_settings', {}, [s.me?.id])
  if (!s.me || !data?.announcement) return null
  return <div className="announce" role="status"><div className="wrap">{data.announcement}</div></div>
}

export default function App() {
  const route = useRoute()
  const p = useProgress()
  const session = useSession()
  const field = useField()
  useEffect(() => { startSession() }, [])
  useEffect(() => { if (session.me) syncProgress() }, [session.me])
  const pts = Object.entries(p.solved).reduce((s, [slug, v]) => s + earned(bySlug(slug)?.points || 0, v.hints), 0)
  const slug = route.startsWith('c-') ? route.slice(2) : ''
  const ch = slug ? bySlug(slug) : undefined
  const section = ch ? 'problems' : route.startsWith('idea') || route === 'new-idea' ? 'ideas' : route.startsWith('chat') ? 'chat' : route
  const num = (prefix: string) => Number(route.slice(prefix.length)) || undefined

  let view
  if (ch) view = <ChallengePage key={ch.slug} c={ch} />
  else if (route === 'problems') view = <Problems />
  else if (route === 'tracks') view = <TracksPage />
  else if (route === 'pulse') view = <PulsePage />
  else if (route === 'progress') view = <ProgressPage />
  else if (route === 'login') view = <LoginPage />
  else if (route === 'dashboard') view = <DashboardPage />
  else if (route === 'ideas') view = <IdeasPage />
  else if (route === 'new-idea') view = <NewIdeaPage />
  else if (route.startsWith('idea-') && num('idea-')) view = <IdeaPage key={route} id={num('idea-')!} />
  else if (route === 'chat' || route.startsWith('chat-')) view = <ChatPage id={num('chat-')} />
  else if (route === 'leaderboard') view = <LeaderboardPage />
  else if (route === 'fields') view = <FieldPicker />
  else if (/^u-[0-9a-f-]{36}$/.test(route)) view = <ProfilePage key={route} id={route.slice(2)} />
  else view = <Home />

  return (
    <>
      <header className="top">
        <div className="wrap">
          <a className="brand" href="#home" aria-label="SkillDeck home">
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="var(--cobalt)" /><path d="M9 11l-4 5 4 5M23 11l4 5-4 5M18 8l-4 16" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span>SkillDeck</span>
          </a>
          <FieldSwitch />
          <nav className="nav" aria-label="Main">
            {NAV.filter(([r]) => r !== 'pulse' || field === 'cyber').map(([r, l]) => <a key={r} href={`#${r}`} aria-current={section === r ? 'page' : undefined}>{l}</a>)}
            {session.me && <a href="#dashboard" aria-current={section === 'dashboard' ? 'page' : undefined}>Dashboard</a>}
          </nav>
          <div className="me">
            <span className="pill" title="Day streak"><Flame />{streak(p.days)}</span>
            <span className="pill pts" title="Points">{pts} pts</span>
            <AccountChip />
          </div>
        </div>
      </header>
      <DemoBanner />
      <Announcement />
      <main>{view}</main>
      <footer className="foot">
        <div className="wrap">SkillDeck: {CHALLENGES.filter((c) => c.live).length} live challenges across cybersecurity and data science. <a href="#fields">Switch field</a>. Code runs in your browser; progress syncs to your account when you sign in. Practise attacks only on lab targets and systems you are authorised to test.</div>
      </footer>
      <Toaster />
    </>
  )
}
