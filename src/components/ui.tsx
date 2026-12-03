import { useEffect, useState } from 'react'
import { KINDS, SIDES, type Challenge } from '../content/challenges'

export const SideTag = ({ c }: { c: Challenge }) => <span className={`tag ${c.side}`}><i />{SIDES[c.side]}</span>

export const ChTags = ({ c }: { c: Challenge }) => (
  <div className="tags">
    <SideTag c={c} />
    <span className="tag">{KINDS[c.kind]}</span>
    <span className={`tag lvl-${c.level}`}>{c.level}</span>
    <span className="tag">{c.points} pts</span>
    {c.minutes > 0 && <span className="tag">~{c.minutes} min</span>}
  </div>
)

export const Check = ({ ok = true, size = 18 }: { ok?: boolean; size?: number }) =>
  ok ? (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-label="passed"><circle cx="10" cy="10" r="9" fill="var(--good)" /><path d="M6 10.5l2.6 2.6L14.2 7.4" stroke="#fff" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  ) : (
    <svg width={size} height={size} viewBox="0 0 20 20" aria-label="failed"><circle cx="10" cy="10" r="9" fill="var(--bad)" /><path d="M7 7l6 6M13 7l-6 6" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" /></svg>
  )

export const Flame = () => (
  <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.5c.6 3-1.6 4.4-2.8 6.2C6 9.4 5.5 11 5.5 12.5A4.5 4.5 0 0 0 10 17a4.5 4.5 0 0 0 4.5-4.5c0-2.2-1.2-3.3-1.9-4.6-.3 1.4-1 2.2-1.9 2.5.6-3.5-.2-6.6-.7-8.9z" fill="var(--attack)" /></svg>
)

export const Lock = () => (
  <svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><rect x="4" y="9" width="12" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.7" /><path d="M7 9V6.5a3 3 0 0 1 6 0V9" fill="none" stroke="currentColor" strokeWidth="1.7" /></svg>
)

// small toast used after copy actions
let pushToast: (m: string) => void = () => {}
export const toast = (m: string) => pushToast(m)
export function Toaster() {
  const [msg, setMsg] = useState('')
  useEffect(() => {
    pushToast = (m) => { setMsg(m); setTimeout(() => setMsg(''), 2200) }
  }, [])
  return msg ? <div className="toast" role="status">{msg}</div> : null
}

export async function copy(text: string, done = 'Copied') {
  try { await navigator.clipboard.writeText(text); toast(done) } catch { toast('Copy was blocked here; select the text and copy it manually') }
}

export const fmtBytes = (n: number) => n.toLocaleString('en-US')
