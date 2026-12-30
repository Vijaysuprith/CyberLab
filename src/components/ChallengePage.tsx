import { lazy, Suspense, useState } from 'react'
import type { Challenge } from '../content/challenges'
import { progress, useProgress } from '../lib/store'
import { DIAGRAMS } from './Diagrams'
import { ChTags, Lock } from './ui'
import { useCodeFiles } from '../lib/codeFiles'
import LabWorkspace from './LabWorkspace'
import Investigate from './Investigate'
import Evidence from './Evidence'
import { ReviewsTab } from './community/Reviews'
import { SolutionsTab } from './community/Solutions'
import { openChallengeChat } from './community/Chat'
import { useSession } from '../lib/backend'
import { go } from '../lib/route'
import { KeyTerms } from './Learn'
import { visualById } from './AlgoLab'
import { useRpc } from './community/shared'
import { HINT_PASS_EVERY, passesLeft } from '../lib/rewards'

// the code editor (CodeMirror) is the biggest piece of the page, so it loads as its own chunk
const CodeWorkspaceLazy = lazy(() => import('./CodeWorkspace'))
const CodeWorkspace = (p: { c: Challenge; onSolved: () => void }) => (
  <Suspense fallback={<div className="wbar"><span className="muted small">Loading the code editor…</span></div>}><CodeWorkspaceLazy {...p} /></Suspense>
)

type Tab = 'learn' | 'task' | 'hints' | 'flip' | 'industry' | 'editorial' | 'solutions' | 'reviews'
const TABS: [Tab, string][] = [
  ['learn', 'Learn'],
  ['task', 'Task'],
  ['hints', 'Hints'],
  ['flip', 'Flip side'],
  ['industry', 'In industry'],
  ['editorial', 'Editorial'],
  ['solutions', 'Solutions'],
  ['reviews', 'Reviews'],
]

/** preview: the editor's read-only view of a draft (no workspace, community tabs or progress) */
export default function ChallengePage({ c, preview = false }: { c: Challenge; preview?: boolean }) {
  const [tab, setTab] = useState<Tab>('learn')
  // On narrow screens the lesson and the workspace are two panes; only one shows at a time (CSS below 980px).
  const [pane, setPane] = useState<'lesson' | 'code'>('lesson')
  const toCode = () => { setPane('code'); window.scrollTo({ top: 0 }) }
  const solvedTo = () => { setTab('editorial'); setPane('lesson') }
  const workLabel = c.kind === 'investigate' ? 'Investigate' : c.kind === 'lab' ? 'Lab' : 'Code'
  const p = useProgress()
  const solved = preview || !!p.solved[c.slug]
  const session = useSession()
  const discuss = () => (session.me ? openChallengeChat(c.slug, c.title) : go('login'))

  if (!c.live) {
    return (
      <div className="wrap">
        <div className="ch-head"><a className="back" href="#problems">Problems</a><h1>{c.title}</h1><ChTags c={c} /></div>
        <div className="empty" style={{ margin: '24px 0 60px' }}>This challenge is being written. It joins the {c.track} track soon; try a live one from <a href="#problems">Problems</a> meanwhile.</div>
      </div>
    )
  }

  const Fig = c.hood?.diagram ? DIAGRAMS[c.hood.diagram] : null
  return (
    <>
      <div className="ch-head">
        {!preview && <a className="back" href="#problems">Problems</a>}
        <h1>{c.title}</h1>
        <div className="head-row"><ChTags c={c} />{!preview && <button className="btn small" onClick={discuss}>Discuss with others</button>}</div>
        {c.community && <p className="muted small community-by">Community challenge written by <a href={`#u-${c.community.authorId}`}>{c.community.author}</a>{c.community.credit ? `, from an idea by ${c.community.credit}` : ''}.</p>}
      </div>
      {!preview && (
        <div className="pane-switch seg" role="group" aria-label="Show">
          <button aria-pressed={pane === 'lesson'} onClick={() => setPane('lesson')}>Lesson</button>
          <button aria-pressed={pane === 'code'} onClick={toCode}>{workLabel}</button>
        </div>
      )}
      <div className={`bench ${preview ? 'preview' : ''} pane-${pane}`}>
        <section className="learn" aria-label="Lesson">
          <div className="tabs" role="tablist">
            {TABS.filter(([k]) => !preview || (k !== 'solutions' && k !== 'reviews')).map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>
                {k === 'flip' && c.domain !== 'cyber' ? 'Pitfalls' : l}{k === 'editorial' && !solved && <Lock />}
              </button>
            ))}
          </div>
          <div className="prose" role="tabpanel">
            {tab === 'learn' && (
              <>
                <h2>What it is and why it matters</h2>
                {c.lesson?.map((t, i) => <p key={i}>{t}</p>)}
                {c.hood && (
                  <>
                    <h3>Under the hood</h3>
                    {Fig && <figure className="fig" style={{ margin: '8px 0 14px' }}><Fig /></figure>}
                    {c.hood.text.map((t, i) => <p key={i}>{t}</p>)}
                  </>
                )}
                {c.visual && visualById(c.visual) && (
                  <div className="see-it"><span><b>See it animated:</b> step through {visualById(c.visual)!.title.toLowerCase()} in the Algorithm Lab.</span><a className="btn small" href={`#algo-${c.visual}`}>Open the visualiser</a></div>
                )}
                <KeyTerms text={[c.summary, ...(c.lesson ?? []), ...(c.hood?.text ?? [])]} />
                <p><button className="btn small" onClick={() => setTab('task')}>Read the task</button></p>
              </>
            )}
            {tab === 'task' && c.task && (
              <>
                <h2>Task</h2>
                {c.task.statement.map((t, i) => <p key={i}>{t}</p>)}
                {c.task.example && (<><h3>Example</h3><pre>{c.task.example}</pre></>)}
                <h3>Rules</h3>
                <ul>{c.task.rules.map((r) => <li key={r}>{r}</li>)}</ul>
                {!preview && <p className="only-narrow"><button className="btn small primary" onClick={toCode}>Start: open the {workLabel.toLowerCase()} pane</button></p>}
              </>
            )}
            {tab === 'hints' && <Hints c={c} solved={solved} />}
            {tab === 'flip' && c.flip && (
              <>
                <h2>{c.flip.title}</h2>
                <ul>{c.flip.points.map((x) => <li key={x}>{x}</li>)}</ul>
              </>
            )}
            {tab === 'industry' && c.industry && (
              <>
                <h2>In industry today</h2>
                {c.attack && <p><b>MITRE ATT&CK:</b> <a href={c.attack.url} target="_blank" rel="noreferrer">{c.attack.label}</a>{c.owasp && <><br /><b>OWASP:</b> {c.owasp}</>}</p>}
                {c.industry.incidents.map((x) => (
                  <div key={x.name}>
                    <h3>{x.name}, {x.year}</h3>
                    <p>{x.text} {x.url && <a href={x.url} target="_blank" rel="noreferrer">Source</a>}</p>
                  </div>
                ))}
                {c.industry.incidents.length === 0 && !c.attack && <p className="muted">Where you will meet this at work, and the tools teams use for it.</p>}
                <h3>Tools teams use</h3>
                <div className="chips">{c.industry.tools.map((t) => <span key={t}>{t}</span>)}</div>
                <h3>Read more</h3>
                <div className="refs">{c.industry.refs.map((r) => <a key={r.url} href={r.url} target="_blank" rel="noreferrer">{r.label}</a>)}</div>
              </>
            )}
            {tab === 'reviews' && <ReviewsTab slug={c.slug} />}
            {tab === 'solutions' && <SolutionsTab slug={c.slug} solvedLocally={solved} />}
            {tab === 'editorial' &&
              (solved ? (
                <>
                  <h2>Editorial</h2>
                  {c.editorial?.map((t, i) => <p key={i}>{t}</p>)}
                  <BuiltSolution slug={c.slug} />
                  {c.community && !preview && <CommunitySolution slug={c.slug} />}
                </>
              ) : (
                <div className="locked"><Lock /><b>Solve the challenge to unlock the editorial.</b><span>It walks through the model solution and the mistakes most people make.</span></div>
              ))}
          </div>
        </section>
        {!preview && <section className="work" aria-label="Workspace">
          {(c.kind === 'code' || c.kind === 'patch') && <CodeWorkspace c={c} onSolved={solvedTo} />}
          {c.kind === 'lab' && c.lab && <><LabTarget text={c.lab.target} /><CodeWorkspace c={c} onSolved={solvedTo} /></>}
          {c.kind === 'lab' && !c.lab && <LabWorkspace c={c} onSolved={solvedTo} />}
          {c.kind === 'investigate' && c.evidence && <Evidence c={c} onSolved={solvedTo} />}
          {c.kind === 'investigate' && !c.evidence && <Investigate c={c} onSolved={solvedTo} />}
        </section>}
      </div>
    </>
  )
}

/** a community lab's simulated target: it lives in the tests and runs only in this browser */
function LabTarget({ text }: { text: string[] }) {
  return (
    <div className="lab-target">
      <b>Lab target</b> <span className="muted small">simulated in Python, in this page only</span>
      {text.map((t, i) => <p key={i}>{t}</p>)}
    </div>
  )
}

function Hints({ c, solved }: { c: Challenge; solved: boolean }) {
  const p = useProgress()
  const used = solved ? 3 : (p.hints[c.slug] || 0) + (p.passHints?.[c.slug] || 0)
  const passes = passesLeft(p)
  const names = ['Nudge', 'Approach', 'Near-solution']
  return (
    <>
      <h2>Hints</h2>
      <p className="muted">Each hint you open before solving takes 15% off this challenge's points. A hint pass opens one for free{passes > 0 ? `: you have ${passes}.` : `; you earn one every ${HINT_PASS_EVERY} points.`}</p>
      {c.hints?.map((h, i) => {
        const open = i < used
        const canOpen = i === used && !solved
        return (
          <div className="hint" key={i}>
            <div className="hint-h">
              <button
                onClick={() => canOpen && progress.useHint(c.slug, i + 1)}
                disabled={!open && !canOpen}
                aria-expanded={open}
              >
                <span>{names[i]}</span>
                <span className="muted">{open ? 'Shown' : canOpen ? 'Show (−15%)' : 'Open the previous hint first'}</span>
              </button>
              {canOpen && passes > 0 && <button className="pass-btn" onClick={() => progress.usePass(c.slug)} title="Open this hint without losing points">Use a hint pass <b>{passes}</b></button>}
            </div>
            {open && <div>{h}</div>}
          </div>
        )
      })}
    </>
  )
}

// community challenges keep their solution on the server until you have solved them (migration 0009)
function CommunitySolution({ slug }: { slug: string }) {
  const s = useSession()
  const { data } = useRpc<string | null>('community_solution', { p_slug: slug }, [s.me?.id])
  if (!s.me) return <p className="muted small">Sign in to see the author's reference solution.</p>
  return data ? <><h3>Reference solution</h3><pre>{data}</pre></> : null
}

function BuiltSolution({ slug }: { slug: string }) {
  const f = useCodeFiles(slug, ['solution'])
  if (!f) return <p className="muted small">Loading the reference solution…</p>
  return f.solution ? <><h3>Reference solution</h3><pre>{f.solution}</pre></> : null
}
