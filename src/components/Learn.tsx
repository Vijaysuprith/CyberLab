import { useEffect, useMemo, useState } from 'react'
import { bySlug } from '../content/challenges'
import { GLOSSARY, termById, type Term } from '../content/glossary'
import { CAREERS, CAREER_REFS, EVERY_EMPLOYER, INTERVIEW_STAGES, type CareerField, type Question } from '../content/careers'
import { useField } from '../lib/field'
import './learn.css'

type TermField = Term['field']
type Filter = TermField | 'all'

const FIELD_NAMES: Record<TermField, string> = { cyber: 'Security', data: 'Data & ML', dsa: 'DSA', general: 'General' }
const FILTERS: Filter[] = ['all', 'cyber', 'data', 'dsa', 'general']

const humanise = (slug: string) => slug.replace(/^dsa-/, '').replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase())
const challengeName = (slug: string) => bySlug(slug)?.title ?? humanise(slug)
const letterOf = (t: Term) => {
  const c = t.term[0].toUpperCase()
  return c >= 'A' && c <= 'Z' ? c : '#'
}

/* ---------- Glossary ---------- */

function TermLinks({ t }: { t: Term }) {
  if (!t.challenge && !t.visual) return null
  return (
    <p className="lg-go">
      {t.challenge && <a className="btn small" href={`#c-${t.challenge}`}>Practise it: {challengeName(t.challenge)}</a>}
      {t.visual && <a className="btn small" href={`#algo-${t.visual}`}>See it animated</a>}
    </p>
  )
}

function TermRow({ t, open, onToggle }: { t: Term; open: boolean; onToggle: () => void }) {
  const related = (t.related ?? []).map(termById).filter((x): x is Term => !!x)
  return (
    <li className={`lg-term${open ? ' open' : ''}`} id={`term-${t.id}`}>
      <button className="lg-head" aria-expanded={open} aria-controls={`term-body-${t.id}`} onClick={onToggle}>
        <span className="lg-name">
          <b>{t.term}</b>
          {t.aka && t.aka.length > 0 && <span className="muted lg-aka">also {t.aka.slice(0, 3).join(', ')}</span>}
        </span>
        <span className="lg-short">{t.short}</span>
        <span className={`lg-field f-${t.field}`}>{FIELD_NAMES[t.field]}</span>
      </button>
      {open && (
        <div className="lg-body" id={`term-body-${t.id}`}>
          <p>{t.long}</p>
          {t.example && <div className="lg-ex"><span>Example</span><p>{t.example}</p></div>}
          {related.length > 0 && (
            <p className="lg-rel">
              <span className="muted">Related:</span>
              {related.map((r) => <a key={r.id} href={`#term-${r.id}`}>{r.term}</a>)}
            </p>
          )}
          <TermLinks t={t} />
        </div>
      )}
    </li>
  )
}

function Glossary({ focus }: { focus?: string }) {
  const field = useField()
  const focused = focus ? termById(focus) : undefined
  const initial: Filter = focused ? focused.field : field === 'cloud' ? 'all' : field
  const [filter, setFilter] = useState<Filter>(initial)
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<Set<string>>(() => new Set(focused ? [focused.id] : []))

  // Deep link: scroll to the focused term. TermPage remounts per id, so state above starts right.
  useEffect(() => {
    if (!focused) return
    const raf = requestAnimationFrame(() => document.getElementById(`term-${focused.id}`)?.scrollIntoView({ block: 'start' }))
    return () => cancelAnimationFrame(raf)
  }, [focused])

  const groups = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const list = GLOSSARY.filter(
      (t) =>
        (filter === 'all' || t.field === filter) &&
        (!needle || [t.term, t.short, ...(t.aka ?? [])].some((s) => s.toLowerCase().includes(needle))),
    ).sort((a, b) => a.term.localeCompare(b.term, 'en', { sensitivity: 'base' }))
    const by = new Map<string, Term[]>()
    for (const t of list) {
      const k = letterOf(t)
      by.set(k, [...(by.get(k) ?? []), t])
    }
    return [...by.entries()]
  }, [q, filter])

  const toggle = (id: string) =>
    setOpen((s) => {
      const n = new Set(s)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
  const count = groups.reduce((s, [, l]) => s + l.length, 0)

  return (
    <div className="wrap lg">
      <div className="page-h">
        <h1>Glossary</h1>
        <p>Plain-English definitions of the words you meet in security, data and DSA, each with an example and, where there is one, a challenge to practise it or an animation that shows it.</p>
      </div>
      <div className="filters">
        <input type="search" placeholder="Search terms" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search terms" />
        <div className="seg lg-seg" role="group" aria-label="Field">
          {FILTERS.map((f) => (
            <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? 'All' : FIELD_NAMES[f]}</button>
          ))}
        </div>
      </div>
      {groups.length > 1 && (
        <nav className="lg-az" aria-label="Jump to letter">
          {groups.map(([k]) => (
            <button key={k} onClick={() => document.getElementById(`lg-${k}`)?.scrollIntoView({ block: 'start' })}>{k}</button>
          ))}
        </nav>
      )}
      <p className="muted lg-count">{count} {count === 1 ? 'term' : 'terms'}</p>
      {count === 0 ? (
        <div className="empty">No terms match. Try a shorter search or pick All.</div>
      ) : (
        groups.map(([k, list]) => (
          <section className="lg-group" key={k} id={`lg-${k}`} aria-label={k}>
            <h2 className="lg-letter">{k}</h2>
            <ul className="lg-list">
              {list.map((t) => <TermRow key={t.id} t={t} open={open.has(t.id)} onToggle={() => toggle(t.id)} />)}
            </ul>
          </section>
        ))
      )}
    </div>
  )
}

export function GlossaryPage() {
  return <Glossary />
}

/** Route #term-<id>: the glossary, scrolled to and expanded on that term. */
export function TermPage({ id }: { id: string }) {
  return <Glossary key={id} focus={id} />
}

/* ---------- Key terms box for challenge pages ---------- */

// Words too common in ordinary sentences to be worth flagging as glossary terms.
const SKIP = new Set(['set', 'list', 'sort', 'mean', 'average', 'target', 'label', 'memo', 'caching', 'scaling', 'loss', 'shell', 'terminal', 'commit', 'endpoint', 'edge', 'vertex', 'deque', 'hash', 'forensics', 'logs', 'log', 'feature', 'features', 'tree', 'graph', 'port', 'ports', 'key exchange', 'leakage', 'anomaly'])
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// Spaces and hyphens are interchangeable: 'brute force' matches 'brute-force'.
const pat = (s: string) => esc(s).replace(/[\s-]+/g, '[\\s-]+')

const MATCHERS = GLOSSARY.map((t) => {
  const names = [t.term, ...(t.aka ?? [])].filter((n) => n.length >= 2 && !SKIP.has(n.toLowerCase()))
  if (names.length === 0) return null
  names.sort((a, b) => b.length - a.length)
  return { t, re: new RegExp(`(?<![A-Za-z0-9])(?:${names.map(pat).join('|')})(?![A-Za-z0-9])`, 'i') }
}).filter((m): m is { t: Term; re: RegExp } => !!m)

export function KeyTerms({ text }: { text: string[] }) {
  const found = useMemo(() => {
    const body = text.join('\n')
    return MATCHERS.map(({ t, re }) => ({ t, at: body.search(re) }))
      .filter((x) => x.at >= 0)
      .sort((a, b) => a.at - b.at)
      .slice(0, 8)
      .map((x) => x.t)
  }, [text])
  if (found.length === 0) return null
  return (
    <aside className="keyterms" aria-label="Key terms">
      <h3>Key terms</h3>
      <dl>
        {found.map((t) => (
          <div key={t.id}>
            <dt><a href={`#term-${t.id}`}>{t.term}</a></dt>
            <dd>{t.short}</dd>
          </div>
        ))}
      </dl>
    </aside>
  )
}

/* ---------- Careers ---------- */

export function QLinks({ q }: { q: Question }) {
  const term = q.term ? termById(q.term) : undefined
  if (!q.challenge && !q.visual && !term) return null
  return (
    <p className="cr-links">
      {q.challenge && <a href={`#c-${q.challenge}`}>Practise: {challengeName(q.challenge)}</a>}
      {q.visual && <a href={`#algo-${q.visual}`}>See it animated</a>}
      {term && <a href={`#term-${term.id}`}>Glossary: {term.term}</a>}
    </p>
  )
}

export function CareersPage() {
  const field = useField()
  const [tab, setTab] = useState<CareerField>(field === 'cloud' ? 'cyber' : field)
  const cur = CAREERS.find((c) => c.field === tab) ?? CAREERS[0]
  return (
    <div className="wrap cr">
      <div className="page-h">
        <h1>Careers</h1>
        <p>What people in each role actually do, what employers look for, and questions that commonly come up in interviews, with short model answers. Use the answers to check your understanding, not to memorise.</p>
        <p><a className="btn primary small" href="#interview">Try interview mode</a></p>
      </div>
      <div className="filters">
        <div className="seg" role="group" aria-label="Field">
          {CAREERS.map((c) => (
            <button key={c.field} aria-pressed={tab === c.field} onClick={() => setTab(c.field)}>{c.name}</button>
          ))}
        </div>
      </div>
      <p className="cr-intro">{cur.intro}</p>

      <div className="cr-roles">
        {cur.roles.map((r) => (
          <article className="cr-role" key={r.id} id={`role-${r.id}`}>
            <h2>{r.title}</h2>
            <p>{r.day}</p>
            <div className="cr-cols">
              <div>
                <h3>Skills employers expect</h3>
                <ul>{r.skills.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
              <div>
                <h3>Common tools</h3>
                <ul>{r.tools.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
              <div>
                <h3>Ways in</h3>
                <ul>{r.paths.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>
            </div>
            <div className="cr-qbar">
              <h3 className="cr-qh">Interview questions</h3>
              <a className="btn small" href={`#interview-${r.id}`}>Practise in interview mode</a>
            </div>
            <div className="cr-qs">
              {r.questions.map((q) => (
                <details key={q.q}>
                  <summary>
                    <span>{q.q}</span>
                    <span className={`tag lvl-${q.level}`}>{q.level}</span>
                  </summary>
                  <div className="cr-a">
                    <p>{q.a}</p>
                    <QLinks q={q} />
                  </div>
                </details>
              ))}
            </div>
          </article>
        ))}
      </div>

      <section className="cr-general">
        <h2>What every employer expects</h2>
        <div className="cr-grid">
          {EVERY_EMPLOYER.map((x) => (
            <div className="cr-card" key={x.title}><h3>{x.title}</h3><p>{x.text}</p></div>
          ))}
        </div>
      </section>

      <section className="cr-general">
        <h2>How interviews usually run</h2>
        <p className="muted">The exact rounds vary by company and role; this is the common shape.</p>
        <ol className="cr-stages">
          {INTERVIEW_STAGES.map((x) => (
            <li key={x.title}><h3>{x.title}</h3><p>{x.text}</p></li>
          ))}
        </ol>
      </section>

      <section className="cr-general cr-refs">
        <h2>Further reading</h2>
        <ul>
          {CAREER_REFS.map((r) => <li key={r.url}><a href={r.url} target="_blank" rel="noreferrer">{r.label}</a></li>)}
        </ul>
      </section>
    </div>
  )
}
