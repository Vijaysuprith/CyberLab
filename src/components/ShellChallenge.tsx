// Workspace for investigate and lab challenges written in the in-app editor: the sandboxed lab terminal over the
// challenge's evidence (and, for labs, its lab network), with the questions beside it. Answers are checked against
// SHA-256 hashes of the cleaned answer, so the published challenge does not carry the answers (migration 0010).
import { useState } from 'react'
import type { Challenge } from '../content/challenges'
import { answerHash } from '../lib/answers'
import { progress, useProgress } from '../lib/store'
import { recordAttempt } from '../lib/sync'
import LabTerminal from './LabTerminal'
import { Check } from './ui'
import { Win } from './CodeWorkspace'

export default function ShellChallenge({ c, onSolved, preview = false }: { c: Challenge; onSolved: () => void; preview?: boolean }) {
  const spec = c.shell!
  const p = useProgress()
  const [answers, setAnswers] = useState<string[]>(() => spec.questions.map(() => ''))
  const [checked, setChecked] = useState<boolean[] | null>(null)
  const solved = !!p.solved[c.slug]
  const lab = c.kind === 'lab'

  const check = () => {
    const res = spec.questions.map((q, i) => !!answers[i].trim() && q.hashes.includes(answerHash(answers[i])))
    setChecked(res)
    if (preview) return // the editor's try-it view: nothing is recorded
    recordAttempt(c.slug, res.filter(Boolean).length, res.length, spec.questions.filter((_, i) => !res[i]).map((q) => q.q.slice(0, 120)))
    if (res.every(Boolean)) progress.solve(c.slug)
  }

  return (
    <div className="shell-ch">
      <p className="muted small">
        {lab ? 'A sandboxed lab: nmap, curl and dig reach only this lab\'s own hosts, and every result is stored. ' : 'The evidence is in the terminal, read-only. '}
        Type <code>help</code> for the commands and <code>ls</code> to see the files.
      </p>
      <div className="shell-term"><LabTerminal key={c.slug} files={spec.files} user="learner" host={lab ? 'lab-kali' : 'analyst-ws'} lab={spec.lab}
        greeting={`${lab ? 'Lab laptop' : 'Analyst workstation'} for "${c.title}" (training lab, read-only). Type help for commands.`} /></div>
      <form className="shell-qs" onSubmit={(e) => { e.preventDefault(); check() }}>
        <h3>Questions</h3>
        <ol>
          {spec.questions.map((q, i) => (
            <li key={i}>
              <label htmlFor={`sq-${c.slug}-${i}`}>{q.q}</label>
              <div className="shell-a">
                <input id={`sq-${c.slug}-${i}`} value={answers[i]} placeholder={q.placeholder || 'your answer'} autoComplete="off" spellCheck={false}
                  onChange={(e) => { const v = e.target.value; setAnswers((a) => a.map((x, j) => (j === i ? v : x))); setChecked(null) }} />
                <span className="mark">{checked && <Check ok={checked[i]} size={22} />}</span>
              </div>
            </li>
          ))}
        </ol>
        <button className="btn primary" type="submit" disabled={answers.some((a) => !a.trim())}>Check answers</button>
        {preview && checked?.every(Boolean) && <p className="ok-line small" role="status">All answers right. (Preview: nothing recorded.)</p>}
        {checked && !checked.every(Boolean) && <p className="form-err small" role="status">{checked.filter(Boolean).length} of {checked.length} right. Look again at the evidence for the ones marked wrong.</p>}
      </form>
      {solved && !preview && <Win c={c} onSolved={onSolved} />}
    </div>
  )
}
