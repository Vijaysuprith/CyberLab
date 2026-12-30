// Skill Quest and Industry Project progress: kept in this browser and, for signed-in members, on the account
// (migration 0015), so it follows them between devices. Merging only ever adds: a stage done or a ticket solved on
// any device stays done, and the best score wins.
import { useSyncExternalStore } from 'react'
import { api, sessionStore } from './backend'

export type ActivityKind = 'quest' | 'project'
type Obj = Record<string, unknown>
const KEY = (k: ActivityKind, id: string) => `skilldeck.${k}.${id}`

export function readActivity<T>(kind: ActivityKind, id: string): T | null {
  try { const v = JSON.parse(localStorage.getItem(KEY(kind, id)) || 'null'); return v && typeof v === 'object' ? v as T : null } catch { return null }
}

const timers = new Map<string, ReturnType<typeof setTimeout>>()
/** save locally now, and to the account a moment later (several quick saves send once) */
export function writeActivity(kind: ActivityKind, id: string, data: object) {
  try { localStorage.setItem(KEY(kind, id), JSON.stringify(data)) } catch { /* storage may be blocked */ }
  if (!sessionStore.get().me) return
  const k = KEY(kind, id)
  clearTimeout(timers.get(k))
  timers.set(k, setTimeout(() => {
    timers.delete(k)
    api().then((b) => b.rpc('save_activity', { p_kind: kind, p_item: id, p_data: data })).catch(() => { /* offline: kept locally, sent at next sign-in */ })
  }, 1200))
}

const num = (v: unknown) => (typeof v === 'number' && isFinite(v) ? v : 0)
const isObj = (v: unknown): v is Obj => !!v && typeof v === 'object' && !Array.isArray(v)

/** quests: { learn?, story?, arena?: { stars, xp }, boss?: { xp } } */
export function mergeQuest(a: Obj, b: Obj): Obj {
  const out: Obj = { ...a, ...b }
  for (const k of ['learn', 'story']) if (a[k] || b[k]) out[k] = true
  for (const k of ['arena', 'boss']) {
    const x = isObj(a[k]) ? a[k] as Obj : null, y = isObj(b[k]) ? b[k] as Obj : null
    if (x || y) out[k] = { ...(x ?? {}), ...(y ?? {}), xp: Math.max(num(x?.xp), num(y?.xp)), ...((x && 'stars' in x) || (y && 'stars' in y) ? { stars: Math.max(num(x?.stars), num(y?.stars)) } : {}) }
  }
  return out
}

/** projects: { solved: {ticket: answer}, hints: {ticket: n}, startedAt?, doneAt? } */
export function mergeProject(a: Obj, b: Obj): Obj {
  const sa = isObj(a.solved) ? a.solved : {}, sb = isObj(b.solved) ? b.solved : {}
  const ha = isObj(a.hints) ? a.hints as Record<string, number> : {}, hb = isObj(b.hints) ? b.hints as Record<string, number> : {}
  const hints: Record<string, number> = { ...ha }
  for (const [t, n] of Object.entries(hb)) hints[t] = Math.max(num(hints[t]), num(n))
  const first = (x: unknown, y: unknown) => (num(x) && num(y) ? Math.min(num(x), num(y)) : num(x) || num(y) || undefined)
  return { ...a, ...b, solved: { ...sa, ...sb }, hints, startedAt: first(a.startedAt, b.startedAt), doneAt: first(a.doneAt, b.doneAt) }
}

let version = 0
const subs = new Set<() => void>()
export const activityStore = { get: () => version, subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } } }
export const useActivityVersion = () => useSyncExternalStore(activityStore.subscribe, activityStore.get)

let synced = ''
/** after sign-in: merge account and browser progress both ways */
export async function syncActivity() {
  const me = sessionStore.get().me
  if (!me || synced === me.id) return
  synced = me.id
  try {
    const b = await api()
    const rows = await b.rpc<{ kind: ActivityKind; item: string; data: Obj }[]>('my_activity', {})
    const server = new Map(rows.map((r) => [KEY(r.kind, r.item), r]))
    const local: { kind: ActivityKind; item: string }[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const m = localStorage.key(i)?.match(/^skilldeck\.(quest|project)\.([a-z0-9-]{2,60})$/)
      if (m) local.push({ kind: m[1] as ActivityKind, item: m[2] })
    }
    let changed = false
    const keys = new Set([...server.keys(), ...local.map((l) => KEY(l.kind, l.item))])
    for (const k of keys) {
      const [, kind, item] = k.match(/^skilldeck\.(quest|project)\.(.+)$/)!
      const mine = readActivity<Obj>(kind as ActivityKind, item) ?? {}
      const theirs = server.get(k)?.data ?? {}
      const merged = kind === 'quest' ? mergeQuest(theirs, mine) : mergeProject(theirs, mine)
      const m = JSON.stringify(merged)
      if (m !== JSON.stringify(mine)) { try { localStorage.setItem(k, m) } catch { /* ignore */ } changed = true }
      if (m !== JSON.stringify(theirs)) await b.rpc('save_activity', { p_kind: kind, p_item: item, p_data: merged }).catch(() => undefined)
    }
    if (changed) { version++; subs.forEach((f) => f()) }
  } catch { synced = '' /* try again next time */ }
}
