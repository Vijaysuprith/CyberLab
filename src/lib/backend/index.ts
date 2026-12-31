// One data API for the whole app. Every read and privileged action is a Postgres function
// (supabase/migrations), so the same rules run in both modes:
//   live: Supabase (set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY at build time)
//   demo: the same migration running in PGlite inside this browser, with sample accounts
import { useSyncExternalStore } from 'react'

export type Role = 'student' | 'developer' | 'admin' | 'super_admin' | 'owner'
export const ROLE_LABEL: Record<Role, string> = { student: 'Student', developer: 'Developer', admin: 'Admin', super_admin: 'Super admin', owner: 'Owner' }
export const RANK: Record<Role, number> = { student: 0, developer: 1, admin: 2, super_admin: 3, owner: 4 }

export interface Me {
  id: string
  display_name: string
  college: string | null
  role: Role
  muted_until: string | null
  dms_open: boolean
  avatar: string | null
  tagline: string | null
  bio: string | null
  interests: string[]
  github: string | null
  linkedin: string | null
  application: { note: string; status: 'pending' | 'approved' | 'declined' } | null
  solved: string[]
}

export interface Backend {
  mode: 'demo' | 'live'
  init(): Promise<string | null> // returns the signed-in user id, if any
  rpc<T = unknown>(fn: string, args?: Record<string, unknown>): Promise<T>
  insert(table: string, row: Record<string, unknown>): Promise<void>
  update(table: string, match: Record<string, unknown>, patch: Record<string, unknown>): Promise<void>
  remove(table: string, match: Record<string, unknown>): Promise<void>
  subscribe(channelId: number, onChange: () => void): () => void
  notify(channelId: number): void
  signIn(email: string, password: string): Promise<void>
  signUp(email: string, password: string, name: string): Promise<'signed-in' | 'check-email'>
  signInWith(provider: 'google' | 'github' | 'linkedin_oidc'): Promise<void>
  providers(): Promise<{ google: boolean; github: boolean; linkedin: boolean; email: boolean }>
  signOut(): Promise<void>
  /** call a Supabase Edge Function (supabase/functions) with the member's sign-in */
  fn<T = unknown>(name: string, body: Record<string, unknown>): Promise<T>
  // demo only
  isolated?: boolean // another tab owns the saved demo data; this tab uses a temporary copy
  demoAccounts?(): Promise<{ id: string; display_name: string; role: Role; college: string | null }[]>
  demoSwitch?(id: string): Promise<void>
  demoCreate?(name: string): Promise<void>
  demoReset?(): Promise<void>
}

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
export const MODE: 'demo' | 'live' = URL_ && KEY ? 'live' : 'demo'

let impl: Promise<Backend> | null = null
const load = () =>
  (impl ??= MODE === 'live'
    ? import('./live').then((m) => m.createLive(URL_!, KEY!))
    : import('./demo').then((m) => m.createDemo()))

// ---- session store
interface SessionState { status: 'idle' | 'loading' | 'in' | 'out'; me: Me | null; error: string }
let state: SessionState = { status: 'idle', me: null, error: '' }
const subs = new Set<() => void>()
const set = (s: Partial<SessionState>) => { state = { ...state, ...s }; subs.forEach((f) => f()) }

export async function api(): Promise<Backend> { return load() }

export async function refreshMe() {
  const b = await load()
  try {
    const me = await b.rpc<Me | null>('get_me')
    set(me ? { status: 'in', me } : { status: 'out', me: null })
  } catch {
    set({ status: 'out', me: null })
  }
}

export async function startSession() {
  if (state.status !== 'idle') return
  set({ status: 'loading' })
  try {
    const b = await load()
    const uid = await b.init()
    if (uid) await refreshMe()
    else set({ status: 'out' })
  } catch (e) {
    set({ status: 'out', error: friendly(e) })
  }
}

export const sessionStore = { get: () => state, subscribe: (f: () => void) => { subs.add(f); return () => { subs.delete(f) } } }
export const useSession = () => useSyncExternalStore(sessionStore.subscribe, sessionStore.get)
export const atLeast = (me: Me | null, r: Role) => !!me && RANK[me.role] >= RANK[r]

export function friendly(e: unknown): string {
  const m = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e)
  if (/row-level security|permission denied/i.test(m)) return 'You do not have permission to do that.'
  if (/duplicate key/i.test(m)) return 'That already exists.'
  if (/violates check constraint/i.test(m)) return 'Some fields are too short or too long. Check the limits and try again.'
  return m.replace(/^error:\s*/i, '')
}
