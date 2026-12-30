// Achievement cards: practice milestones worked out from a member's solved challenges, as stored on the server.
// They celebrate practice on SkillDeck. They are not certificates and make no claim about skill or employability.
import { CHALLENGES, TRACKS, DOMAINS, domainOf, type Domain } from '../content/challenges'

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum'
export interface Solve { slug: string; at: string; domain?: Domain | string }
export interface Achievement { id: string; title: string; detail: string; tier: Tier; field?: Domain; reachedAt?: string; got: boolean; have: number; need: number }

const STEPS: [number, Tier][] = [[5, 'bronze'], [10, 'bronze'], [25, 'silver'], [50, 'gold'], [100, 'platinum']]
const fieldOf = (s: Solve): Domain => (s.domain === 'data' || s.domain === 'dsa' || s.domain === 'cloud' ? s.domain : 'cyber')
const slugify = (t: string) => t.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** every milestone with whether it is reached; solves must be ordered by time (the server sends them that way) */
export function achievements(solved: Solve[]): Achievement[] {
  const out: Achievement[] = []
  const sorted = [...solved].sort((a, b) => a.at.localeCompare(b.at))
  for (const d of DOMAINS.filter((x) => x.live)) {
    const mine = sorted.filter((s) => fieldOf(s) === d.id)
    for (const [n, tier] of STEPS) {
      out.push({ id: `${d.id}-${n}`, field: d.id, tier, title: `${n} ${d.short} challenges solved`, detail: `Solved ${n} ${d.name} practice challenges on SkillDeck, each checked against hidden tests.`, got: mine.length >= n, have: Math.min(mine.length, n), need: n, reachedAt: mine[n - 1]?.at })
    }
  }
  const at = new Map(sorted.map((s) => [s.slug, s.at]))
  for (const t of TRACKS) {
    const live = CHALLENGES.filter((c) => c.track === t.name && c.live && c.domain === t.domain)
    if (live.length < 3) continue
    const done = live.filter((c) => at.has(c.slug))
    const last = done.map((c) => at.get(c.slug)!).sort().pop()
    out.push({ id: `track-${slugify(t.name)}`, field: t.domain, tier: live.length >= 10 ? 'gold' : 'silver', title: `${t.name} track completed`, detail: `Solved all ${live.length} challenges in the ${t.name} track (${domainOf(t.domain).name}) on SkillDeck.`, got: done.length === live.length, have: done.length, need: live.length, reachedAt: done.length === live.length ? last : undefined })
  }
  const fields = DOMAINS.filter((d) => d.live).map((d) => d.id)
  const firstIn = fields.map((f) => sorted.find((s) => fieldOf(s) === f)?.at)
  out.push({ id: 'all-fields', tier: 'gold', title: 'Practised in every field', detail: `Solved challenges in all ${fields.length} SkillDeck fields: ${DOMAINS.filter((d) => d.live).map((d) => d.short).join(', ')}.`, got: firstIn.every(Boolean), have: firstIn.filter(Boolean).length, need: fields.length, reachedAt: firstIn.every(Boolean) ? firstIn.sort().pop() : undefined })
  return out
}

export const achievementById = (solved: Solve[], id: string) => achievements(solved).find((a) => a.id === id)

/** the public link that checks a card: a query string, because LinkedIn drops what follows # */
export const verifyUrl = (userId: string, id: string) => `${location.origin}${location.pathname}?verify=${userId}~${id}`

export const linkedinShareUrl = (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`

/** LinkedIn's "Add to profile" link for Licenses & certifications; the member reviews it before saving */
export function linkedinAddUrl(a: Achievement, userId: string) {
  const d = a.reachedAt ? new Date(a.reachedAt) : new Date()
  const q = new URLSearchParams({
    startTask: 'CERTIFICATION_NAME', name: `SkillDeck practice milestone: ${a.title}`, organizationName: 'SkillDeck',
    issueYear: String(d.getFullYear()), issueMonth: String(d.getMonth() + 1), certUrl: verifyUrl(userId, a.id), certId: `${userId.slice(0, 8)}-${a.id}`,
  })
  return `https://www.linkedin.com/profile/add?${q.toString()}`
}

export const postText = (a: Achievement, url: string) =>
  `New practice milestone on SkillDeck: ${a.title}. ${a.detail} Anyone can check it here: ${url} #LearningInPublic ${a.field === 'cyber' ? '#CyberSecurity' : a.field === 'data' ? '#DataScience' : a.field === 'dsa' ? '#DSA' : a.field === 'cloud' ? '#CloudComputing' : ''}`.trim()
