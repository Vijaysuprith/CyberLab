import { useState, type FormEvent } from 'react'
import type { Challenge } from '../content/challenges'
import { SqlError, tokenize, where, type Row } from '../lib/minisql'
import { progress, useProgress } from '../lib/store'
import { Win } from './CodeWorkspace'
import { recordAttempt } from '../lib/sync'

const rand = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('')
const FLAG = `CC{sqli_${rand()}}`
const USERS: Row[] = [
  { id: 1, username: 'admin', password: `Adm!n-${rand()}` },
  { id: 2, username: 'guest', password: 'guest' },
  { id: 3, username: 'priya', password: `pr-${rand()}` },
]
const PRE = 'SELECT id, username FROM users WHERE '

type Resp = { code: 200 | 401 | 500; user?: string; error?: string }

function Query({ u, p }: { u: string; p: string }) {
  const parts: [string, boolean][] = [["username = '", false], [u, true], ["' AND password = '", false], [p, true], ["'", false]]
  const clause = parts.map((x) => x[0]).join('')
  let cut = -1
  try { cut = tokenize(clause).commentAt } catch { /* unterminated string: no comment */ }
  let pos = 0
  return (
    <div className="query" aria-label="Query the server will run">
      <span className="muted">{PRE}</span>
      {parts.map(([text, input], i) => {
        const start = pos
        pos += text.length
        if (cut >= 0 && cut > start && cut < pos) {
          const k = cut - start
          const A = text.slice(0, k), B = text.slice(k)
          return (
            <span key={i}>
              {input ? <mark>{A}</mark> : A}
              <span className="cmt">{input ? <mark>{B}</mark> : B}</span>
            </span>
          )
        }
        const c = cut >= 0 && start >= cut ? 'cmt' : ''
        return <span key={i} className={c}>{input ? <mark>{text || '​'}</mark> : text}</span>
      })}
    </div>
  )
}

export default function LabWorkspace({ c, onSolved }: { c: Challenge; onSolved: () => void }) {
  const p = useProgress()
  const [u, setU] = useState('')
  const [pw, setPw] = useState('')
  const [resp, setResp] = useState<Resp | null>(null)
  const [hist, setHist] = useState<{ code: number; u: string }[]>([])
  const [flag, setFlag] = useState('')
  const [flagMsg, setFlagMsg] = useState('')

  const login = (e: FormEvent) => {
    e.preventDefault()
    const clause = `username = '${u}' AND password = '${pw}'`
    let r: Resp
    try {
      const rows = where(clause, USERS)
      r = rows.length ? { code: 200, user: String(rows[0].username) } : { code: 401 }
    } catch (err) {
      r = { code: 500, error: err instanceof SqlError ? err.message : String(err) }
    }
    setResp(r)
    setHist((h) => [{ code: r.code, u }, ...h].slice(0, 6))
  }

  const submitFlag = (e: FormEvent) => {
    e.preventDefault()
    if (flag.trim() === FLAG) { progress.solve(c.slug); recordAttempt(c.slug, 1, 1); setFlagMsg('') }
    else { recordAttempt(c.slug, 0, 1, ['Wrong flag']); setFlagMsg('That is not the flag for this lab. Flags look like CC{...} and are shown on the admin dashboard.') }
  }

  return (
    <div>
      <div className="wbar"><span className="file plain">Lab target, sandboxed in this page</span></div>
      <div className="browser">
        <div className="bar"><i /><i /><i /><span>http://10.10.0.5/login</span></div>
        <div className="site">
          {resp?.code === 200 ? (
            resp.user === 'admin' ? (
              <div className="lab-dash">
                <h3>Admin dashboard</h3>
                <p style={{ margin: '6px 0' }}>Signed in as <b>admin</b>. 3 users, 0 pending reviews.</p>
                <div>Deployment secret: <span className="flag">{FLAG}</span></div>
                <p style={{ marginTop: 12 }}><button className="btn small" onClick={() => setResp(null)}>Sign out</button></p>
              </div>
            ) : (
              <div>
                <h3>Welcome, {resp.user}</h3>
                <p className="muted">This account has no admin rights. The admin dashboard is where the secret is.</p>
                <button className="btn small" onClick={() => setResp(null)}>Sign out</button>
              </div>
            )
          ) : (
            <form onSubmit={login}>
              <h3>Staff portal sign in</h3>
              <label htmlFor="lu">Username</label>
              <input id="lu" value={u} onChange={(e) => setU(e.target.value)} autoComplete="off" spellCheck={false} />
              <label htmlFor="lp">Password</label>
              <input id="lp" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="off" spellCheck={false} />
              <button className="btn primary" type="submit">Sign in</button>
              <p className="muted" style={{ fontSize: 14, margin: 0 }}>Lab note: a test account guest / guest exists.</p>
            </form>
          )}
          {resp?.code === 401 && <div className="resp no">401: Invalid username or password.</div>}
          {resp?.code === 500 && <div className="resp err">500 Internal Server Error<br />sqlite3.OperationalError: {resp.error}</div>}
        </div>
      </div>

      <h3 style={{ marginTop: 18, fontSize: 15 }}>Query the server will run</h3>
      <Query u={u} p={pw} />
      <p className="muted" style={{ fontSize: 13.5, marginTop: 6 }}>Highlighted text is your input. Struck-through text is commented out and ignored by the database.</p>

      {hist.length > 0 && (
        <div className="hist" aria-label="Request history">
          {hist.map((h, i) => (
            <div key={i}><span className={`c${h.code}`}>{h.code}</span><span>POST /login username={h.u || '(empty)'}</span></div>
          ))}
        </div>
      )}

      <form className="answer" onSubmit={submitFlag}>
        <input placeholder="CC{...}" value={flag} onChange={(e) => setFlag(e.target.value)} aria-label="Flag" spellCheck={false} />
        <button className="btn primary" type="submit" disabled={!!p.solved[c.slug]}>{p.solved[c.slug] ? 'Flag accepted' : 'Submit flag'}</button>
      </form>
      {flagMsg && <p className="resp err" style={{ fontFamily: 'var(--body)' }}>{flagMsg}</p>}
      <Win c={c} onSolved={onSolved} />
    </div>
  )
}
