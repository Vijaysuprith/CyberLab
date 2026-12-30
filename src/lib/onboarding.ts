// The first-time "roadway": a short ordered path through SkillDeck. Each stop ticks itself off from what the
// visitor actually does (pages they open, a solve, signing in), kept in this browser.
import { useSyncExternalStore } from 'react'

const KEY = 'skilldeck.roadway'
interface State { seen: Record<string, true>; dismissed?: boolean }
const read = (): State => {
  try { const v = JSON.parse(localStorage.getItem(KEY) || 'null'); if (v && typeof v === 'object' && v.seen) return v } catch { /* ignore */ }
  return { seen: {} }
}
let state = read()
const subs = new Set<() => void>()
const save = (s: State) => { state = s; try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* storage may be blocked */ } subs.forEach((f) => f()) }

/** route -> the visit it counts as, if any */
const VISITS: [RegExp, string][] = [
  [/^c-/, 'challenge'], [/^algo-/, 'algo'], [/^(guide-|term-|glossary$)/, 'concept'],
  [/^(chat|idea|new-idea)/, 'community'], [/^quest-/, 'quest'], [/^(me-edit|me)$/, 'profile'], [/^start$/, 'start'],
]
export const roadway = {
  get: () => state,
  subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } },
  visit(route: string) {
    const hit = VISITS.find(([re]) => re.test(route))?.[1]
    if (hit && !state.seen[hit]) save({ ...state, seen: { ...state.seen, [hit]: true } })
  },
  dismiss: (v = true) => save({ ...state, dismissed: v }),
  reset: () => save({ seen: {} }),
}
export const useRoadway = () => useSyncExternalStore(roadway.subscribe, roadway.get)
