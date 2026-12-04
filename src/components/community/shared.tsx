import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, friendly, ROLE_LABEL, useSession, type Role } from '../../lib/backend'

export const RoleBadge = ({ role }: { role: Role }) => <span className={`role role-${role}`}>{ROLE_LABEL[role]}</span>

export function useRpc<T>(fn: string, args: Record<string, unknown> = {}, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const key = JSON.stringify(args)
  const reload = useCallback(async () => {
    try {
      const b = await api()
      setData(await b.rpc<T>(fn, JSON.parse(key)))
      setError('')
    } catch (e) { setError(friendly(e)) } finally { setLoading(false) }
  }, [fn, key])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { reload() }, [reload, ...deps])
  return { data, error, loading, reload }
}

/** Runs an action, shows its error inline, and calls done() on success. */
export function useAction() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const run = async (fn: () => Promise<unknown>, done?: () => void) => {
    setBusy(true); setError('')
    try { await fn(); done?.() } catch (e) { setError(friendly(e)) } finally { setBusy(false) }
  }
  return { busy, error, run, setError }
}

export const ErrorLine = ({ msg }: { msg: string }) => (msg ? <p className="form-err" role="alert">{msg}</p> : null)

export function ago(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

/** Content for signed-in members only; shows a sign-in prompt otherwise. */
export function MembersOnly({ children, what }: { children: ReactNode; what: string }) {
  const s = useSession()
  if (s.status === 'idle' || s.status === 'loading') return <div className="wrap page-h"><p className="muted">Loading your account…</p></div>
  if (!s.me) {
    return (
      <div className="wrap">
        <div className="gate">
          <h2>Sign in to {what}</h2>
          <p className="muted">Ideas, chat and reviews are for members, so every message has a name behind it.</p>
          <a className="btn primary" href="#login">Sign in or create an account</a>
        </div>
      </div>
    )
  }
  return <>{children}</>
}

export function ReportButton({ kind, id, label = 'Report' }: { kind: 'message' | 'comment' | 'review' | 'proposal' | 'solution'; id: string; label?: string }) {
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [sent, setSent] = useState(false)
  const a = useAction()
  if (sent) return <span className="muted small">Reported</span>
  if (!open) return <button className="link-btn" onClick={() => setOpen(true)}>{label}</button>
  return (
    <form className="report" onSubmit={(e) => { e.preventDefault(); a.run(async () => (await api()).insert('reports', { target_kind: kind, target_id: id, reason }), () => setSent(true)) }}>
      <input autoFocus placeholder="What is wrong with it?" value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Reason" maxLength={500} />
      <button className="btn small" disabled={a.busy || reason.trim().length < 3}>Send report</button>
      <button type="button" className="link-btn" onClick={() => setOpen(false)}>Cancel</button>
      <ErrorLine msg={a.error} />
    </form>
  )
}

/** Renders chat/comment text; ``` fenced blocks become code blocks. Text only, never HTML. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(/```[a-z]*\n?/)
  return <>{parts.map((p, i) => (i % 2 ? <pre key={i}>{p.replace(/\n$/, '')}</pre> : <span key={i} className="pre-line">{p}</span>))}</>
}

/** A member's name that opens their public profile. */
export const UserLink = ({ id, name }: { id: string; name: string }) => (
  <a className="user-link" href={`#u-${id}`} onClick={(e) => e.stopPropagation()}>{name}</a>
)
