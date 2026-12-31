// Demo backend: the real Supabase migration running in PGlite (Postgres compiled to WebAssembly)
// inside this browser tab. Row-level security and every permission check run exactly as they
// would on Supabase. Accounts are sample accounts anyone can switch between; data is stored in
// this browser's IndexedDB only.
import { PGlite } from '@electric-sql/pglite'
import bootstrap from '../../../supabase/local_bootstrap.sql?raw'
import migration1 from '../../../supabase/migrations/0001_community.sql?raw'
import migration2 from '../../../supabase/migrations/0002_profiles_solutions.sql?raw'
import migration3 from '../../../supabase/migrations/0003_fields.sql?raw'
import migration4 from '../../../supabase/migrations/0004_dsa_profiles.sql?raw'
import migration5 from '../../../supabase/migrations/0005_content_plan.sql?raw'
import migration6 from '../../../supabase/migrations/0006_owner_role.sql?raw'
import migration7 from '../../../supabase/migrations/0007_owner_dashboard.sql?raw'
import migration8 from '../../../supabase/migrations/0008_learner_counts.sql?raw'
import migration9 from '../../../supabase/migrations/0009_challenge_editor.sql?raw'
import migration10 from '../../../supabase/migrations/0010_security_fixes.sql?raw'
import migration11 from '../../../supabase/migrations/0011_editor_plan_kinds.sql?raw'
import migration12 from '../../../supabase/migrations/0012_balanced_trees.sql?raw'
import migration13 from '../../../supabase/migrations/0013_cloud_premium.sql?raw'
import migration14 from '../../../supabase/migrations/0014_follows_achievements.sql?raw'
import migration15 from '../../../supabase/migrations/0015_activity_progress.sql?raw'
import migration16 from '../../../supabase/migrations/0016_field_passes.sql?raw'
import migration17 from '../../../supabase/migrations/0017_cloud_batch2.sql?raw'
import migration18 from '../../../supabase/migrations/0018_payments.sql?raw'
import seed from './demo_seed.sql?raw'
import type { Backend, Role } from './index'

const DB_NAME = 'idb://skilldeck-demo-v10'
/** false when another tab owns the saved demo database and this tab uses a temporary copy */
export let demoShared = true
const USER_KEY = 'cybercode.demo.user'
const ident = (s: string) => { if (!/^[a-z_]+$/.test(s)) throw new Error('bad identifier'); return s }

export async function createDemo(): Promise<Backend> {
  // Two tabs writing one IndexedDB database at once can corrupt it, so only the first
  // tab owns the saved demo; any other tab runs a private in-memory copy and says so.
  const owner = await new Promise<boolean>((resolve) => {
    if (!('locks' in navigator)) return resolve(true)
    navigator.locks.request('cybercode-demo-db', { ifAvailable: true }, (lock) => {
      resolve(!!lock)
      return lock ? new Promise(() => {}) : undefined // hold the lock for this tab's lifetime
    })
  })
  demoShared = owner
  let db: PGlite
  try {
    db = owner ? await PGlite.create(DB_NAME) : await PGlite.create()
  } catch {
    db = await PGlite.create() // private browsing: memory only
  }
  const fresh = !(await db.query<{ r: string | null }>(`select to_regclass('public.profiles')::text as r`)).rows[0].r
  if (fresh) {
    await db.exec(bootstrap)
    await db.exec(migration1)
    await db.exec(migration2)
    await db.exec(migration3)
    await db.exec(migration4)
    await db.exec(migration5)
    await db.exec(migration6) // its own run: 0007 uses the enum value it adds
    await db.exec(migration7)
    await db.exec(migration8)
    await db.exec(migration9)
    await db.exec(migration10)
    await db.exec(migration11)
    await db.exec(migration12)
    await db.exec(migration13)
    await db.exec(migration14)
    await db.exec(migration15)
    await db.exec(migration16)
    await db.exec(migration17)
    await db.exec(migration18)
    await db.exec(seed)
  }

  let uid: string | null = null
  try { uid = localStorage.getItem(USER_KEY) } catch { /* ignore */ }

  // run each call as the signed-in user, one at a time, so role switches never interleave
  let chain: Promise<unknown> = Promise.resolve()
  function as<T>(fn: () => Promise<T>): Promise<T> {
    const run = chain.then(async () => {
      await db.exec('reset role')
      await db.query(`select set_config('request.jwt.claim.sub', $1, false)`, [uid || ''])
      await db.exec(uid ? 'set role authenticated' : 'set role anon')
      try { return await fn() } finally { await db.exec('reset role') }
    })
    chain = run.catch(() => undefined)
    return run
  }

  const bc = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('cybercode-demo-chat') : null
  const listeners = new Map<number, Set<() => void>>()
  bc?.addEventListener('message', (e) => listeners.get(e.data)?.forEach((f) => f()))

  const persist = (id: string | null) => { uid = id; try { id ? localStorage.setItem(USER_KEY, id) : localStorage.removeItem(USER_KEY) } catch { /* ignore */ } }
  const where = (m: Record<string, unknown>, start: number) => Object.keys(m).map((k, i) => `${ident(k)} = $${start + i}`).join(' and ')

  return {
    mode: 'demo',
    isolated: !owner,
    async init() {
      if (uid && !(await db.query(`select 1 from public.profiles where id = $1`, [uid])).rows.length) persist(null)
      return uid
    },
    rpc<T>(fn: string, args: Record<string, unknown> = {}) {
      const keys = Object.keys(args)
      const sql = `select public.${ident(fn)}(${keys.map((k, i) => `${ident(k)} => $${i + 1}`).join(', ')}) as r`
      return as(async () => (await db.query<{ r: T }>(sql, keys.map((k) => args[k]))).rows[0].r)
    },
    async insert(table, row) {
      const keys = Object.keys(row)
      await as(() => db.query(`insert into public.${ident(table)} (${keys.map(ident).join(', ')}) values (${keys.map((_, i) => `$${i + 1}`).join(', ')})`, keys.map((k) => row[k])))
    },
    async update(table, match, patch) {
      const pk = Object.keys(patch)
      const sql = `update public.${ident(table)} set ${pk.map((k, i) => `${ident(k)} = $${i + 1}`).join(', ')} where ${where(match, pk.length + 1)}`
      await as(() => db.query(sql, [...pk.map((k) => patch[k]), ...Object.values(match)]))
    },
    async remove(table, match) {
      await as(() => db.query(`delete from public.${ident(table)} where ${where(match, 1)}`, Object.values(match)))
    },
    subscribe(channelId, onChange) {
      if (!listeners.has(channelId)) listeners.set(channelId, new Set())
      listeners.get(channelId)!.add(onChange)
      const t = setInterval(onChange, 4000) // other tabs in this browser
      return () => { listeners.get(channelId)?.delete(onChange); clearInterval(t) }
    },
    notify(channelId) {
      listeners.get(channelId)?.forEach((f) => f())
      bc?.postMessage(channelId)
    },
    async signIn() { throw new Error('Demo mode has no passwords. Pick an account below.') },
    async signUp() { throw new Error('Demo mode: use "Create a demo student" below.') },
    async signInWith() { throw new Error('Google, GitHub and LinkedIn sign-in work once real accounts are connected. In demo mode, pick an account below.') },
    async signOut() { persist(null) },
    async fn() { throw new Error('Online payments work once SkillDeck is connected to its real server. In demo mode, the owner gives passes from the Subscribers tab.') },
    async providers() { return { google: false, github: false, linkedin: false, email: false } },
    async demoAccounts() {
      return (await db.query<{ id: string; display_name: string; role: Role; college: string | null }>(
        `select id, display_name, role, college from public.profiles order by role desc, created_at`)).rows
    },
    async demoSwitch(id) { persist(id) },
    async demoCreate(name) {
      const r = await db.query<{ id: string }>(`insert into auth.users (email, raw_user_meta_data) values ($1, $2) returning id`,
        [`${crypto.randomUUID().slice(0, 8)}@demo.local`, { display_name: name }])
      persist(r.rows[0].id)
    },
    async demoReset() {
      persist(null)
      await db.close()
      await new Promise((res) => { const r = indexedDB.deleteDatabase('/pglite/skilldeck-demo-v10'); r.onsuccess = r.onerror = r.onblocked = () => res(null) })
    },
  }
}
