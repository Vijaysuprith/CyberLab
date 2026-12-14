import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { Project, ProjectCategory, Ticket } from '../content/projects/types'
import { CATALOG, loadProject } from '../content/projects/catalog'
import { complete, run, type Ctx } from '../lib/shell'
import { useSession } from '../lib/backend'
import './projects.css'

// Industry Projects: a job worked like a real shift. Premium, free while in beta for anyone signed in.
// The terminal is a read-only simulation over the project's own files (src/lib/shell.ts): no network, no real hosts.

interface Saved { solved: Record<string, string>; hints: Record<string, number>; startedAt?: number; doneAt?: number }
const KEY = (id: string) => `skilldeck.project.${id}`
function load(id: string): Saved {
  try { const v = JSON.parse(localStorage.getItem(KEY(id)) || 'null'); if (v && v.solved) return v } catch { /* ignore */ }
  return { solved: {}, hints: {} }
}
function save(id: string, s: Saved) { try { localStorage.setItem(KEY(id), JSON.stringify(s)) } catch { /* storage may be blocked */ } }

const norm = (s: string) => s.trim().toLowerCase().replace(/^["'`]+|["'`.]+$/g, '').replace(/\/+$/, '')
const Premium = () => <span className="pj-premium" title="Part of the planned Pro plan. Free for everyone signed in while SkillDeck is in beta.">Premium · free in beta</span>

export default function ProjectsRoute({ id }: { id?: string }) {
  const [state, setState] = useState<{ id: string; p?: Project; failed?: boolean } | null>(null)
  useEffect(() => {
    if (!id) return
    const job = loadProject(id)
    if (!job) { setState({ id, failed: true }); return }
    let live = true
    job.then((p) => { if (live) setState({ id, p }) }, () => { if (live) setState({ id, failed: true }) })
    return () => { live = false }
  }, [id])
  if (!id) return <ProjectList />
  if (!CATALOG.some((m) => m.id === id)) return <ProjectList note="That project was not found." />
  if (state?.id === id && state.failed) return <ProjectList note="That project could not be loaded. Check your connection and try again." />
  if (state?.id !== id || !state.p) return <div className="wrap page-h"><p className="muted">Opening the project…</p></div>
  return <ProjectPage key={state.p.id} p={state.p} />
}

const SHELVES: { id: ProjectCategory; label: string; blurb: string }[] = [
  { id: 'network', label: 'Network lab', blurb: 'Firewalls, traffic, Wi-Fi and outages: read the network like an engineer.' },
  { id: 'attack', label: 'Attack (authorised tests)', blurb: 'Scoped penetration tests against sandboxed lab hosts, written up as a pentest report.' },
  { id: 'defence', label: 'Defence (blue team)', blurb: 'Alerts, phishing, ransomware and patching: detect, decide and contain.' },
  { id: 'forensics', label: 'Digital forensics', blurb: 'Case files with disk, memory and device evidence: prove what happened, with a clean chain of custody.' },
]
const SHELF_KEY = 'skilldeck.projects.shelf'

function ProjectList({ note }: { note?: string }) {
  const [shelf, setShelf] = useState<ProjectCategory | 'all'>(() => {
    try { const v = localStorage.getItem(SHELF_KEY); if (v && (v === 'all' || SHELVES.some((x) => x.id === v))) return v as ProjectCategory | 'all' } catch { /* ignore */ }
    return 'all'
  })
  const pickShelf = (v: ProjectCategory | 'all') => { setShelf(v); try { localStorage.setItem(SHELF_KEY, v) } catch { /* ignore */ } }
  const shelves = SHELVES.filter((x) => shelf === 'all' || x.id === shelf)
  return (
    <div className="wrap pj-list">
      <div className="page-h">
        <h1>Industry Projects <Premium /></h1>
        <p>Work a real job scenario end to end: a company, a team lead, a ticket queue and a terminal with the evidence. Each answer unlocks the next ticket, and you finish with a report built from your own findings.
          Everything runs in a sandbox in your browser; the companies, people and addresses are invented, and the lab tools only reach the lab's own hosts.</p>
      </div>
      {note && <p className="iv-note">{note}</p>}
      <div className="pj-shelves" role="group" aria-label="Show projects for">
        <button className={shelf === 'all' ? 'on' : ''} aria-pressed={shelf === 'all'} onClick={() => pickShelf('all')}>All ({CATALOG.length})</button>
        {SHELVES.map((x) => {
          const n = CATALOG.filter((p) => p.category === x.id).length
          return <button key={x.id} className={shelf === x.id ? 'on' : ''} aria-pressed={shelf === x.id} onClick={() => pickShelf(x.id)}>{x.label} ({n})</button>
        })}
      </div>
      {shelves.map((x) => {
        const list = CATALOG.filter((p) => p.category === x.id)
        if (!list.length) return null
        return (
          <section key={x.id} className="pj-shelf">
            <h2>{x.label}</h2>
            <p className="muted">{x.blurb}</p>
            <div className="pj-cards">
              {list.map((p) => {
                const s = load(p.id)
                const n = Object.keys(s.solved).length
                return (
                  <a key={p.id} className={`pj-card cat-${p.category}`} href={`#project-${p.id}`}>
                    <span className="pj-role">{p.role} · {p.company}</span>
                    <b>{p.title}</b>
                    <span className="muted">{p.summary}</span>
                    <span className="pj-meta">{p.tickets} tickets · about {p.minutes} min{n > 0 && ` · ${n === p.tickets ? 'finished' : `${n} done`}`}</span>
                  </a>
                )
              })}
            </div>
          </section>
        )
      })}
      <div className="pj-cards pj-more">
        <div className="pj-card soon">
          <span className="pj-role">Coming next</span>
          <b>Data science and developer projects</b>
          <span className="muted">Vote for the roles you want on the <a href="#plans">Plans page</a>; the most wanted get built first.</span>
        </div>
      </div>
    </div>
  )
}

/** Where and why this work happens in real companies. */
function WhereWhy({ p }: { p: Project }) {
  return (
    <div className="pj-where">
      <p><b>Who does this:</b> {p.where.who}</p>
      <p><b>When:</b> {p.where.when}</p>
      <p><b>Why it matters:</b></p>
      <ul>{p.where.why.map((w) => <li key={w}>{w}</li>)}</ul>
    </div>
  )
}

function Scope({ p }: { p: Project }) {
  if (!p.scope?.length) return null
  return (
    <div className="pj-scope">
      <p><b>Scope and rules of engagement</b> (signed by the client before any testing):</p>
      <ul>{p.scope.map((x) => <li key={x}>{x}</li>)}</ul>
    </div>
  )
}

function ProjectPage({ p }: { p: Project }) {
  const session = useSession()
  const [saved, setSaved] = useState<Saved>(() => load(p.id))
  const [open, setOpen] = useState<string | null>(null)
  const update = (f: (s: Saved) => Saved) => setSaved((s) => { const n = f(s); save(p.id, n); return n })

  const current = p.tickets.find((t) => !saved.solved[t.id])
  const done = !current
  const shown = p.tickets.find((t) => t.id === open) ?? current ?? p.tickets[p.tickets.length - 1]

  if (session.status === 'idle' || session.status === 'loading') return <div className="wrap page-h"><p className="muted">Loading your account…</p></div>
  if (!session.me) {
    return (
      <div className="wrap pj-gate">
        <p className="iv-back"><a href="#projects">All projects</a></p>
        <div className="page-h"><h1>{p.title} <Premium /></h1><p>{p.summary}</p></div>
        {p.brief.map((b) => <p key={b} className="pj-brief-p">{b}</p>)}
        <Scope p={p} />
        <h2 className="pj-h2">Where and why this is done</h2>
        <WhereWhy p={p} />
        <div className="gate">
          <h2>Sign in to start the shift</h2>
          <p>Industry Projects are part of the planned Pro plan. While SkillDeck is in beta they are free for everyone with an account.</p>
          <a className="btn primary" href="#login">Sign in or create an account</a>
        </div>
      </div>
    )
  }

  return (
    <div className="pj">
      <header className="pj-top">
        <div className="pj-top-in">
          <a href="#projects" className="pj-back" aria-label="All projects">←</a>
          <div>
            <div className="pj-co">{p.company} · {p.role} <Premium /></div>
            <h1>{p.title}</h1>
          </div>
          <div className="pj-progress" aria-label={`${Object.keys(saved.solved).length} of ${p.tickets.length} tickets done`}>
            {p.tickets.map((t) => <span key={t.id} className={saved.solved[t.id] ? 'done' : t === current ? 'now' : ''} />)}
          </div>
        </div>
      </header>
      <div className="pj-body">
        <section className="pj-side" aria-label="Tickets">
          <details className="pj-brief" open={Object.keys(saved.solved).length === 0}>
            <summary>Brief</summary>
            {p.brief.map((b) => <p key={b}>{b}</p>)}
            <Scope p={p} />
            <p className="muted small">Team: {p.team.map((m) => `${m.name} (${m.role})`).join(', ')}. You are signed in as <code>{p.user}</code> on <code>{p.host}</code>.</p>
          </details>
          <details className="pj-brief">
            <summary>Where and why this is done in industry</summary>
            <WhereWhy p={p} />
          </details>
          <ol className="pj-queue">
            {p.tickets.map((t) => {
              const solved = !!saved.solved[t.id]
              const locked = !solved && t !== current
              return (
                <li key={t.id}>
                  <button className={`pj-qitem ${shown === t ? 'on' : ''}`} disabled={locked} onClick={() => setOpen(t.id)}>
                    <span className="pj-tid">{t.id}</span>
                    <span className="pj-ttl">{locked ? 'Locked: finish the ticket above' : t.title}</span>
                    <span className={`pj-st ${solved ? 'ok' : locked ? '' : 'open'}`}>{solved ? 'Done' : locked ? '' : 'Open'}</span>
                  </button>
                </li>
              )
            })}
          </ol>
          {done && !open ? <Report p={p} saved={saved} onReset={() => { update(() => ({ solved: {}, hints: {} })); setOpen(null) }} />
            : shown && <TicketView key={shown.id} t={shown} solvedWith={saved.solved[shown.id]}
              hints={saved.hints[shown.id] ?? 0}
              onHint={() => update((s) => ({ ...s, hints: { ...s.hints, [shown.id]: (s.hints[shown.id] ?? 0) + 1 } }))}
              onSolve={(ans) => { update((s) => ({ ...s, solved: { ...s.solved, [shown.id]: ans }, startedAt: s.startedAt ?? Date.now(), doneAt: Object.keys(s.solved).length + 1 === p.tickets.length ? Date.now() : s.doneAt })); setOpen(shown.id) }}
              onNext={() => setOpen(null)}
              next={done ? `See the ${p.reportName.toLowerCase()}` : 'Next ticket'} />}
        </section>
        <section className="pj-term-wrap" aria-label="Terminal">
          <Terminal p={p} />
        </section>
      </div>
    </div>
  )
}

function TicketView({ t, solvedWith, hints, onHint, onSolve, onNext, next }: {
  t: Ticket; solvedWith?: string; hints: number; onHint: () => void; onSolve: (a: string) => void; onNext: () => void; next: string
}) {
  const [val, setVal] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)
  const [pick, setPick] = useState<number | null>(null)
  const solved = solvedWith !== undefined

  const submit = () => {
    if (t.answer.kind !== 'text') return
    const a = norm(val)
    if (!a) return
    const hit = t.answer.accept.find((x) => norm(x) === a)
    if (hit) { onSolve(t.answer.accept[0] === hit || norm(t.answer.accept[0]) === norm(hit) ? t.answer.accept[0] : hit); return }
    const near = t.answer.near?.find((n) => norm(n.answer) === a)
    setMsg({ ok: false, text: near ? near.says : 'Not quite. Check the evidence again, or take a hint.' })
  }
  const choose = (i: number) => {
    if (t.answer.kind !== 'choice' || solved) return
    setPick(i)
    const o = t.answer.options[i]
    if (o.right) onSolve(o.text)
    else setMsg({ ok: false, text: o.why })
  }

  return (
    <article className="pj-ticket">
      <div className="pj-th">
        <span className="pj-tid">{t.id}</span>
        <span className={`tag lvl-${t.level}`}>{t.level}</span>
        <span className="muted small">from {t.from}</span>
      </div>
      <h2>{t.title}</h2>
      {t.body.map((b) => <p key={b}>{renderCode(b)}</p>)}

      {t.answer.kind === 'text' ? (
        solved ? <p className="pj-ok">Answered: <code>{solvedWith}</code></p> : (
          <form className="pj-answer" onSubmit={(e) => { e.preventDefault(); submit() }}>
            <label htmlFor={`a-${t.id}`} className="sr-only">Your answer</label>
            <input id={`a-${t.id}`} value={val} onChange={(e) => { setVal(e.target.value); setMsg(null) }} placeholder={t.answer.placeholder} autoComplete="off" spellCheck={false} />
            <button className="btn primary" type="submit">Submit</button>
          </form>
        )
      ) : (
        <div className="pj-choices" role="group" aria-label="Choose one">
          {t.answer.options.map((o, i) => {
            const isPicked = pick === i || (solved && o.right)
            return (
              <button key={o.text} className={`pj-choice ${isPicked ? (o.right ? 'right' : 'wrong') : ''}`} onClick={() => choose(i)} disabled={solved && !o.right}>
                {o.text}
                {solved && o.right && <span className="pj-why">{o.why}</span>}
              </button>
            )
          })}
        </div>
      )}
      {msg && !solved && <p className={msg.ok ? 'pj-ok' : 'pj-bad'} role="status">{msg.text}</p>}

      {!solved && (
        <div className="pj-hints">
          {t.hints.slice(0, hints).map((h, i) => <p key={h}><b>Hint {i + 1}.</b> {renderCode(h)}</p>)}
          {hints < t.hints.length && <button className="link-btn" onClick={onHint}>{hints === 0 ? 'Show a hint' : 'Another hint'}</button>}
        </div>
      )}

      {solved && (
        <div className="pj-review">
          <h3>{t.from.split(' ')[0]} says</h3>
          <p>{t.review}</p>
          <button className="btn primary" onClick={onNext}>{next}</button>
        </div>
      )}
    </article>
  )
}

// show commands written after a colon (or the whole hint if it starts with a command) in monospace
function renderCode(s: string) {
  const m = s.match(/^(.*?:\s)((?:grep|cat|head|tail|cut|awk|sort|wc|ls|cd|find|base64|uniq|echo|sed|diff|strings|xxd|file|sha256sum|nmap|curl|dig|nslookup|tr)\b.*)$/)
  if (!m) return s
  return <>{m[1]}<code className="pj-cmd">{m[2]}</code></>
}

function Report({ p, saved, onReset }: { p: Project; saved: Saved; onReset: () => void }) {
  const [copied, setCopied] = useState(false)
  const md = useMemo(() => [
    `# ${p.reportName}: ${p.title}`,
    `${p.company} (training scenario) · ${p.role}`,
    '',
    '## Findings',
    ...p.tickets.map((t) => `- **${t.id} ${t.title}:** ${t.report.replace('{answer}', saved.solved[t.id] ?? '')}`),
    '',
    '## Lessons',
    ...p.debrief.map((d) => `- ${d}`),
    '',
    '_Worked in the SkillDeck Industry Projects lab. The company, people and addresses are invented._',
  ].join('\n'), [p, saved])
  const copy = async () => { try { await navigator.clipboard.writeText(md); setCopied(true) } catch { setCopied(false) } }
  return (
    <article className="pj-ticket pj-report">
      <h2>All tickets done</h2>
      <p>You worked every ticket. Here is the {p.reportName.toLowerCase()} built from your answers. Copy it into your notes or a GitHub README to show how you work.</p>
      <pre className="pj-md">{md}</pre>
      <div className="iv-actions">
        <button className="btn primary" onClick={copy}>{copied ? 'Copied' : 'Copy report (Markdown)'}</button>
        <button className="btn" onClick={() => { if (window.confirm('Start this project again from the first ticket?')) onReset() }}>Start again</button>
      </div>
      <h3>Where and why this is done</h3>
      <WhereWhy p={p} />
      <h3>Practise the skills you used</h3>
      <ul>{p.skills.map((s) => <li key={s.href}><a href={s.href}>{s.label}</a></li>)}</ul>
      <h3>Further reading</h3>
      <ul>{p.refs.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.label}</a></li>)}</ul>
    </article>
  )
}

// ---------------------------------------------------------------- terminal

type Line = { k: 'in' | 'out' | 'err' | 'sys'; t: string; cwd?: string }
const MAX_LINES = 1500

function Terminal({ p }: { p: Project }) {
  const ctx = useRef<Ctx>({ files: p.files, state: { cwd: `/home/${p.user}`, history: [] }, user: p.user, host: p.host, lab: p.lab, date: p.date })
  const [lines, setLines] = useState<Line[]>([
    { k: 'sys', t: `${p.company} ${p.category === 'attack' ? 'test laptop' : 'workstation'} (training lab, read-only${p.lab ? '; lab tools reach only the lab hosts' : ''}). Type help for commands, cat README.txt to start.` },
  ])
  const [input, setInput] = useState('')
  const [cwdNow, setCwdNow] = useState(`/home/${p.user}`)
  const [hi, setHi] = useState<number | null>(null)
  const box = useRef<HTMLDivElement>(null)
  const inp = useRef<HTMLInputElement>(null)

  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }) }, [lines])
  const prompt = (cwd: string) => `${p.user}@${p.host}:${cwd.replace(`/home/${p.user}`, '~')}$`

  const exec = () => {
    const cmd = input
    const cwd = ctx.current.state.cwd
    const res = run(cmd, ctx.current)
    setInput('')
    setHi(null)
    setCwdNow(ctx.current.state.cwd)
    if (res.clear) { setLines([]); return }
    const out = res.out.replace(/\n$/, '').split('\n')
    const cut = out.length > MAX_LINES
    setLines((ls) => [
      ...ls.slice(-4000),
      { k: 'in', t: cmd, cwd },
      ...(res.out ? (cut ? out.slice(0, MAX_LINES) : out).map((t): Line => ({ k: res.error ? 'err' : 'out', t })) : []),
      ...(cut ? [{ k: 'sys' as const, t: `… ${out.length - MAX_LINES} more lines not shown. Narrow it down with grep, head or tail.` }] : []),
    ])
  }
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    const h = ctx.current.state.history
    if (e.key === 'Enter') { e.preventDefault(); exec() }
    else if (e.key === 'Tab') { e.preventDefault(); setInput(complete(input, ctx.current)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); if (!h.length) return; const i = hi === null ? h.length - 1 : Math.max(0, hi - 1); setHi(i); setInput(h[i]) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); if (hi === null) return; const i = hi + 1; if (i >= h.length) { setHi(null); setInput('') } else { setHi(i); setInput(h[i]) } }
    else if (e.key === 'l' && e.ctrlKey) { e.preventDefault(); setLines([]) }
    else if (e.key === 'c' && e.ctrlKey && !window.getSelection()?.toString()) { e.preventDefault(); setLines((ls) => [...ls, { k: 'in', t: input + '^C', cwd: cwdNow }]); setInput('') }
  }

  return (
    <div className="pj-term" onClick={() => { if (!window.getSelection()?.toString()) inp.current?.focus() }}>
      <div className="pj-term-bar"><span /><span /><span /><b>{p.user}@{p.host}</b></div>
      <div className="pj-term-out" ref={box} role="log" aria-live="polite" aria-label="Terminal output">
        {lines.map((l, i) => l.k === 'in'
          ? <div key={i} className="pj-l in"><span className="pj-ps">{prompt(l.cwd!)}</span> {l.t}</div>
          : <div key={i} className={`pj-l ${l.k}`}>{l.t || ' '}</div>)}
        <div className="pj-l in pj-live">
          <label htmlFor="pj-cmd" className="pj-ps">{prompt(cwdNow)}</label>
          <input id="pj-cmd" ref={inp} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={onKey}
            autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Command" />
        </div>
      </div>
      <div className="pj-term-keys">
        {['|', '"', '-', '/', 'Tab', '↑'].map((k) => (
          <button key={k} type="button" onClick={(e) => {
            e.stopPropagation()
            if (k === 'Tab') setInput((v) => complete(v, ctx.current))
            else if (k === '↑') { const h = ctx.current.state.history; if (h.length) { const i = hi === null ? h.length - 1 : Math.max(0, hi - 1); setHi(i); setInput(h[i]) } }
            else setInput((v) => v + (k === '|' ? ' | ' : k))
            inp.current?.focus()
          }}>{k}</button>
        ))}
      </div>
    </div>
  )
}
