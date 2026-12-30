// Achievement cards on your Rewards tab, and the public page that checks a shared card (?verify=<user>~<id>).
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import { achievements, achievementById, linkedinAddUrl, linkedinShareUrl, postText, verifyUrl, type Achievement, type Solve } from '../lib/achievements'
import { domainOf, loadPacks, packsStore } from '../content/challenges'
import { useRpc, ErrorLine } from './community/shared'
import { copy } from './ui'
import './achievements.css'

const TIER: Record<Achievement['tier'], [string, string]> = {
  bronze: ['#b86b2e', '#f3c9a2'], silver: ['#7c8aa5', '#e3e8f2'], gold: ['#c89211', '#ffe08a'], platinum: ['#3b8fb0', '#bdf0ff'],
}
const FIELD_INK: Record<string, string> = { cyber: '#5b78ff', data: '#f27ac4', dsa: '#ffb547', cloud: '#43d39e' }
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const day = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '')

/** the card as an SVG string, 1200 x 627 (LinkedIn's link-image shape), so it can be shown and downloaded as a PNG */
export function cardSvg(a: Achievement, name: string, url: string) {
  const [dark, light] = TIER[a.tier]
  const ink = a.field ? FIELD_INK[a.field] : '#ffc340'
  const field = a.field ? domainOf(a.field).name : 'All fields'
  // wrap the title into at most two lines that stay clear of the badge on the right
  const lines: string[] = ['']
  for (const w of a.title.split(' ')) {
    if ((lines[lines.length - 1] + ' ' + w).trim().length > 22 && lines[lines.length - 1]) lines.push(w)
    else lines[lines.length - 1] = (lines[lines.length - 1] + ' ' + w).trim()
  }
  const shown = lines.slice(0, 2)
  if (lines.length > 2) shown[1] += '…'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 627" width="1200" height="627">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0a0e26"/><stop offset="1" stop-color="#16205a"/></linearGradient></defs>
  <rect width="1200" height="627" fill="url(#g)"/>
  <rect x="0" y="0" width="14" height="627" fill="${ink}"/>
  <text x="70" y="96" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="700" fill="#ffffff">&lt;/&gt; SkillDeck</text>
  <text x="70" y="142" font-family="Segoe UI, Arial, sans-serif" font-size="24" fill="#a9b0d6">Practice milestone · ${esc(field)}</text>
  ${shown.map((l, i) => `<text x="70" y="${250 + i * 72}" font-family="Segoe UI, Arial, sans-serif" font-size="62" font-weight="800" fill="#ffffff">${esc(l)}</text>`).join('')}
  <text x="70" y="${shown.length > 1 ? 400 : 330}" font-family="Segoe UI, Arial, sans-serif" font-size="30" fill="#eceffd">${esc(name)}</text>
  <text x="70" y="${shown.length > 1 ? 446 : 376}" font-family="Segoe UI, Arial, sans-serif" font-size="24" fill="#a9b0d6">Reached ${esc(day(a.reachedAt))}</text>
  <circle cx="1010" cy="250" r="118" fill="${dark}"/><circle cx="1010" cy="250" r="96" fill="none" stroke="${light}" stroke-width="10"/>
  <text x="1010" y="268" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="54" font-weight="800" fill="#ffffff">${a.need}</text>
  <text x="1010" y="408" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="24" font-weight="700" fill="${light}">${a.tier.toUpperCase()}</text>
  <text x="70" y="540" font-family="Segoe UI, Arial, sans-serif" font-size="22" fill="#a9b0d6">Check it: ${esc(url.replace(/^https?:\/\//, ''))}</text>
  <text x="70" y="578" font-family="Segoe UI, Arial, sans-serif" font-size="18" fill="#7d86b8">Practice on SkillDeck, a learning community. Not a certificate or a grade.</text>
</svg>`
}

async function downloadPng(svg: string, file: string) {
  const img = new Image()
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)
  await img.decode()
  const c = document.createElement('canvas')
  c.width = 1200; c.height = 627
  c.getContext('2d')!.drawImage(img, 0, 0)
  const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/png'))
  if (!blob) return
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = file
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 2000)
}

const CardImage = ({ svg, label }: { svg: string; label: string }) => (
  <img className="ach-img" src={'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg)} alt={label} width={600} height={314} />
)

/** Your achievement cards (Rewards tab): reached ones first, with share and download buttons; then what is next. */
export function AchievementCards({ userId, name, solved }: { userId: string; name: string; solved: Solve[] }) {
  const v = useSyncExternalStore(packsStore.subscribe, packsStore.get)
  useEffect(() => { loadPacks() }, [])
  const list = useMemo(() => achievements(solved), [solved, v]) // tracks need every pack loaded
  const got = list.filter((a) => a.got).reverse()
  const next = list.filter((a) => !a.got && a.have > 0).sort((a, b) => b.have / b.need - a.have / a.need).slice(0, 4)
  const [open, setOpen] = useState<string | null>(got[0]?.id ?? null)
  const cur = got.find((a) => a.id === open)
  return (
    <section className="ach">
      <h2>Achievement cards</h2>
      <p className="muted">Share a practice milestone on LinkedIn. Each card links to a public page that checks it against SkillDeck's records, so anyone can see it is real. They celebrate practice: they are not certificates.</p>
      {got.length === 0 && <p className="muted">Your first card arrives at 5 solves in a field. {next[0] ? `Closest: ${next[0].title} (${next[0].have} of ${next[0].need}).` : 'Solve a challenge to start.'}</p>}
      {got.length > 0 && (
        <div className="ach-wrap">
          <div className="ach-list" role="listbox" aria-label="Your achievements">
            {got.map((a) => (
              <button key={a.id} role="option" aria-selected={a.id === open} className={`ach-item t-${a.tier}`} onClick={() => setOpen(a.id)}>
                <b>{a.title}</b><span className="muted small">{day(a.reachedAt)}</span>
              </button>
            ))}
          </div>
          {cur && <CardActions a={cur} userId={userId} name={name} />}
        </div>
      )}
      {next.length > 0 && (
        <>
          <h3 className="sub">Next up</h3>
          <div className="ach-next">
            {next.map((a) => <div key={a.id} className="ach-prog"><span>{a.title}</span><progress max={a.need} value={a.have} aria-label={`${a.have} of ${a.need}`} /><span className="muted small">{a.have} / {a.need}</span></div>)}
          </div>
        </>
      )}
    </section>
  )
}

function CardActions({ a, userId, name }: { a: Achievement; userId: string; name: string }) {
  const url = verifyUrl(userId, a.id)
  const svg = cardSvg(a, name, url)
  return (
    <div className="ach-card">
      <CardImage svg={svg} label={`Achievement card: ${a.title}, ${name}`} />
      <p className="small muted">{a.detail}</p>
      <div className="tags">
        <a className="btn small primary" href={linkedinShareUrl(url)} target="_blank" rel="noreferrer">Share on LinkedIn</a>
        <a className="btn small" href={linkedinAddUrl(a, userId)} target="_blank" rel="noreferrer">Add to LinkedIn profile</a>
        <button className="btn small" onClick={() => copy(postText(a, url), 'Post text copied')}>Copy post text</button>
        <button className="btn small" onClick={() => downloadPng(svg, `skilldeck-${a.id}.png`)}>Download image</button>
        <button className="btn small" onClick={() => copy(url, 'Check link copied')}>Copy check link</button>
      </div>
      <p className="small muted">"Add to LinkedIn profile" opens LinkedIn's form for Licenses &amp; certifications with this milestone filled in; you review it before saving. Tip: LinkedIn's share box takes only the link, so paste the copied post text yourself.</p>
    </div>
  )
}

/** Public check page for a shared card. Works signed out. */
export function VerifyPage({ token }: { token: string }) {
  const [userId, id] = token.split('~')
  const ok = /^[0-9a-f-]{36}$/.test(userId ?? '') && /^[a-z0-9-]{3,60}$/.test(id ?? '')
  const { data, error, loading } = useRpc<{ id: string; display_name: string; created_at: string; solved: Solve[] } | null>('achievement_card', { p_user: ok ? userId : '00000000-0000-0000-0000-000000000000' }, [token])
  const [ready, setReady] = useState(false)
  useEffect(() => { let live = true; loadPacks().then(() => { if (live) setReady(true) }); return () => { live = false } }, [])
  const a = data && ready ? achievementById(data.solved, id) : undefined
  return (
    <div className="wrap ach-verify" style={{ paddingBottom: 56 }}>
      <div className="page-h"><h1>Check an achievement card</h1></div>
      {!ok && <p className="form-err">This check link is not complete. Ask the member for the link from their card.</p>}
      <ErrorLine msg={error} />
      {ok && !error && (loading || !ready) && <p className="muted">Checking SkillDeck's records…</p>}
      {ok && !loading && !error && data === null && ready && <p className="form-err">No member matches this link.</p>}
      {data && ready && !a && <p className="form-err">This card does not exist.</p>}
      {data && a && (
        <div className={`ach-result ${a.got ? 'yes' : 'no'}`} role="status">
          {a.got ? (
            <>
              <p className="ach-stamp">Checked: this milestone is real</p>
              <CardImage svg={cardSvg(a, data.display_name, verifyUrl(data.id, a.id))} label={`Achievement card: ${a.title}, ${data.display_name}`} />
              <p><b>{data.display_name}</b> reached <b>{a.title}</b> on {day(a.reachedAt)}. {a.detail}</p>
            </>
          ) : (
            <>
              <p className="ach-stamp">Not reached</p>
              <p>SkillDeck's records show <b>{data.display_name}</b> at {a.have} of {a.need} for "{a.title}".{a.id.startsWith('track-') ? ' Tracks can grow when new challenges are added, so a finished track can need a few more solves later.' : ''}</p>
            </>
          )}
          <p className="small muted">Checked {new Date().toLocaleString('en-IN')} against solves stored on SkillDeck. SkillDeck is a practice community: milestones count practice challenges passed, and are not a certificate, grade or job qualification. Solves are checked in the learner's browser today.</p>
          <a className="btn" href="#home">What is SkillDeck?</a>
        </div>
      )}
    </div>
  )
}
