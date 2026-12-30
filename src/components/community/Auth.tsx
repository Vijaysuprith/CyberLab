import { useEffect, useState, type FormEvent } from 'react'
import { api, MODE, ROLE_LABEL, useSession, type Role } from '../../lib/backend'
import { go } from '../../lib/route'
import { progress } from '../../lib/store'
import { Avatar, ErrorLine, RoleBadge, useAction } from './shared'

const DEMO_WHO: Record<Role, string> = {
  owner: 'Owns the platform: growth, plan interest and the team; the only one who can create super admins.',
  super_admin: 'Runs the platform: manages admins, reads the full audit log, changes settings.',
  admin: 'Moderates chat and comments, publishes challenges, approves developers.',
  developer: 'Adopts student ideas into draft challenges and sees challenge stats.',
  student: 'Solves challenges, chats, reviews and posts problem ideas.',
}

export function LoginPage() {
  const s = useSession()
  useEffect(() => { if (s.me && MODE === 'live') go('me') }, [s.me])
  return (
    <div className="wrap login">
      <div className="page-h">
        <h1>{MODE === 'demo' ? 'Try every role' : 'Sign in to SkillDeck'}</h1>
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
  const pick = (id: string) => a.run(async () => { await (await api()).demoSwitch!(id); location.hash = 'me'; location.reload() })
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
      <form className="card-form" onSubmit={(e) => { e.preventDefault(); a.run(async () => { await (await api()).demoCreate!(name.trim()); location.hash = 'me'; location.reload() }) }}>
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
  const [prov, setProv] = useState<{ google: boolean; github: boolean; linkedin: boolean; email: boolean } | null>(null)
  useEffect(() => { api().then((b) => b.providers()).then(setProv) }, [])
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
    <div className="card-form narrow">
      {prov?.google && <button type="button" className="btn oauth" onClick={() => a.run(async () => (await api()).signInWith('google'))}>
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.2-.1-2.3-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.2-.1-2.3-.4-3.5z"/></svg>
        Continue with Google
      </button>}
      {prov?.github && <button type="button" className="btn oauth" onClick={() => a.run(async () => (await api()).signInWith('github'))}>
        <svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="M8 0C3.6 0 0 3.6 0 8c0 3.5 2.3 6.5 5.5 7.6.4.1.5-.2.5-.4v-1.4c-2.2.5-2.7-1-2.7-1-.4-.9-.9-1.2-.9-1.2-.7-.5.1-.5.1-.5.8.1 1.2.8 1.2.8.7 1.3 1.9.9 2.4.7.1-.5.3-.9.5-1.1-1.8-.2-3.6-.9-3.6-4 0-.9.3-1.6.8-2.1-.1-.2-.4-1 .1-2.1 0 0 .7-.2 2.2.8.6-.2 1.3-.3 2-.3s1.4.1 2 .3c1.5-1 2.2-.8 2.2-.8.4 1.1.2 1.9.1 2.1.5.6.8 1.3.8 2.1 0 3.1-1.9 3.7-3.6 3.9.3.3.5.8.5 1.5v2.2c0 .2.1.5.6.4C13.7 14.5 16 11.5 16 8c0-4.4-3.6-8-8-8z"/></svg>
        Continue with GitHub
      </button>}
      {prov?.linkedin && <button type="button" className="btn oauth" onClick={() => a.run(async () => (await api()).signInWith('linkedin_oidc'))}>
        <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect width="24" height="24" rx="4" fill="#0A66C2" /><path fill="#ffffff" d="M7.1 9.5H4.6V19h2.5V9.5zM5.9 5.2a1.45 1.45 0 1 0 0 2.9 1.45 1.45 0 0 0 0-2.9zM19.4 13.6c0-2.5-1.3-4.3-3.7-4.3-1.2 0-2 .6-2.4 1.3V9.5h-2.4V19h2.5v-5c0-1.3.3-2.4 1.8-2.4s1.6 1.4 1.6 2.5V19h2.6v-5.4z" /></svg>
        Continue with LinkedIn
      </button>}
      {(prov?.google || prov?.github || prov?.linkedin) && <div className="or"><span>or use email</span></div>}
      <form onSubmit={submit} className="email-form">
        <div className="seg" role="group" aria-label="Sign in or sign up">
          <button type="button" aria-pressed={mode === 'in'} onClick={() => setMode('in')}>Sign in</button>
          <button type="button" aria-pressed={mode === 'up'} onClick={() => setMode('up')}>Create account</button>
        </div>
        {mode === 'up' && (<><label htmlFor="nm">Display name</label><input id="nm" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} autoComplete="nickname" /></>)}
        <label htmlFor="em">Email</label>
        <input id="em" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        <label htmlFor="pw">Password</label>
        <input id="pw" type="password" value={pw} onChange={(e) => setPw(e.target.value)} minLength={8} autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
        {mode === 'up' && <span className="hint-line">At least 8 characters. We email you a link to confirm the address.</span>}
        <button className="btn primary" disabled={a.busy || !email || pw.length < 8 || (mode === 'up' && name.trim().length < 2)}>
          {mode === 'in' ? 'Sign in' : 'Create account'}
        </button>
      </form>
      {note && <p className="ok-line">{note}</p>}
      <ErrorLine msg={a.error} />
      <p className="muted small">By joining you agree to practise attacks only in SkillDeck's labs and on systems you are allowed to test.</p>
    </div>
  )
}

export function AccountChip() {
  const s = useSession()
  const [open, setOpen] = useState(false)
  if (!s.me) return <a className="btn small primary" href="#login">{s.status === 'loading' ? '…' : 'Sign in'}</a>
  return (
    <div className="acct-chip">
      <button className="pill" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <Avatar name={s.me.display_name} src={s.me.avatar} size="sm" />
        <span className="nm">{s.me.display_name}</span>
      </button>
      {open && (
        <div className="menu" onClick={() => setOpen(false)}>
          <div className="menu-h"><b>{s.me.display_name}</b><RoleBadge role={s.me.role} /></div>
          <a href="#me">My profile</a>
          <a href="#me-progress">My progress</a>
          <a href="#me-rewards">Rewards and badges</a>
          <a href="#me-edit">Edit profile and photo</a>
          <a href="#premium">Premium console</a>
          <a href="#start">Getting started</a>
          {s.me.role !== 'student' && <a href="#dashboard">Team dashboard</a>}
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
  const [iso, setIso] = useState(false)
  useEffect(() => { if (MODE === 'demo') api().then((b) => setIso(!!b.isolated)) }, [])
  if (MODE !== 'demo') return null
  if (iso) return <div className="demo-bar"><div className="wrap">The demo is already open in another tab. This tab uses a temporary copy, and changes here are not saved. Close the other tab to keep your work.</div></div>
  if (!s.me) return null
  return (
    <div className="demo-bar">
      <div className="wrap">Demo mode: signed in as <b>{s.me.display_name}</b> ({ROLE_LABEL[s.me.role]}). Data stays in this browser. <a href="#login">Switch account</a></div>
    </div>
  )
}
