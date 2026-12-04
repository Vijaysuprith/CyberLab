// Progress kept in this browser only (localStorage). The backend replaces this later.
import { useSyncExternalStore } from 'react'

export interface Progress {
  solved: Record<string, { at: string; hints: number }>
  hints: Record<string, number>
  drafts: Record<string, string>
  days: string[] // local dates (YYYY-MM-DD) with at least one solve
  owner?: string | null // account this progress belongs to; null = made while signed out
}

const KEY = 'cybercode.progress.v1'
const empty: Progress = { solved: {}, hints: {}, drafts: {}, days: [] }

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? { ...empty, ...JSON.parse(raw) } : empty
  } catch {
    return empty
  }
}

let state = load()
const subs = new Set<() => void>()

function save(next: Progress) {
  state = next
  try { localStorage.setItem(KEY, JSON.stringify(next)) } catch { /* storage may be blocked */ }
  subs.forEach((f) => f())
}

export const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export const progress = {
  get: () => state,
  subscribe: (f: () => void) => { subs.add(f); return () => subs.delete(f) },
  solve(slug: string) {
    if (state.solved[slug]) return
    const d = today()
    save({
      ...state,
      solved: { ...state.solved, [slug]: { at: d, hints: state.hints[slug] || 0 } },
      days: state.days.includes(d) ? state.days : [...state.days, d],
    })
  },
  useHint(slug: string, level: number) {
    if ((state.hints[slug] || 0) >= level) return
    save({ ...state, hints: { ...state.hints, [slug]: level } })
  },
  draft(slug: string, code: string) {
    state = { ...state, drafts: { ...state.drafts, [slug]: code } }
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* ignore */ }
  },
  reset() { save(empty) },
  /** Ties local progress to an account. Returns slugs solved while signed out that the account lacks. */
  adopt(owner: string, serverSolved: string[]): string[] {
    const d = today()
    const fromServer = Object.fromEntries(serverSolved.map((s) => [s, state.solved[s] ?? { at: d, hints: 0 }]))
    if (state.owner && state.owner !== owner) {
      // a different account used this browser before: start from this account's own record
      save({ ...empty, solved: fromServer, days: serverSolved.length ? [d] : [], owner })
      return []
    }
    const anon = state.owner ? [] : Object.keys(state.solved).filter((s) => !serverSolved.includes(s))
    save({ ...state, solved: { ...state.solved, ...fromServer }, owner })
    return anon
  },
  forget() { save(empty) },
}

export const useProgress = () => useSyncExternalStore(progress.subscribe, progress.get)

export function streak(days: string[]): number {
  const set = new Set(days)
  const d = new Date()
  // today not solved yet still keeps yesterday's streak alive
  if (!set.has(today())) d.setDate(d.getDate() - 1)
  let n = 0
  for (;;) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    if (!set.has(k)) return n
    n++
    d.setDate(d.getDate() - 1)
  }
}

// points after hint penalty: each hint level costs 15%
export const earned = (points: number, hints: number) => Math.round(points * (1 - 0.15 * hints))
