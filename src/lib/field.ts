// Which field (domain) the visitor is browsing. Remembered in this browser.
import { useSyncExternalStore } from 'react'
import type { Domain } from '../content/challenges'

const KEY = 'skilldeck.field'
const read = (): Domain | null => {
  try { const v = localStorage.getItem(KEY); return v === 'cyber' || v === 'data' || v === 'dsa' || v === 'cloud' ? v : null } catch { return null }
}
let field = read()
const subs = new Set<() => void>()
export const fieldStore = {
  get: () => field,
  subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } },
  set(d: Domain) { field = d; try { localStorage.setItem(KEY, d) } catch { /* ignore */ } subs.forEach((f) => f()) },
}
/** The chosen field, or null when the visitor has not picked one yet. */
export const useChosenField = () => useSyncExternalStore(fieldStore.subscribe, fieldStore.get)
/** The field to show, defaulting to cybersecurity. */
export const useField = (): Domain => useChosenField() ?? 'cyber'
