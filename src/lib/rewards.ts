// Ranks, solve badges and the perks points unlock. Just for fun on SkillDeck: not certificates or marks.
// Everything here is worked out from points and solves, so another member's rank and badges show the same
// on every device. Perks you spend (hint passes, streak shields) are kept in this browser with your progress.
import { DOMAINS, bySlug, type Domain } from '../content/challenges'
import { earned, type Progress } from './store'

export interface Rank { id: string; name: string; min: number; motto: string }

export const RANKS: Rank[] = [
  { id: 'rookie', name: 'Rookie', min: 0, motto: 'Tutorial level. Everyone starts here.' },
  { id: 'apprentice', name: 'Apprentice', min: 100, motto: 'First quest done. The map opens up.' },
  { id: 'operator', name: 'Operator', min: 300, motto: 'You know the controls now.' },
  { id: 'specialist', name: 'Specialist', min: 700, motto: 'A build of your own is taking shape.' },
  { id: 'expert', name: 'Expert', min: 1500, motto: 'Mid-game boss? You read its patterns.' },
  { id: 'elite', name: 'Elite', min: 3000, motto: 'Speedrunners take notes from you.' },
  { id: 'legend', name: 'Legend', min: 6000, motto: 'New game plus.' },
]

export function rankOf(points: number) {
  let i = 0
  while (i + 1 < RANKS.length && points >= RANKS[i + 1].min) i++
  const next = RANKS[i + 1]
  return { rank: RANKS[i], index: i, next, toNext: next ? next.min - points : 0, share: next ? (points - RANKS[i].min) / (next.min - RANKS[i].min) : 1 }
}

export type Tier = 'bronze' | 'silver' | 'gold' | 'platinum'
export interface SolveBadge { id: string; name: string; how: string; tier: Tier; got: boolean; have: number; need: number }

interface SolvedRow { slug: string; domain?: Domain; level?: string }

/** The solve ladder: total solves, then a ladder per field. */
export function solveBadges(solved: SolvedRow[]): SolveBadge[] {
  const n = solved.length
  const ladder: [number, string, Tier][] = [[1, 'First blood', 'bronze'], [10, 'Combo x10', 'silver'], [25, 'Quarter century', 'gold'], [50, 'Half a hundred', 'gold'], [100, 'Centurion', 'platinum']]
  const out: SolveBadge[] = ladder.map(([need, name, tier]) => ({ id: `total-${need}`, name, how: `Solve ${need} challenge${need > 1 ? 's' : ''} in any field`, tier, got: n >= need, have: Math.min(n, need), need }))
  for (const d of DOMAINS.filter((x) => x.live)) {
    const k = solved.filter((s) => (s.domain ?? 'cyber') === d.id).length
    const steps: [number, Tier][] = [[3, 'bronze'], [10, 'silver'], [25, 'gold']]
    for (const [need, tier] of steps) {
      out.push({ id: `${d.id}-${need}`, name: `${d.short} ${tier[0].toUpperCase()}${tier.slice(1)}`, how: `Solve ${need} ${d.short} challenges`, tier, got: k >= need, have: Math.min(k, need), need })
    }
  }
  return out
}

export const HINT_PASS_EVERY = 250
export const SHIELD_EVERY = 500

export interface Perk { id: string; name: string; at: number; what: string }
/** What points unlock. Counts of passes and shields grow with every HINT_PASS_EVERY / SHIELD_EVERY points. */
export const PERKS: Perk[] = [
  { id: 'frame', name: 'Rank frame', at: 100, what: 'A coloured ring round your picture on your profile and the leaderboard. It changes colour as you rank up.' },
  { id: 'hint-pass', name: 'Hint passes', at: HINT_PASS_EVERY, what: `Open a hint without losing points. You get one pass for every ${HINT_PASS_EVERY} points.` },
  { id: 'shield', name: 'Streak shields', at: SHIELD_EVERY, what: `Missed a day? A shield keeps your day streak going. You get one for every ${SHIELD_EVERY} points, and it is used for you automatically.` },
  { id: 'glow', name: 'Leaderboard glow', at: 1500, what: 'Your name glows on the leaderboard from Expert rank up.' },
  { id: 'legend-card', name: 'Legend card', at: 6000, what: 'An animated holographic header on your profile.' },
]

export const perkUnlocked = (id: string, points: number) => points >= (PERKS.find((p) => p.id === id)?.at ?? Infinity)
export const passesEarned = (points: number) => Math.floor(points / HINT_PASS_EVERY)
export const shieldsEarned = (points: number) => Math.floor(points / SHIELD_EVERY)

/** Points earned in this browser's progress (same sum as the header pill). */
export function myPoints(p: Progress) {
  return Object.entries(p.solved).reduce((s, [slug, v]) => s + earned(bySlug(slug)?.points || 0, v.hints), 0)
}
export const passesLeft = (p: Progress) => passesEarned(myPoints(p)) - Object.values(p.passHints ?? {}).reduce((a, b) => a + b, 0)
export const shieldsLeft = (p: Progress) => shieldsEarned(myPoints(p)) - (p.shielded?.length ?? 0)
