// In-app challenge editor (Dashboard > Drafts). Developers write every part of a code challenge here; the
// database lists what is still missing (draft_problems), and "Run checks" runs the same test as `npm run check`
// in this browser: the solution must pass every test and the starter must fail at least one.
// Admins open drafts in review mode, run the checks themselves, and publish. See migration 0009.
import { useMemo, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { EditorView } from '@codemirror/view'
import { DOMAINS, SIDES, TRACKS, type Domain, type Level, type Side } from '../../content/challenges'
import { runPython, runtime, type Phase } from '../../lib/python'
import { api } from '../../lib/backend'
import { loadCommunity, toChallenge, type DraftContent } from '../../lib/community'
import { hl, theme } from '../CodeWorkspace'
import ChallengePage from '../ChallengePage'
import { ago, ErrorLine, useAction } from './shared'

export interface Draft {
  id: number; slug: string; title: string; author: string; author_id: string
  status: 'draft' | 'in_review' | 'published' | 'rejected'
  content: DraftContent; review_note: string | null; updated_at: string; credit: string | null
  checked: { ok: boolean; at: string; by_role: string; detail?: CheckDetail } | null
  problems: string[]; check_current: boolean
}
interface CheckDetail { tests: number; hidden: number; solution_passed: number; starter_failed: boolean; failing: string[]; error?: string }

type F = {
  title: string; domain: Domain; side: Side; track: string; level: Level; minutes: string; summary: string
  lesson: string; hood: string; statement: string; example: string; rules: string
  hint1: string; hint2: string; hint3: string; flipTitle: string; flipPoints: string
  tools: string; refs: string; incidents: string; editorial: string
  starter: string; tests: string; solution: string
}

const paras = (s: string) => s.split(/\n\s*\n/).map((x) => x.trim()).filter(Boolean)
const lines = (s: string) => s.split('\n').map((x) => x.trim()).filter(Boolean)
const flipFor = (side: Side) => side === 'attack' ? 'How defenders catch this' : side === 'defence' ? 'How attackers get around this' : 'Common mistakes'

const STARTER = `def solve(numbers):
    """Return the sum of the numbers in the list."""
    # TODO: write your solution
    return 0
`
const TESTS = `# One __t("what it checks", function, hidden) call per test.
# Hidden tests (True) run only when the learner presses Submit. Write at least 3 tests, at least 1 hidden.
# Assertion messages are shown to the learner, so say what was expected and why.

def _example():
    assert solve([1, 2, 3]) == 6, "1 + 2 + 3 should be 6"
__t("Adds a short list", _example)

def _empty():
    assert solve([]) == 0, "An empty list adds up to 0"
__t("Empty list", _empty)

def _big():
    assert solve(list(range(100000))) == 4999950000, "Should handle 100 000 numbers quickly"
__t("Large input", _big, True)
`
const SOLUTION = `def solve(numbers):
    """Return the sum of the numbers in the list."""
    return sum(numbers)
`

function fromContent(title: string, c: DraftContent): F {
  const domain: Domain = c.domain && c.domain !== 'cloud' ? c.domain : 'cyber'
  const sides = DOMAINS.find((d) => d.id === domain)!.sides
  const side: Side = c.side && sides.includes(c.side) ? c.side : sides[0]
  return {
    title, domain, side, track: c.track ?? '', level: c.level ?? 'Easy', minutes: c.minutes ? String(c.minutes) : '15',
    summary: c.summary ?? '',
    lesson: (c.lesson ?? []).join('\n\n'), hood: (c.hood?.text ?? []).join('\n\n'),
    statement: (c.task?.statement ?? []).join('\n\n'), example: c.task?.example ?? '', rules: (c.task?.rules ?? []).join('\n'),
    hint1: c.hints?.[0] ?? '', hint2: c.hints?.[1] ?? '', hint3: c.hints?.[2] ?? '',
    flipTitle: c.flip?.title ?? flipFor(side), flipPoints: (c.flip?.points ?? []).join('\n'),
    tools: (c.industry?.tools ?? []).join(', '),
    refs: (c.industry?.refs ?? []).map((r) => `${r.label} | ${r.url}`).join('\n'),
    incidents: (c.industry?.incidents ?? []).map((x) => [x.name, x.year, x.text, x.url].filter(Boolean).join(' | ')).join('\n'),
    editorial: (c.editorial ?? []).join('\n\n'),
    starter: c.starter ?? STARTER, tests: c.tests ?? TESTS, solution: c.solution ?? SOLUTION,
  }
}

function toContent(f: F, base: DraftContent): DraftContent {
  const split = (l: string) => { const p = l.split('|').map((x) => x.trim()); return p }
  return {
    ...base,
    domain: f.domain, side: f.side, track: f.track, level: f.level, minutes: Number(f.minutes) || 0, kind: 'code',
    summary: f.summary.trim(),
    lesson: paras(f.lesson), hood: { text: paras(f.hood) },
    task: { statement: paras(f.statement), example: f.example.replace(/\s+$/, ''), rules: lines(f.rules) },
    hints: [f.hint1, f.hint2, f.hint3].map((h) => h.trim()),
    flip: { title: f.flipTitle.trim(), points: lines(f.flipPoints) },
    industry: {
      tools: f.tools.split(',').map((x) => x.trim()).filter(Boolean),
      refs: lines(f.refs).map((l) => { const [label, ...rest] = split(l); return { label, url: rest.join('|') } }),
      incidents: lines(f.incidents).map((l) => { const [name = '', year = '', text = '', url = ''] = split(l); return url ? { name, year, text, url } : { name, year, text } }),
    },
    editorial: paras(f.editorial),
    starter: f.starter, tests: f.tests, solution: f.solution,
  }
}

/** what a new draft starts with: sensible basics and the code templates, so only the writing is left */
export function newDraftContent(domain: Domain, title: string): DraftContent {
  const c = toContent(fromContent(title, { domain }), {})
  return { ...c, track: '', summary: '' }
}

/** The same rule as scripts/check_challenges.py, run in this browser. */
async function runChecks(c: DraftContent, onPhase: (p: string) => void): Promise<{ ok: boolean; detail: CheckDetail }> {
  onPhase('Running the solution against every test…')
  const sol = await runPython(c.solution ?? '', c.tests ?? '', true, (p: Phase) => p === 'packages' && onPhase('Loading the libraries the code imports…'))
  if (runtime.status() === 'failed' || (sol.error && /importScripts|NetworkError|Failed to fetch|took too long to load/i.test(sol.error))) {
    throw new Error(`Python could not load in this browser, so the checks could not run. Check your connection and try again. (${runtime.failMsg() || sol.error})`)
  }
  onPhase('Running the starter code…')
  const sta = await runPython(c.starter ?? '', c.tests ?? '', true)
  const passed = sol.results.filter((r) => r.ok).length
  const detail: CheckDetail = {
    tests: sol.results.length, hidden: sol.results.filter((r) => r.hidden).length, solution_passed: passed,
    starter_failed: !!sta.error || sta.results.some((r) => !r.ok),
    failing: sol.results.filter((r) => !r.ok).map((r) => `${r.name}: ${r.msg ?? 'failed'}`.slice(0, 200)).slice(0, 8),
    ...(sol.error ? { error: sol.error.slice(0, 600) } : {}),
  }
  const ok = !sol.error && detail.tests >= 3 && passed === detail.tests && detail.hidden >= 1 && detail.starter_failed
  return { ok, detail }
}

function checkProblems(d: CheckDetail): string[] {
  const out: string[] = []
  if (d.error) out.push('The solution crashed before the tests could run')
  else {
    if (d.tests < 3) out.push(`Only ${d.tests} test${d.tests === 1 ? '' : 's'}: write at least 3`)
    if (d.hidden < 1) out.push('Mark at least one test hidden (third argument True)')
    if (d.solution_passed < d.tests) out.push(`The solution passes ${d.solution_passed} of ${d.tests} tests`)
  }
  if (!d.starter_failed) out.push('The starter code passes every test: it should fail at least one, so learners have work to do')
  return out
}

type Tab = 'basics' | 'lesson' | 'task' | 'hints' | 'industry' | 'editorial' | 'code' | 'preview'
const TABS: [Tab, string][] = [['basics', 'Basics'], ['lesson', 'Lesson'], ['task', 'Task'], ['hints', 'Hints & pitfalls'], ['industry', 'In industry'], ['editorial', 'Editorial'], ['code', 'Code'], ['preview', 'Preview']]

export function ChallengeEditor({ d, mode, onClose, onChanged }: { d: Draft; mode: 'edit' | 'view' | 'review'; onClose: () => void; onChanged: () => Promise<void> | void }) {
  const [f, setF] = useState<F>(() => fromContent(d.title, d.content))
  const [dirty, setDirty] = useState(false)
  const [tab, setTab] = useState<Tab>('basics')
  const [file, setFile] = useState<'starter' | 'tests' | 'solution'>('tests')
  const [phase, setPhase] = useState('')
  const [last, setLast] = useState<{ ok: boolean; detail: CheckDetail } | null>(null)
  const [note, setNote] = useState('')
  const [leaving, setLeaving] = useState(false)
  const a = useAction()
  const ro = mode !== 'edit'
  const set = (patch: Partial<F>) => { setF((x) => ({ ...x, ...patch })); setDirty(true) }
  const content = useMemo(() => toContent(f, d.content), [f, d.content])
  const ext = useMemo(() => [python(), theme, hl, EditorView.lineWrapping, EditorView.editable.of(!ro)], [ro])
  const b = () => api()

  const save = async () => {
    await (await b()).update('drafts', { id: d.id }, { title: f.title.trim(), content })
    setDirty(false)
  }
  const check = async () => {
    const r = await runChecks(content, setPhase)
    setPhase('')
    setLast(r)
    await (await b()).rpc('record_draft_check', { p_id: d.id, p_ok: r.ok, p_detail: r.detail })
    return r
  }
  const act = (fn: () => Promise<unknown>, after?: () => void) => a.run(async () => { try { await fn() } finally { setPhase(''); await onChanged() } }, after)

  const problems = d.problems ?? []
  const checkedNow = !dirty && d.check_current && d.checked?.ok
  const sides = DOMAINS.find((x) => x.id === f.domain)!.sides
  const tracks = TRACKS.filter((t) => t.domain === f.domain)
  const field = (k: keyof F, label: string, hint: string, rows = 0, ph = '') => (
    <label className="ed-field">
      <span>{label} {hint && <span className="muted small">{hint}</span>}</span>
      {rows ? <textarea rows={rows} value={f[k]} disabled={ro} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<F>)} />
        : <input value={f[k]} disabled={ro} placeholder={ph} onChange={(e) => set({ [k]: e.target.value } as Partial<F>)} />}
    </label>
  )

  return (
    <div className="editor-shell">
      <div className="ed-head">
        <div>
          <span className="muted small">{mode === 'review' ? `Reviewing ${d.author}'s draft` : mode === 'view' ? 'Read only while it is in review or published' : 'Editing'} · <code>{d.slug}</code></span>
          <h3>{f.title || 'Untitled challenge'}</h3>
        </div>
        <div className="ed-close">
          {leaving && dirty && <span className="form-err small">Unsaved changes. Close again to discard them.</span>}
          <button className="btn small" onClick={() => { if (!dirty || leaving) onClose(); else setLeaving(true) }}>Close editor</button>
        </div>
      </div>
      {d.review_note && <div className="note"><b>Reviewer:</b> {d.review_note}</div>}
      <div className="dtabs" role="tablist">
        {TABS.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{l}</button>)}
      </div>

      <div className="ed-body">
        {tab === 'basics' && <>
          {field('title', 'Title', 'what the learner does, in a few words', 0, 'Catch an SSH brute-force attack')}
          <div className="ed-grid">
            <label className="ed-field"><span>Field</span>
              <select value={f.domain} disabled={ro} onChange={(e) => { const dom = e.target.value as Domain; const s0 = DOMAINS.find((x) => x.id === dom)!.sides[0]; set({ domain: dom, side: s0, track: '', flipTitle: flipFor(s0) }) }}>
                {DOMAINS.filter((x) => x.live).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
              </select></label>
            <label className="ed-field"><span>Side</span>
              <select value={f.side} disabled={ro} onChange={(e) => { const s = e.target.value as Side; set({ side: s, flipTitle: f.flipTitle === flipFor(f.side) ? flipFor(s) : f.flipTitle }) }}>
                {sides.map((s) => <option key={s} value={s}>{SIDES[s]}</option>)}
              </select></label>
            <label className="ed-field"><span>Track</span>
              <select value={f.track} disabled={ro} onChange={(e) => set({ track: e.target.value })}>
                <option value="">Choose a track</option>
                {tracks.map((t) => <option key={t.name} value={t.name}>{t.name}</option>)}
              </select></label>
            <label className="ed-field"><span>Level <span className="muted small">sets the points</span></span>
              <select value={f.level} disabled={ro} onChange={(e) => set({ level: e.target.value as Level })}>
                <option value="Easy">Easy (100 points)</option><option value="Medium">Medium (200 points)</option><option value="Hard">Hard (300 points)</option>
              </select></label>
            <label className="ed-field"><span>Minutes <span className="muted small">a fair estimate</span></span>
              <input type="number" min={5} max={120} value={f.minutes} disabled={ro} onChange={(e) => set({ minutes: e.target.value })} /></label>
          </div>
          {field('summary', 'Summary', 'one sentence for the problem list', 2)}
          {d.content.scenario && <div className="from-idea"><b>From the idea{d.credit ? ` by ${d.credit}` : ''}</b><p>{d.content.scenario}</p>{d.content.example && <pre>{d.content.example}</pre>}</div>}
        </>}
        {tab === 'lesson' && <>
          {field('lesson', 'What it is and why it matters', 'start from a situation students recognise; leave a blank line between paragraphs', 9)}
          {field('hood', 'Under the hood', 'what really happens: the bytes, the data structure, the maths', 7)}
        </>}
        {tab === 'task' && <>
          {field('statement', 'Task', 'the function to write, its arguments and what it returns', 6)}
          {field('example', 'Example', 'input -> output, shown in monospace', 5)}
          {field('rules', 'Rules', 'one per line', 5)}
        </>}
        {tab === 'hints' && <>
          {field('hint1', 'Hint 1: a nudge', '', 2)}
          {field('hint2', 'Hint 2: the approach', '', 2)}
          {field('hint3', 'Hint 3: nearly the answer', '', 3)}
          {field('flipTitle', f.domain === 'cyber' ? 'Flip side title' : 'Pitfalls title', '')}
          {field('flipPoints', f.domain === 'cyber' ? 'Flip side' : 'Pitfalls', 'one point per line, 2 to 6', 5)}
        </>}
        {tab === 'industry' && <>
          <p className="muted small">Check every incident, date and number against a real source before writing it, and link that source. If you cannot verify it, leave it out.</p>
          {field('incidents', 'Real incidents or real-world uses', 'optional, one per line: Name | Year | What happened | https://source', 5)}
          {field('tools', 'Tools teams use', 'comma separated', 0, 'Wireshark, Zeek, Splunk')}
          {field('refs', 'Read more', 'one link per line: Label | https://address', 4)}
        </>}
        {tab === 'editorial' && field('editorial', 'Editorial', 'the clean approach and its time and space cost; unlocked after solving', 9)}
        {tab === 'code' && <>
          <div className="seg" role="group" aria-label="Code file">
            {(['starter', 'tests', 'solution'] as const).map((k) => <button key={k} aria-pressed={file === k} onClick={() => setFile(k)}>{k}.py</button>)}
          </div>
          <p className="muted small">{{
            starter: 'What the learner starts with: the function signature, a docstring and a TODO. It must fail at least one test.',
            tests: 'Python standard library for every field; pandas, numpy and scikit-learn for data and ML (browser versions: pandas 2.2, numpy 1.26, scikit-learn 1.4). Build data inside the tests: no files or network. Keep the whole run under about a second.',
            solution: 'Your reference solution. It must pass every test, and learners see it only after they solve the challenge.',
          }[file]}</p>
          <div className="editor">
            <CodeMirror key={file} value={f[file]} height="420px" extensions={ext} theme="none" readOnly={ro}
              basicSetup={{ foldGutter: false }} onChange={(v) => set({ [file]: v } as Partial<F>)} aria-label={`${file}.py`} />
          </div>
        </>}
        {tab === 'preview' && <div className="ed-preview"><ChallengePage key={JSON.stringify(content).length} c={toChallenge(d.slug, f.title, content)} preview /></div>}
      </div>

      <div className="ed-status">
        <div>
          <b>{problems.length === 0 ? 'Every section is filled in' : `${problems.length} thing${problems.length === 1 ? '' : 's'} to finish`}</b>
          {dirty && <span className="muted small"> (as of your last save)</span>}
          {problems.length > 0 && <ul>{problems.slice(0, 6).map((p) => <li key={p}>{p}</li>)}{problems.length > 6 && <li className="muted">and {problems.length - 6} more</li>}</ul>}
        </div>
        <div>
          <b className={checkedNow ? 'ok-line' : ''}>{checkedNow ? 'Checks passed for this code' : d.checked && !d.check_current ? 'The code changed since the last check' : last && !last.ok ? 'Checks failed' : 'Checks not run yet'}</b>
          {d.checked?.at && d.check_current && <span className="muted small"> {ago(d.checked.at)}{d.checked.by_role !== 'developer' ? ` by ${d.checked.by_role.replace('_', ' ')}` : ''}</span>}
          {last && <ul>
            <li>{last.detail.tests} tests, {last.detail.hidden} hidden; solution passes {last.detail.solution_passed}</li>
            <li>Starter fails at least one test: {last.detail.starter_failed ? 'yes' : 'no'}</li>
            {checkProblems(last.detail).map((p) => <li key={p} className="form-err">{p}</li>)}
            {last.detail.failing.map((x) => <li key={x} className="small mono">{x}</li>)}
          </ul>}
          {last?.detail.error && <pre className="small">{last.detail.error}</pre>}
          {phase && <p className="muted small" aria-live="polite">{phase}</p>}
        </div>
      </div>

      <ErrorLine msg={a.error} />
      <div className="ed-actions">
        {mode === 'edit' && <>
          <button className="btn small" disabled={a.busy || !dirty} onClick={() => act(save)}>{dirty ? 'Save' : 'Saved'}</button>
          <button className="btn small" disabled={a.busy} onClick={() => act(async () => { if (dirty) await save(); await check() })}>Run checks</button>
          <button className="btn small primary" disabled={a.busy} onClick={() => act(async () => {
            if (dirty) await save()
            if (!d.check_current || !d.checked?.ok || dirty) { const r = await check(); if (!r.ok) throw new Error('The checks did not pass. See the list above.') }
            await (await b()).rpc('submit_draft', { p_id: d.id })
          }, onClose)}>Send for review</button>
        </>}
        {mode === 'review' && <>
          <button className="btn small" disabled={a.busy} onClick={() => act(check)}>Run checks</button>
          <input className="ed-note" placeholder="Note to the author (needed to send back)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Review note" />
          <button className="btn small" disabled={a.busy || note.trim().length < 5} onClick={() => act(() => b().then((x) => x.rpc('review_draft', { p_id: d.id, p_publish: false, p_note: note.trim() })), onClose)}>Send back</button>
          <button className="btn small go" disabled={a.busy || problems.length > 0} onClick={() => act(async () => {
            const r = await check()
            if (!r.ok) throw new Error('The checks did not pass on your machine, so it cannot be published yet.')
            await (await b()).rpc('review_draft', { p_id: d.id, p_publish: true, p_note: note.trim() || null })
            await loadCommunity()
          }, onClose)}>Run checks and publish</button>
        </>}
        {a.busy && <span className="muted small">Working…</span>}
      </div>
    </div>
  )
}

