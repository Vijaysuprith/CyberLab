import { useState } from 'react'
import { api, atLeast, useSession } from '../../lib/backend'
import { ago, ErrorLine, ReportButton, RoleBadge, useAction, useRpc, UserLink } from './shared'
import { ModerateBtn } from './Ideas'

type Review = { user_id: string; name: string; role: 'student'; rating: number; difficulty: string; body: string; hidden: boolean; created_at: string }
export type Ratings = Record<string, { avg: number; n: number }>

export const Stars = ({ n, size = 15 }: { n: number; size?: number }) => (
  <span className="stars" aria-label={`${n} out of 5`}>
    {[1, 2, 3, 4, 5].map((i) => (
      <svg key={i} width={size} height={size} viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" fill={i <= Math.round(n) ? 'var(--star)' : 'var(--panel-2)'} /></svg>
    ))}
  </span>
)

const Star = ({ on, size }: { on: boolean; size: number }) => (
  <svg width={size} height={size} viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.5 5.3 5.8.7-4.3 4 1.1 5.7L10 14.7l-5.1 2.8 1.1-5.7-4.3-4 5.8-.7z" fill={on ? 'var(--star)' : 'var(--panel-2)'} /></svg>
)

/** Ratings for the problem list; empty when signed out. */
export function useRatings(): Ratings {
  const s = useSession()
  const { data } = useRpc<Ratings>('rating_summary', {}, [s.me?.id])
  return s.me && data ? data : {}
}

export function ReviewsTab({ slug }: { slug: string }) {
  const s = useSession()
  const { data, error, reload } = useRpc<Review[]>('list_reviews', { p_slug: slug }, [s.me?.id])
  if (!s.me) return (<><h2>Reviews</h2><p className="muted">Sign in to read and write reviews.</p><a className="btn small primary" href="#login">Sign in</a></>)
  const list = data ?? []
  const shown = list.filter((r) => !r.hidden)
  const avg = shown.length ? shown.reduce((a, r) => a + r.rating, 0) / shown.length : 0
  const mine = list.find((r) => r.user_id === s.me!.id)
  const admin = atLeast(s.me, 'admin')
  const diff = (d: string) => shown.filter((r) => r.difficulty === d).length
  return (
    <>
      <h2>Reviews</h2>
      {shown.length > 0 ? (
        <div className="rev-sum">
          <b>{avg.toFixed(1)}</b><Stars n={avg} size={18} /><span className="muted">{shown.length} {shown.length === 1 ? 'review' : 'reviews'}</span>
          <span className="muted small">Difficulty: {diff('too easy')} too easy, {diff('about right')} about right, {diff('too hard')} too hard</span>
        </div>
      ) : <p className="muted">No reviews yet.</p>}
      <ReviewForm slug={slug} mine={mine} onDone={reload} />
      <ErrorLine msg={error} />
      {list.map((r) => (
        <div key={r.user_id} className={`comment ${r.hidden ? 'is-hidden' : ''}`}>
          <div className="c-h"><b><UserLink id={r.user_id} name={r.name} /></b><RoleBadge role={r.role} /><Stars n={r.rating} /><span className="muted small">{r.difficulty}, {ago(r.created_at)}</span>{r.hidden && <span className="status st-declined">Hidden</span>}</div>
          {r.body && <p style={{ margin: 0 }}>{r.body}</p>}
          <div className="row-actions">
            {r.user_id !== s.me!.id && <ReportButton kind="review" id={`${r.user_id}/${slug}`} />}
            {admin && <ModerateBtn kind="review" id={`${r.user_id}/${slug}`} hidden={r.hidden} onDone={reload} />}
          </div>
        </div>
      ))}
    </>
  )
}

function ReviewForm({ slug, mine, onDone }: { slug: string; mine?: Review; onDone: () => void }) {
  const [rating, setRating] = useState(mine?.rating ?? 0)
  const [difficulty, setDifficulty] = useState(mine?.difficulty ?? 'about right')
  const [body, setBody] = useState(mine?.body ?? '')
  const [saved, setSaved] = useState(false)
  const a = useAction()
  const save = () => a.run(async () => {
    const b = await api()
    try {
      if (mine) await b.update('reviews', { user_id: mine.user_id, slug }, { rating, difficulty, body: body.trim() })
      else await b.insert('reviews', { slug, rating, difficulty, body: body.trim() })
    } catch (e) {
      if (/row-level security|permission/i.test(String(e))) throw new Error('Submit at least one attempt on this challenge before reviewing it.')
      throw e
    }
  }, () => { setSaved(true); onDone() })
  return (
    <form className="review-form" onSubmit={(e) => { e.preventDefault(); save() }}>
      <b>{mine ? 'Your review' : 'Rate this challenge'}</b>
      <div className="star-pick" role="radiogroup" aria-label="Rating">
        {[1, 2, 3, 4, 5].map((i) => (
          <button type="button" key={i} role="radio" aria-checked={rating === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => { setRating(i); setSaved(false) }}>
            <Star on={i <= rating} size={24} />
          </button>
        ))}
      </div>
      <div className="seg" role="group" aria-label="Difficulty">
        {['too easy', 'about right', 'too hard'].map((d) => <button type="button" key={d} aria-pressed={difficulty === d} onClick={() => { setDifficulty(d); setSaved(false) }}>{d}</button>)}
      </div>
      <textarea rows={3} value={body} onChange={(e) => { setBody(e.target.value); setSaved(false) }} maxLength={1000} placeholder="What helped, what confused you? (optional)" aria-label="Review" />
      <div><button className="btn small primary" disabled={a.busy || rating === 0}>{mine ? 'Update review' : 'Post review'}</button>{saved && <span className="ok-line"> Saved</span>}</div>
      <ErrorLine msg={a.error} />
    </form>
  )
}
