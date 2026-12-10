import { useEffect, useMemo, useState } from 'react'
import CodeMirror from '@uiw/react-codemirror'
import { python } from '@codemirror/lang-python'
import { EditorView } from '@codemirror/view'
import { HighlightStyle, syntaxHighlighting } from '@codemirror/language'
import { tags as t } from '@lezer/highlight'
import type { Challenge } from '../content/challenges'
import { runPython, runtime, type Phase, type RunResult } from '../lib/python'
import { earned, progress, useProgress } from '../lib/store'
import { Check, copy } from './ui'
import { recordAttempt } from '../lib/sync'
import { communityCode } from '../lib/community'

export const FILES = import.meta.glob('../content/*/*.py', { query: '?raw', import: 'default', eager: true }) as Record<string, string>

export const theme = EditorView.theme({
  '&': { backgroundColor: 'var(--code-bg)', color: 'var(--ink)' },
  '.cm-content': { caretColor: 'var(--cobalt)', padding: '12px 0' },
  '.cm-gutters': { backgroundColor: 'var(--code-bg)', color: 'var(--ink-2)', border: 'none' },
  '.cm-activeLine, .cm-activeLineGutter': { backgroundColor: 'color-mix(in srgb, var(--cobalt) 7%, transparent)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground': { backgroundColor: 'color-mix(in srgb, var(--cobalt) 22%, transparent) !important' },
  '.cm-cursor': { borderLeftColor: 'var(--cobalt)', borderLeftWidth: '2px' },
})
export const hl = syntaxHighlighting(
  HighlightStyle.define([
    { tag: [t.keyword, t.controlKeyword, t.definitionKeyword, t.moduleKeyword], color: 'var(--cobalt)', fontWeight: '600' },
    { tag: [t.string, t.special(t.string)], color: 'light-dark(#0a7d45, #6fe0a4)' },
    { tag: t.comment, color: 'var(--ink-2)', fontStyle: 'italic' },
    { tag: [t.number, t.bool, t.null], color: 'var(--attack)' },
    { tag: [t.function(t.variableName), t.function(t.propertyName)], color: 'var(--forensics)' },
    { tag: t.definition(t.variableName), color: 'var(--ink)', fontWeight: '600' },
  ]),
)

type RtStatus = 'idle' | 'loading' | 'ready' | 'failed'

export default function CodeWorkspace({ c, onSolved }: { c: Challenge; onSolved: () => void }) {
  const starter = FILES[`../content/${c.slug}/starter.py`] || communityCode(c.slug)?.starter || ''
  const tests = FILES[`../content/${c.slug}/tests.py`] || communityCode(c.slug)?.tests || ''
  const p = useProgress()
  const [code, setCode] = useState(() => p.drafts[c.slug] ?? starter)
  const [busy, setBusy] = useState<'' | 'run' | 'submit'>('')
  const [phase, setPhase] = useState<Phase | ''>('')
  const [res, setRes] = useState<(RunResult & { mode: 'run' | 'submit' }) | null>(null)
  const [rt, setRt] = useState<RtStatus>(runtime.status())
  const [mb, setMb] = useState(runtime.mb())
  const ext = useMemo(() => [python(), theme, hl, EditorView.lineWrapping], [])
  const solved = p.solved[c.slug]

  useEffect(() => {
    const off = runtime.on((s) => { setRt(s); setMb(runtime.mb()) })
    runtime.warm() // start downloading Python while the student reads
    return off
  }, [])

  const exec = async (mode: 'run' | 'submit') => {
    setBusy(mode)
    setPhase('')
    const r = await runPython(code, tests, mode === 'submit', setPhase)
    setPhase('')
    setRes({ ...r, mode })
    setBusy('')
    if (mode === 'submit') {
      const ok = r.results.filter((x) => x.ok).length
      recordAttempt(c.slug, r.error ? 0 : ok, Math.max(r.results.length, 1), r.results.filter((x) => !x.ok).map((x) => x.name))
      if (!r.error && r.results.length && r.results.every((x) => x.ok)) progress.solve(c.slug)
    }
  }

  const passed = res?.results.filter((x) => x.ok).length ?? 0
  const total = res?.results.length ?? 0
  const allOk = !!res && !res.error && total > 0 && passed === total
  let n = 0

  return (
    <div>
      <div className="wbar">
        <span className="file">solution.py</span>
        <button className="btn small" onClick={() => { setCode(starter); progress.draft(c.slug, starter); setRes(null) }}>Reset code</button>
        <button className="btn small" onClick={() => exec('run')} disabled={!!busy}>{busy === 'run' ? 'Running…' : 'Run examples'}</button>
        <button className="btn small primary" onClick={() => exec('submit')} disabled={!!busy}>{busy === 'submit' ? 'Judging…' : 'Submit'}</button>
      </div>
      <div className="editor">
        <CodeMirror
          value={code}
          height="440px"
          extensions={ext}
          theme="none"
          basicSetup={{ foldGutter: false, highlightActiveLineGutter: true }}
          onChange={(v) => { setCode(v); progress.draft(c.slug, v) }}
          aria-label="Code editor"
        />
      </div>
      <p className="rt">
        <span className={`dot ${rt}`} />
        {rt === 'ready' && (busy && phase === 'packages' ? `Loading the libraries your code imports (first time only)… ${mb.toFixed(1)} MB downloaded` : 'Python 3 ready. Your code runs in this browser tab.')}
        {rt === 'loading' && `Loading Python 3 (about 14 MB, first time only)… ${mb.toFixed(1)} MB`}
        {rt === 'idle' && 'Python starts when you run your code.'}
        {rt === 'failed' && `Python could not load here: ${runtime.failMsg()}. Check your connection and reload.`}
      </p>

      {res && (
        <div className="verdict" aria-live="polite">
          <header>
            {res.error ? <b className="no">{res.error.startsWith('Time limit') ? 'Time limit exceeded' : 'Error'}</b>
              : allOk ? <b className="ok">{res.mode === 'submit' ? 'Accepted' : 'Examples pass'}</b>
              : <b className="no">Wrong answer</b>}
            {!res.error && <span className="muted">{passed} of {total} tests passed{res.mode === 'run' ? ' (examples only; Submit runs hidden tests too)' : ''}</span>}
            <span className="muted" style={{ marginLeft: 'auto' }}>{res.ms} ms</span>
          </header>
          {res.error && <pre>{res.error}</pre>}
          {!res.error && (
            <ul>
              {res.results.map((r) => {
                const label = r.hidden ? `Hidden test ${++n}` : r.name
                return (
                  <li key={r.name}>
                    <Check ok={r.ok} />
                    <span>{label}{r.hidden && r.ok ? '' : r.hidden ? `: ${r.name}` : ''}</span>
                    {!r.ok && r.msg && <span className="msg">{r.msg}</span>}
                  </li>
                )
              })}
            </ul>
          )}
          {res.stdout && (<><div style={{ padding: '0 16px', fontSize: 13 }} className="muted">Your print output</div><pre className="out">{res.stdout}</pre></>)}
        </div>
      )}

      {solved && <Win c={c} onSolved={onSolved} />}
    </div>
  )
}

export function Win({ c, onSolved }: { c: Challenge; onSolved: () => void }) {
  const p = useProgress()
  const solved = p.solved[c.slug]
  if (!solved) return null
  const how = c.kind === 'lab' ? 'Exploited it in a sandboxed lab' : c.kind === 'investigate' ? 'Worked through the evidence myself' : 'Solved it in Python against hidden tests'
  const share = `Today's cybersecurity practice: "${c.title}". ${c.summary} ${how}, then studied ${c.attack ? `the other side (${c.attack.label})` : 'where it goes wrong in practice'}. ${c.domain === 'cyber' ? '#CyberSecurity' : '#DataScience #MachineLearning'} #LearningInPublic`
  return (
    <div className="win">
      <h3>Solved. +{earned(c.points, solved.hints)} points</h3>
      <p>{solved.hints ? `You used ${solved.hints} hint${solved.hints > 1 ? 's' : ''}. ` : 'No hints used. '}The editorial is now unlocked.</p>
      <div className="acts">
        <button className="btn light small" onClick={onSolved}>Read the editorial</button>
        <button className="btn small" style={{ color: '#fff', borderColor: 'rgba(255,255,255,.5)', background: 'transparent' }} onClick={() => copy(share, 'LinkedIn post copied')}>Copy a LinkedIn post</button>
      </div>
    </div>
  )
}
