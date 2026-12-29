// Community challenges: written in the in-app editor (Dashboard > Drafts), checked in the browser, published by
// an admin, then served from the database (migration 0009). They join CHALLENGES at runtime, so the problem
// list, challenge pages, dashboards and leaderboards treat them like built-in ones.
import { useSyncExternalStore } from 'react'
import { CHALLENGES, type Challenge, type Domain, type Kind, type Level, type Question, type Side } from '../content/challenges'
import { api } from './backend'

/** What a draft holds in its `content` column. */
export interface DraftContent {
  domain?: Domain; side?: Side; track?: string; level?: Level; minutes?: number; kind?: Kind
  summary?: string
  lesson?: string[]
  hood?: { text: string[] }
  task?: { statement: string[]; example?: string; rules: string[] }
  hints?: string[]
  flip?: { title: string; points: string[] }
  industry?: { incidents: { name: string; year: string; text: string; url?: string }[]; tools: string[]; refs: { label: string; url: string }[] }
  editorial?: string[]
  starter?: string; tests?: string; solution?: string
  lab?: { target: string[] } // kind lab
  evidence?: { name: string; csv: string }; questions?: Question[]; answers?: string[] // kind investigate (answers never leave the database once published)
  // set by "adopt into draft" from an idea
  scenario?: string; example?: string; credit?: string
}

type Row = { id: number; slug: string; title: string; author: string; author_id: string; credit: string | null; content: DraftContent }

const code = new Map<string, { starter: string; tests: string }>()
/** starter and tests for a community challenge (built-in ones live in src/content/<slug>/) */
export const communityCode = (slug: string) => code.get(slug)

export function toChallenge(slug: string, title: string, c: DraftContent, meta?: Challenge['community']): Challenge {
  const level = c.level ?? 'Easy'
  return {
    slug, title, domain: c.domain ?? 'cyber', side: c.side ?? 'defence', kind: c.kind ?? 'code', track: c.track ?? '', level,
    points: level === 'Easy' ? 100 : level === 'Medium' ? 200 : 300, minutes: Number(c.minutes) || 0, live: true,
    summary: c.summary ?? '', lesson: c.lesson, hood: c.hood, task: c.task, hints: c.hints, flip: c.flip,
    industry: c.industry && { incidents: c.industry.incidents ?? [], tools: c.industry.tools ?? [], refs: c.industry.refs ?? [] },
    editorial: c.editorial, community: meta,
    ...(c.kind === 'lab' ? { lab: { target: c.lab?.target ?? [] } } : {}),
    ...(c.kind === 'investigate' ? { evidence: { name: c.evidence?.name ?? 'evidence.csv', csv: c.evidence?.csv ?? '', questions: c.questions ?? [] } } : {}),
  }
}

/** marks answers to a community investigate challenge in the database (check_answers, migration 0010) */
export async function checkAnswers(slug: string, answers: string[]): Promise<boolean[]> {
  return (await (await api()).rpc<boolean[]>('check_answers', { p_slug: slug, p_answers: answers })) ?? []
}

/** for the editor's preview: lets the code workspace find a draft's starter and tests */
export function registerCode(slug: string, starter: string, tests: string) { code.set(slug, { starter, tests }) }

// a community challenge can fill a "coming soon" placeholder with the same id; keep the placeholder to put back
const placeholders = new Map<string, Challenge>()

let version = 0
const subs = new Set<() => void>()
const bump = () => { version++; subs.forEach((f) => f()) }
export const useCommunityVersion = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f) } }, () => version)

export async function loadCommunity() {
  let rows: Row[]
  try { rows = (await (await api()).rpc<Row[]>('published_challenges')) ?? [] } catch { return } // older database: nothing to add
  for (let i = CHALLENGES.length - 1; i >= 0; i--) {
    const c = CHALLENGES[i]
    if (!c.community) continue
    const ph = placeholders.get(c.slug)
    if (ph) CHALLENGES[i] = ph
    else CHALLENGES.splice(i, 1)
  }
  for (const r of rows) {
    const ch = toChallenge(r.slug, r.title, r.content, { id: r.id, author: r.author, authorId: r.author_id, credit: r.credit })
    const at = CHALLENGES.findIndex((c) => c.slug === r.slug)
    if (at >= 0 && CHALLENGES[at].live) continue // never shadow a built-in challenge
    if (at >= 0) { placeholders.set(r.slug, CHALLENGES[at]); CHALLENGES[at] = ch } // fills a "coming soon" slot
    else CHALLENGES.push(ch)
    code.set(r.slug, { starter: r.content.starter ?? '', tests: r.content.tests ?? '' })
  }
  bump()
}
