import { useEffect, useSyncExternalStore, lazy, Suspense } from 'react'
import { CHALLENGES, bySlug, packsStore, loadPacks, slugDomain } from './content/challenges'
import { useRoute } from './lib/route'
import { roadway } from './lib/onboarding'
import { ErrorBoundary } from './components/ErrorBoundary'
import { progress, streak, useProgress } from './lib/store'
import { myPoints, rankOf, shieldsLeft } from './lib/rewards'
import { Flame, Toaster } from './components/ui'
import Home from './components/Home'
import Problems from './components/Problems'
import ChallengePage from './components/ChallengePage'
import { ProgressPage, PulsePage, TracksPage } from './components/Pages'
import { startSession, useSession } from './lib/backend'
import { syncProgress } from './lib/sync'
import { syncActivity, useActivityVersion } from './lib/activity'
import { loadCommunity, useCommunityVersion } from './lib/community'
import { AccountChip, DemoBanner, LoginPage } from './components/community/Auth'
import { ChatPage } from './components/community/Chat'
import type { ProfileTab } from './components/community/Profile'
import { useRpc } from './components/community/shared'
import { FieldPicker, FieldSwitch } from './components/Fields'
import { AlgoLabPage, AlgoPage } from './components/AlgoLab'
import { GuidesPage, GuidePage } from './components/Guide'
import { CareersPage, GlossaryPage, TermPage } from './components/Learn'
const ProjectsRoute = lazy(() => import('./components/Projects'))
const QuestsRoute = lazy(() => import('./components/Quests'))
// pages most visitors never open on a first visit load as their own chunks
const DashboardPage = lazy(() => import('./components/community/Dashboard').then((m) => ({ default: m.DashboardPage })))
const IdeasPage = lazy(() => import('./components/community/Ideas').then((m) => ({ default: m.IdeasPage })))
const IdeaPage = lazy(() => import('./components/community/Ideas').then((m) => ({ default: m.IdeaPage })))
const NewIdeaPage = lazy(() => import('./components/community/Ideas').then((m) => ({ default: m.NewIdeaPage })))
const ProfilePage = lazy(() => import('./components/community/Profile').then((m) => ({ default: m.ProfilePage })))
const LeaderboardPage = lazy(() => import('./components/community/Profile').then((m) => ({ default: m.LeaderboardPage })))
const PremiumConsole = lazy(() => import('./components/Premium').then((m) => ({ default: m.PremiumConsole })))
const PremiumGate = lazy(() => import('./components/Premium').then((m) => ({ default: m.PremiumGate })))
const RoadwayPage = lazy(() => import('./components/Roadway').then((m) => ({ default: m.RoadwayPage })))
const VerifyPage = lazy(() => import('./components/Achievements').then((m) => ({ default: m.VerifyPage })))
const CoursePage = lazy(() => import('./components/Course').then((m) => ({ default: m.CoursePage })))
const InterviewPage = lazy(() => import('./components/Interview').then((m) => ({ default: m.InterviewPage })))
import { DailyLabPage, LearnPage } from './components/Daily'
import { LegalLinks, LegalPage, PlansPage } from './components/Plans'

const NAV = [
  ['home', 'Today'],
  ['problems', 'Problems'],
  ['course', 'Course'],
  ['learn', 'Learn'],
  ['algo', 'Algo Lab'],
  ['ideas', 'Ideas'],
  ['chat', 'Chat'],
  ['leaderboard', 'Leaderboard'],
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
  useEffect(() => { startSession() }, [])
  useCommunityVersion() // re-render when published community challenges arrive
  useSyncExternalStore(packsStore.subscribe, packsStore.get) // re-render as challenge packs arrive
  useEffect(() => { loadCommunity() }, [session.me?.id])
  useEffect(() => { if (session.me) { syncProgress(); syncActivity() } }, [session.me])
  const av = useActivityVersion() // quest and project pages reopen with merged progress after a sync
  const pts = myPoints(p)
  // a missed day is covered by a streak shield when one is left
  useEffect(() => { progress.applyShields(shieldsLeft(progress.get())) }, [pts])
  const slug = route.startsWith('c-') ? route.slice(2) : ''
  useEffect(() => { if (slug) loadPacks([slugDomain(slug)]) }, [slug])
  useEffect(() => { roadway.visit(route) }, [route])
  const ch = slug ? bySlug(slug) : undefined
  const section = ch ? 'problems' : route.startsWith('idea') || route === 'new-idea' ? 'ideas' : route.startsWith('chat') ? 'chat' : /^me(-|$)/.test(route) ? 'me'
    : route.startsWith('quest') || route === 'premium' ? 'course'
    : route.startsWith('algo') ? 'algo' : /^(glossary|term-|guide|start|daily|track|pulse|careers|interview|project)/.test(route) ? 'learn' : route
  const num = (prefix: string) => Number(route.slice(prefix.length)) || undefined

  let view
  if (ch) view = <ChallengePage key={ch.slug} c={ch} />
  else if (route === 'problems') view = <Problems />
  else if (route === 'learn') view = <LearnPage />
  else if (route === 'algo') view = <AlgoLabPage />
  else if (route.startsWith('algo-')) view = <AlgoPage key={route} id={route.slice(5)} />
  else if (route === 'guides') view = <GuidesPage />
  else if (route.startsWith('guide-')) view = <GuidePage key={route} id={route.slice(6)} />
  else if (route === 'glossary') view = <GlossaryPage />
  else if (route.startsWith('term-')) view = <TermPage key={route} id={route.slice(5)} />
  else if (route === 'careers') view = <CareersPage />
  else if (route === 'interview') view = <InterviewPage />
  else if (route === 'projects' || route.startsWith('project-')) view = <Suspense fallback={<div className="wrap page-h"><p className="muted">Opening the project…</p></div>}><PremiumGate><ProjectsRoute key={route + av} id={route.startsWith('project-') ? route.slice(8) : undefined} /></PremiumGate></Suspense>
  else if (route === 'quests' || route.startsWith('quest-')) view = <Suspense fallback={<div className="wrap page-h"><p className="muted">Opening the quest…</p></div>}><PremiumGate><QuestsRoute key={route + av} id={route.startsWith('quest-') ? route.slice(6) : undefined} /></PremiumGate></Suspense>
  else if (route.startsWith('interview-')) view = <InterviewPage key={route} roleId={route.slice(10)} />
  else if (route === 'daily') view = <DailyLabPage />
  else if (/^daily-\d{4}-\d{2}-\d{2}$/.test(route)) view = <DailyLabPage key={route} date={route.slice(6)} />
  else if (route === 'premium') view = <PremiumConsole />
  else if (route === 'start') view = <RoadwayPage />
  else if (route === 'course') view = <CoursePage />
  else if (route.startsWith('verify-')) view = <VerifyPage key={route} token={route.slice(7)} />
  else if (route === 'plans' || route === 'pricing') view = <PlansPage />
  else if (route === 'about' || route === 'privacy' || route === 'terms' || route === 'refunds' || route === 'contact') view = <LegalPage key={route} kind={route} />
  else if (route === 'tracks') view = <TracksPage />
  else if (route.startsWith('track-')) view = <TracksPage key={route} focus={route.slice(6)} />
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
  else if (/^me(-(progress|rewards|edit))?$/.test(route)) view = <ProfilePage key="me" id="me" tab={(route.slice(3) || 'profile') as ProfileTab} />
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
            {NAV.map(([r, l]) => <a key={r} href={`#${r}`} aria-current={section === r ? 'page' : undefined}>{l}</a>)}
          </nav>
          <div className="me">
            {session.me && session.me.role !== 'student' && <a className={`btn small dash-btn ${section === 'dashboard' ? 'on' : ''}`} href="#dashboard" aria-current={section === 'dashboard' ? 'page' : undefined}>Dashboard</a>}
            <span className="pill" title="Day streak"><Flame />{streak(p.days, p.shielded)}</span>
            <a className={`pill pts rc-${rankOf(pts).rank.id}`} href={session.me ? '#me-rewards' : '#progress'} title={`${rankOf(pts).rank.name} rank: see rewards`}>{pts} pts</a>
            <AccountChip />
          </div>
        </div>
      </header>
      <DemoBanner />
      <Announcement />
      <main><ErrorBoundary resetKey={route}><Suspense fallback={<div className="wrap page-h"><p className="muted">Loading…</p></div>}>{view}</Suspense></ErrorBoundary></main>
      <footer className="foot">
        <div className="wrap">SkillDeck: {CHALLENGES.filter((c) => c.live).length} live challenges across cybersecurity, data science, DSA and cloud. <a href="#fields">Switch field</a>. Code runs in your browser; progress syncs to your account when you sign in. Practise attacks only on lab targets and systems you are authorised to test.<br /><LegalLinks /></div>
      </footer>
      <Toaster />
    </>
  )
}
