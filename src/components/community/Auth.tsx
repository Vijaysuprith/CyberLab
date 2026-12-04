import { useEffect, useState, type FormEvent } from 'react'
import { api, MODE, ROLE_LABEL, useSession, type Role } from '../../lib/backend'
import { go } from '../../lib/route'
import { progress } from '../../lib/store'
import { ErrorLine, RoleBadge, useAction } from './shared'

const DEMO_WHO: Record<Role, string> = {
  super_admin: 'Owns the platform: manages admins, reads the full audit log, changes settings.',
  admin: 'Moderates chat and comments, publishes challenges, approves developers.',
  developer: 'Adopts student ideas into draft challenges and sees challenge stats.',
  student: 'Solves challenges, chats, reviews and posts problem ideas.',
}

export function LoginPage() {
  const s = useSession()
  useEffect(() => { if (s.me && MODE === 'live') go('dashboard') }, [s.me])
  return (
    <div className="wrap login">
      <div className="page-h">
        <h1>{MODE === 'demo' ? 'Try every role' : 'Sign in to CyberCode'}</h1>
        <p>{MODE === 'demo'
          ? 'Accounts are not connected to a server yet, so this is demo mode: the real database rules run inside your browser, with sample accounts for each role. Nothing you do here leaves this device.'
          : 'New accounts start as students. Developers, admins and super admins are granted by the team.'}</p>
      </div>
      {MODE === 'demo' ? <DemoPicker /> : <LiveForm />}
    </div>
  )
}

function DemoPicker() {
  const [list, setList] = useState<{ id: string; display_name: string; role: Role; college: string | null }[]>([])
  const [name, setName] = useState('')
  const s = useSession()
  const a = useAction()
  const load = async () => setList((await (await api()).demoAccounts!()) || [])
  useEffect(() => { load() }, [])
  const pick = (id: string) => a.run(async () => { await (await api()).demoSwitch!(id); location.hash = 'dashboard'; location.reload() })
  return (
    <div className="demo-grid">
      <div className="accounts">
        {list.map((u) => (
          <button key={u.id} className={`acct ${s.me?.id === u.id ? 'on' : ''}`} onClick={() => pick(u.id)} disabled={a.busy}>
            <span className="av" aria-hidden="true">{u.display_name.slice(0, 1)}</span>
            <span className="who">
              <b>{u.display_name}</b> <RoleBadge role={u.role} />
              <span className="muted small">{u.college}</span>
              {u.role !== 'student' || u.display_name === 'Asha' ? <span className="small">{DEMO_WHO[u.role]}</span> : null}
            </span>
            <span className="go">{s.me?.id === u.id ? 'Signed in' : `Sign in as ${ROLE_LABEL[u.role].toLowerCase()}`}</span>
          </button>
        ))}
      </div>
      <form className="card-form" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await (await api()).demoCreate!(name.trim()); location.hash = 'dashboard'; location.reload() }) }}>
        <h3>Create a demo student</h3>
        <p className="muted small">Starts with no progress, like a real new sign-up.</p>
        <label htmlFor="dn">Display name</label>
        <input id="dn" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} />
        <button className="btn primary" disabled={a.busy || name.trim().length < 2}>Create and sign in</button>
        <ErrorLine msg={a.error} />
        <hr />
        <button type="button" className="link-btn" onClick={() => a.run(async () => { await (await api()).demoReset!() }, () => location.reload())}>Reset demo data</button>
      </form>
    </div>
  )
}

function LiveForm() {
  const [mode, setMode] = useState<'in' | 'up'>('in')
  const [email, setEmail] = useState('')
  const [pw, setPw] = useState('')
  const [name, setName] = useState('')
  const [note, setNote] = useState('')
  const a = useAction()
  const submit = (e: FormEvent) => {
    e.preventDefault()
    a.run(async () => {
      const b = await api()
      if (mode === 'in') { await b.signIn(email, pw); return }
      const r = await b.signUp(email, pw, name.trim())
      if (r === 'check-email') setNote(`Check ${email} for a confirmation link, then sign in.`)
    })
  }
  return (
    <form className="card-form narrow" onSubmit={submit}>
      <div className="seg" role="group" aria-label="Sign in or sign up">
        <button type="button" aria-pressed={mode === 'in'} onClick={() => setMode('in')}>Sign in</button>
        <button type="button" aria-pressed={mode === 'up'} onClick={() => setMode('up')}>Create account</button>
      </div>
      {mode === 'up' && (<><label htmlFor="nm">Display name</label><input id="nm" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" /></>)}
      <label htmlFor="em">Email</label>
      <input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      <label htmlFor="pw">Password</label>
      <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
      <button className="btn primary" disabled={a.busy || !email || pw.length < 8 || (mode === 'up' && name.trim().length < 2)}>
        {mode === 'in' ? 'Sign in' : 'Create account'}
      </button>
      <button type="button" className="btn" onClick={() => a.run(async () => (await api()).signInWithGitHub())}>Continue with GitHub</button>
      {note && <p className="ok-line">{note}</p>}
      <ErrorLine msg={a.error} />
    </form>
  )
}

export function AccountChip() {
  const s = useSession()
  const [open, setOpen] = useState(false)
  if (!s.me) return <a className="btn small primary" href="#login">{s.status === 'loading' ? '…' : 'Sign in'}</a>
  return (
    <div className="acct-chip">
      <button className="pill" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="av sm" aria-hidden="true">{s.me.display_name.slice(0, 1)}</span>
        <span className="nm">{s.me.display_name}</span>
      </button>
      {open && (
        <div className="menu" onClick={() => setOpen(false)}>
          <div className="menu-h"><b>{s.me.display_name}</b><RoleBadge role={s.me.role} /></div>
          <a href="#dashboard">Dashboard</a>
          <a href="#chat">Messages</a>
          {MODE === 'demo' && <a href="#login">Switch demo account</a>}
          <button onClick={async () => { await (await api()).signOut(); progress.forget(); location.hash = 'home'; location.reload() }}>Sign out</button>
        </div>
      )}
    </div>
  )
}

export function DemoBanner() {
  const s = useSession()
  if (MODE !== 'demo' || !s.me) return null
  return (
    <div className="demo-bar">
      <div className="wrap">Demo mode: signed in as <b>{s.me.display_name}</b> ({ROLE_LABEL[s.me.role]}). Data stays in this browser. <a href="#login">Switch account</a></div>
    </div>
  )
}
