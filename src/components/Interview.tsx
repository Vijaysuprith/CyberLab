import { useEffect, useMemo, useRef, useState } from 'react'
import { CAREERS, type Question, type Role } from '../content/careers'
import { useField } from '../lib/field'
import { QLinks } from './Learn'
import './learn.css'

// Interview mode: a short timed round of questions for one role, answered out loud or in notes,
// then checked against the model answer by the learner. Nothing here is a score or a grade.
// Notes stay in memory; only "questions to revisit" are kept, in this browser.

type Check = 'covered' | 'partly' | 'missed'
type Pace = 'relaxed' | 'interview'
interface Turn { q: Question; notes: string; check?: Check; usedMs: number; timedOut: boolean }

const MINUTES: Record<Question['level'], number> = { Easy: 2, Medium: 3, Hard: 4 }
const CHECKS: [Check, string][] = [['covered', 'I covered it'], ['partly', 'Partly'], ['missed', 'I missed it']]
const REVISIT_KEY = 'skilldeck.interview.revisit'

const allRoles = () => CAREERS.flatMap((f) => f.roles.map((r) => ({ ...r, field: f.field, fieldName: f.name })))
const roleById = (id: string) => allRoles().find((r) => r.id === id)

function loadRevisit(): Record<string, string[]> {
  try { return JSON.parse(localStorage.getItem(REVISIT_KEY) || '{}') || {} } catch { return {} }
}
function saveRevisit(v: Record<string, string[]>) {
  try { localStorage.setItem(REVISIT_KEY, JSON.stringify(v)) } catch { /* storage may be blocked */ }
}

const shuffle = <T,>(xs: T[]) => {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Picks n questions, easy to hard, putting questions the learner marked to revisit first. */
function pickQuestions(role: Role, n: number, revisit: string[] = []): Question[] {
  const due = shuffle(role.questions.filter((q) => revisit.includes(q.q)))
  const rest = role.questions.filter((q) => !revisit.includes(q.q))
  const byLevel = (l: Question['level']) => shuffle(rest.filter((q) => q.level === l))
  const pools = [byLevel('Easy'), byLevel('Medium'), byLevel('Hard')]
  const picked: Question[] = due.slice(0, Math.max(0, n - 1)) // always leave room for one fresh question
  // one from each level in turn, so a round climbs in difficulty
  for (let k = 0; picked.length < n && pools.some((p) => p.length); k++) {
    const pool = pools[k % 3]
    if (pool.length) picked.push(pool.shift()!)
  }
  const order = { Easy: 0, Medium: 1, Hard: 2 }
  return picked.slice(0, n).sort((a, b) => order[a.level] - order[b.level])
}

const fmt = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

export function InterviewPage({ roleId }: { roleId?: string }) {
  const role = roleId ? roleById(roleId) : undefined
  if (roleId && !role) return <Picker note="That role was not found. Pick one below." />
  return role ? <Round key={role.id} role={role} /> : <Picker />
}

function Picker({ note }: { note?: string }) {
  const field = useField()
  const revisit = useMemo(() => loadRevisit(), [])
  const fields = [...CAREERS].sort((a, b) => (a.field === field ? -1 : b.field === field ? 1 : 0))
  return (
    <div className="wrap iv">
      <div className="page-h">
        <h1>Interview mode</h1>
        <p>A short timed round for one role. Answer each question out loud, as you would in a real interview, or jot notes.
          Then compare with the model answer and decide for yourself how it went. Nothing is scored or saved to your profile.</p>
      </div>
      {note && <p className="iv-note">{note}</p>}
      {fields.map((f) => (
        <section key={f.field} className="iv-field">
          <h2>{f.name}</h2>
          <div className="iv-roles">
            {f.roles.map((r) => {
              const due = (revisit[r.id] ?? []).filter((q) => r.questions.some((x) => x.q === q)).length
              return (
                <a key={r.id} className="iv-role" href={`#interview-${r.id}`}>
                  <b>{r.title}</b>
                  <span className="muted">{r.questions.length} questions in the bank</span>
                  {due > 0 && <span className="iv-due">{due} to revisit</span>}
                </a>
              )
            })}
          </div>
        </section>
      ))}
      <p className="muted iv-foot">Questions come from the <a href="#careers">Careers</a> page, where you can read every model answer at your own pace.</p>
    </div>
  )
}

function Round({ role }: { role: Role }) {
  const [size, setSize] = useState(3)
  const [pace, setPace] = useState<Pace>('interview')
  const [turns, setTurns] = useState<Turn[] | null>(null)
  const [i, setI] = useState(0)
  const [shown, setShown] = useState(false)

  const start = () => {
    const qs = pickQuestions(role, size, loadRevisit()[role.id])
    setTurns(qs.map((q) => ({ q, notes: '', usedMs: 0, timedOut: false })))
    setI(0)
    setShown(false)
  }
  const update = (k: number, patch: Partial<Turn>) => setTurns((t) => t && t.map((x, j) => (j === k ? { ...x, ...patch } : x)))

  if (!turns) {
    return (
      <div className="wrap iv">
        <p className="iv-back"><a href="#interview">All roles</a></p>
        <div className="page-h">
          <h1>{role.title}</h1>
          <p>{role.day}</p>
        </div>
        <div className="card-form iv-setup">
          <h2>Set up your round</h2>
          <label>How many questions</label>
          <div className="seg" role="group" aria-label="How many questions">
            {[3, 5].map((n) => <button key={n} aria-pressed={size === n} onClick={() => setSize(n)}>{n}</button>)}
          </div>
          <label>Pace</label>
          <div className="seg" role="group" aria-label="Pace">
            <button aria-pressed={pace === 'interview'} onClick={() => setPace('interview')}>Timed</button>
            <button aria-pressed={pace === 'relaxed'} onClick={() => setPace('relaxed')}>No timer</button>
          </div>
          <p className="muted small">
            {pace === 'interview'
              ? `Timed: ${MINUTES.Easy} min for easy, ${MINUTES.Medium} for medium and ${MINUTES.Hard} for hard questions, roughly how long a good spoken answer takes. When time is up the model answer opens.`
              : 'No timer: take as long as you like on each question.'}
          </p>
          <p className="muted small">Tip: say your answer out loud. Explaining clearly under a little pressure is the skill interviews test.</p>
          <div><button className="btn primary" onClick={start}>Start the round</button></div>
        </div>
      </div>
    )
  }

  if (i >= turns.length) return <Summary role={role} turns={turns} onAgain={() => { setTurns(null) }} />

  const t = turns[i]
  return (
    <div className="wrap iv">
      <div className="iv-bar">
        <span className="muted">{role.title} · question {i + 1} of {turns.length}</span>
        <ol className="iv-dots" aria-hidden="true">{turns.map((_, k) => <li key={k} className={k < i ? 'done' : k === i ? 'now' : ''} />)}</ol>
      </div>
      <Asked
        key={i}
        turn={t}
        timed={pace === 'interview'}
        shown={shown}
        onReveal={(usedMs, timedOut) => { update(i, { usedMs, timedOut }); setShown(true) }}
        onNotes={(notes) => update(i, { notes })}
        onCheck={(check) => update(i, { check })}
        onNext={() => { setShown(false); setI(i + 1) }}
        last={i === turns.length - 1}
      />
    </div>
  )
}

function Asked({ turn, timed, shown, onReveal, onNotes, onCheck, onNext, last }: {
  turn: Turn; timed: boolean; shown: boolean; last: boolean
  onReveal: (usedMs: number, timedOut: boolean) => void; onNotes: (s: string) => void; onCheck: (c: Check) => void; onNext: () => void
}) {
  const limit = MINUTES[turn.q.level] * 60_000
  const [startedAt] = useState(() => Date.now())
  const [now, setNow] = useState(startedAt)
  const answerRef = useRef<HTMLDivElement>(null)
  const left = limit - (now - startedAt)

  useEffect(() => {
    if (shown || !timed) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [shown, timed])
  useEffect(() => {
    if (timed && !shown && left <= 0) onReveal(limit, true)
  }, [timed, shown, left, limit, onReveal])
  useEffect(() => { if (shown) answerRef.current?.focus() }, [shown])

  const low = timed && left < 30_000
  return (
    <article className="iv-q">
      <div className="iv-qhead">
        <span className={`tag lvl-${turn.q.level}`}>{turn.q.level}</span>
        {timed && !shown && <span className={`iv-clock ${low ? 'low' : ''}`} role="timer" aria-live="off">{fmt(left)}</span>}
        {shown && turn.timedOut && <span className="muted small">Time was up</span>}
      </div>
      <h2>{turn.q.q}</h2>
      <label htmlFor="iv-notes" className="muted small">Your notes (optional, not saved)</label>
      <textarea id="iv-notes" rows={5} value={turn.notes} onChange={(e) => onNotes(e.target.value)}
        placeholder="Key points you would say: definitions, an example, a trade-off…" readOnly={shown} />
      {!shown ? (
        <div className="iv-actions">
          <button className="btn primary" onClick={() => onReveal(Date.now() - startedAt, false)}>I'm done, show the model answer</button>
        </div>
      ) : (
        <div className="iv-answer" ref={answerRef} tabIndex={-1}>
          <h3>Model answer</h3>
          <p>{turn.q.a}</p>
          <QLinks q={turn.q} />
          <p className="iv-ask">Compared with the model answer, how did yours go?</p>
          <div className="seg iv-check" role="group" aria-label="How did your answer compare">
            {CHECKS.map(([c, l]) => <button key={c} aria-pressed={turn.check === c} onClick={() => onCheck(c)}>{l}</button>)}
          </div>
          <div className="iv-actions">
            <button className="btn primary" disabled={!turn.check} onClick={onNext}>{last ? 'See the round' : 'Next question'}</button>
            {!turn.check && <span className="muted small">Pick one to continue.</span>}
          </div>
        </div>
      )}
    </article>
  )
}

function Summary({ role, turns, onAgain }: { role: Role; turns: Turn[]; onAgain: () => void }) {
  // remember what to revisit: missed or partly answered questions come back first next time
  useEffect(() => {
    const all = loadRevisit()
    const keep = new Set(all[role.id] ?? [])
    for (const t of turns) {
      if (t.check === 'covered') keep.delete(t.q.q)
      else keep.add(t.q.q)
    }
    all[role.id] = [...keep]
    saveRevisit(all)
  }, [role.id, turns])

  const n = (c: Check) => turns.filter((t) => t.check === c).length
  const toRevisit = n('partly') + n('missed')
  return (
    <div className="wrap iv">
      <p className="iv-back"><a href="#interview">All roles</a></p>
      <div className="page-h">
        <h1>Round done: {role.title}</h1>
        <p>{toRevisit === 0
          ? 'You felt you covered every question. Try a longer round, or another role.'
          : `${toRevisit} question${toRevisit > 1 ? 's' : ''} to revisit. They will come up first the next time you practise this role, until you mark them covered.`}</p>
      </div>
      <ol className="iv-review">
        {turns.map((t) => (
          <li key={t.q.q} className={`iv-r ${t.check}`}>
            <div className="iv-rhead">
              <span className={`tag lvl-${t.q.level}`}>{t.q.level}</span>
              <span className="iv-mark">{CHECKS.find(([c]) => c === t.check)?.[1]}</span>
              <span className="muted small">{fmt(t.usedMs)}{t.timedOut ? ', time up' : ''}</span>
            </div>
            <h3>{t.q.q}</h3>
            {t.notes.trim() && <><h4>Your notes</h4><p className="iv-notes">{t.notes}</p></>}
            <h4>Model answer</h4>
            <p>{t.q.a}</p>
            <QLinks q={t.q} />
          </li>
        ))}
      </ol>
      <div className="iv-actions">
        <button className="btn primary" onClick={onAgain}>Another round</button>
        <a className="btn" href="#interview">Pick another role</a>
        <a className="btn" href={`#careers`}>Read every {role.title} question</a>
      </div>
    </div>
  )
}
