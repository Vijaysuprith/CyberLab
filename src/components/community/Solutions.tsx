import { useEffect, useRef, useState } from 'react'
import { api, atLeast, useSession, type Role } from '../../lib/backend'
import { progress } from '../../lib/store'
import { attemptsSaved } from '../../lib/sync'
import { ago, ErrorLine, ReportButton, RoleBadge, useAction, useRpc, UserLink } from './shared'
import { ModerateBtn } from './Ideas'

interface Sol { user_id: string; name: string; role: Role; language: string; code: string; explanation: string; hidden: boolean; created_at: string; votes: number; voted: boolean }

// An open share form survives switching to another tab and back (per challenge, until the page reloads).
const openForms = new Map<string, { code: string; explanation: string }>()

export function SolutionsTab({ slug, solvedLocally }: { slug: string; solvedLocally: boolean }) {
  const s = useSession()
  const { data, error, reload } = useRpc<{ can_read: boolean; items: Sol[] }>('list_solutions', { p_slug: slug }, [s.me?.id], true)
  const { data: count } = useRpc<number>('solution_count', { p_slug: slug }, [s.me?.id], true)
  // Just solved here: the solve may still be on its way to the account, so wait for it and ask again.
  const [checking, setChecking] = useState(false)
  const tries = useRef(0)
  useEffect(() => {
    if (!s.me || !solvedLocally || !data || data.can_read || tries.current >= 3) return
    tries.current++
    setChecking(true)
    let live = true
    attemptsSaved().then(() => new Promise((r) => setTimeout(r, 400 * tries.current))).then(() => { if (live) return reload() }).finally(() => live && setChecking(false))
    return () => { live = false }
  }, [s.me, solvedLocally, data, reload])
  if (!s.me) return (<><h2>Solutions</h2><p className="muted">Sign in to share and read solutions.</p><a className="btn small primary" href="#login">Sign in</a></>)
  if (!data) return (<><h2>Solutions</h2>{error ? <ErrorLine msg={error} /> : <p className="muted">Loading solutions…</p>}</>)
  if (!data.can_read) {
    return (
      <>
        <h2>Solutions</h2>
        {solvedLocally && checking
          ? <p className="muted">Saving your solve to your account, then the solutions open…</p>
          : <div className="locked"><b>{count ?? 0} {count === 1 ? 'person has' : 'people have'} shared a solution.</b><span>{solvedLocally ? 'Your solve has not reached your account yet. Check your connection and open this tab again.' : 'Solve the challenge to read them. No spoilers.'}</span></div>}
      </>
    )
  }
  const mine = data.items.find((x) => x.user_id === s.me!.id)
  const admin = atLeast(s.me, 'admin')
  return (
    <>
      <h2>Solutions</h2>
      <ShareForm key={`${slug}:${mine?.created_at ?? 'new'}`} slug={slug} mine={mine} onDone={reload} />
      <ErrorLine msg={error} />
      {data.items.length === 0 && <p className="muted">No one has shared a solution yet. Be the first.</p>}
      {data.items.map((x) => (
        <article key={x.user_id} className={`solution ${x.hidden ? 'is-hidden' : ''}`}>
          <div className="c-h">
            <SolVote x={x} slug={slug} mine={x.user_id === s.me!.id} onDone={reload} />
            <b><UserLink id={x.user_id} name={x.name} /></b>{x.role !== 'student' && <RoleBadge role={x.role} />}
            <span className="muted small">{ago(x.created_at)}</span>{x.hidden && <span className="status st-declined">Hidden</span>}
          </div>
          {x.explanation && <p>{x.explanation}</p>}
          <pre>{x.code}</pre>
          <div className="row-actions">
            {x.user_id !== s.me!.id && <ReportButton kind="solution" id={`${x.user_id}/${slug}`} />}
            {admin && <ModerateBtn kind="solution" id={`${x.user_id}/${slug}`} hidden={x.hidden} onDone={reload} />}
          </div>
        </article>
      ))}
    </>
  )
}

function SolVote({ x, slug, mine, onDone }: { x: Sol; slug: string; mine: boolean; onDone: () => void }) {
  const s = useSession()
  const a = useAction()
  return (
    <button className={`vote inline ${x.voted ? 'on' : ''}`} disabled={mine || a.busy} aria-pressed={x.voted} title={mine ? 'Your solution' : 'Upvote'}
      onClick={() => a.run(async () => {
        const b = await api()
        if (x.voted) await b.remove('solution_votes', { author_id: x.user_id, slug, user_id: s.me!.id })
        else await b.insert('solution_votes', { author_id: x.user_id, slug })
      }, onDone)}>
      <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2l5 7H2z" fill="currentColor" /></svg><b>{x.votes}</b>
    </button>
  )
}

function ShareForm({ slug, mine, onDone }: { slug: string; mine?: Sol; onDone: () => void }) {
  const kept = openForms.get(slug)
  const [open, setOpenRaw] = useState(!!kept)
  const [code, setCode] = useState(kept?.code ?? mine?.code ?? progress.get().drafts[slug] ?? '')
  const [explanation, setExplanation] = useState(kept?.explanation ?? mine?.explanation ?? '')
  const a = useAction()
  const setOpen = (v: boolean) => {
    if (v) { setCode(mine?.code ?? progress.get().drafts[slug] ?? ''); setExplanation(mine?.explanation ?? ''); openForms.set(slug, { code: mine?.code ?? progress.get().drafts[slug] ?? '', explanation: mine?.explanation ?? '' }) }
    else openForms.delete(slug)
    setOpenRaw(v)
  }
  // remember what is typed so a tab switch does not lose it
  useEffect(() => { if (open) openForms.set(slug, { code, explanation }) }, [open, slug, code, explanation])
  if (!open) return <p><button className="btn small primary" onClick={() => setOpen(true)}>{mine ? 'Edit your solution' : 'Share your solution'}</button></p>
  return (
    <form className="review-form" onSubmit={(e) => { e.preventDefault(); a.run(async () => {
      const b = await api()
      if (mine) await b.update('solutions', { user_id: mine.user_id, slug }, { code, explanation: explanation.trim() })
      else await b.insert('solutions', { slug, code, explanation: explanation.trim() })
    }, () => { setOpen(false); onDone() }) }}>
      <label>How it works (optional)<textarea rows={3} value={explanation} onChange={(e) => setExplanation(e.target.value)} maxLength={3000} placeholder="The key idea in a few sentences" /></label>
      <label>Code<textarea rows={12} className="mono" value={code} onChange={(e) => setCode(e.target.value)} maxLength={20000} /></label>
      <div className="tags">
        <button className="btn small primary" disabled={a.busy || !code.trim()}>{mine ? 'Save' : 'Share'}</button>
        <button type="button" className="btn small" onClick={() => setOpen(false)}>Cancel</button>
        {mine && <button type="button" className="link-btn danger" onClick={() => a.run(async () => (await api()).remove('solutions', { user_id: mine.user_id, slug }), () => { setOpen(false); onDone() })}>Delete</button>}
      </div>
      <ErrorLine msg={a.error} />
    </form>
  )
}
