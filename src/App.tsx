import { CHALLENGES, bySlug } from './content/challenges'
import { useRoute } from './lib/route'
import { earned, streak, useProgress } from './lib/store'
import { Flame, Toaster } from './components/ui'
import Home from './components/Home'
import Problems from './components/Problems'
import ChallengePage from './components/ChallengePage'
import { ProgressPage, PulsePage, TracksPage } from './components/Pages'

const NAV = [
  ['home', 'Today'],
  ['problems', 'Problems'],
  ['tracks', 'Tracks'],
  ['pulse', 'Industry Pulse'],
  ['progress', 'My progress'],
]

export default function App() {
  const route = useRoute()
  const p = useProgress()
  const pts = Object.entries(p.solved).reduce((s, [slug, v]) => s + earned(bySlug(slug)?.points || 0, v.hints), 0)
  const slug = route.startsWith('c-') ? route.slice(2) : ''
  const ch = slug ? bySlug(slug) : undefined
  const section = ch ? 'problems' : route

  let view
  if (ch) view = <ChallengePage key={ch.slug} c={ch} />
  else if (route === 'problems') view = <Problems />
  else if (route === 'tracks') view = <TracksPage />
  else if (route === 'pulse') view = <PulsePage />
  else if (route === 'progress') view = <ProgressPage />
  else view = <Home />

  return (
    <>
      <header className="top">
        <div className="wrap">
          <a className="brand" href="#home" aria-label="CyberCode home">
            <svg width="30" height="30" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="7" fill="var(--cobalt)" /><path d="M9 11l-4 5 4 5M23 11l4 5-4 5M18 8l-4 16" stroke="#fff" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span>CyberCode</span>
          </a>
          <nav className="nav" aria-label="Main">
            {NAV.map(([r, l]) => <a key={r} href={`#${r}`} aria-current={section === r ? 'page' : undefined}>{l}</a>)}
          </nav>
          <div className="me">
            <span className="pill" title="Day streak"><Flame />{streak(p.days)}</span>
            <span className="pill pts" title="Points">{pts} pts</span>
          </div>
        </div>
      </header>
      <main>{view}</main>
      <footer className="foot">
        <div className="wrap">CyberCode prototype: {CHALLENGES.filter((c) => c.live).length} live challenges. Python runs in your browser for now; progress is saved on this device only. Practise attacks only on lab targets and systems you are authorised to test.</div>
      </footer>
      <Toaster />
    </>
  )
}
