// Live backend: Supabase. The anon key is public by design; row-level security in
// supabase/migrations decides what each signed-in user can read and change.
import { createClient } from '@supabase/supabase-js'
import type { Backend } from './index'

export function createLive(url: string, key: string): Backend {
  const sb = createClient(url, key, { auth: { persistSession: true, detectSessionInUrl: true } })
  const fail = (error: { message: string } | null) => { if (error) throw new Error(error.message) }
  const match = <Q extends { eq: (k: string, v: unknown) => Q }>(q: Q, m: Record<string, unknown>) =>
    Object.entries(m).reduce((acc, [k, v]) => acc.eq(k, v), q)

  return {
    mode: 'live',
    async init() {
      const { data } = await sb.auth.getSession()
      // Supabase repeats SIGNED_IN whenever a tab regains focus and refreshes tokens in
      // the background. Only a change of *who* is signed in (sign-in, sign-out, or an
      // account switch in another tab) needs a reload; anything else would make every
      // open tab reload each time you switch between them.
      let current = data.session?.user.id ?? null
      sb.auth.onAuthStateChange((_event, session) => {
        const id = session?.user.id ?? null
        if (id !== current) { current = id; location.reload() }
      })
      return current
    },
    async rpc<T>(fn: string, args: Record<string, unknown> = {}) {
      const { data, error } = await sb.rpc(fn, args)
      fail(error)
      return data as T
    },
    async insert(table, row) { fail((await sb.from(table).insert(row)).error) },
    async update(table, m, patch) { fail((await match(sb.from(table).update(patch), m)).error) },
    async remove(table, m) { fail((await match(sb.from(table).delete(), m)).error) },
    subscribe(channelId, onChange) {
      const ch = sb.channel(`messages-${channelId}`)
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `channel_id=eq.${channelId}` }, onChange)
        .subscribe()
      return () => { sb.removeChannel(ch) }
    },
    notify() { /* Supabase Realtime pushes new rows to every subscriber */ },
    async signIn(email, password) { fail((await sb.auth.signInWithPassword({ email, password })).error) },
    async signUp(email, password, name) {
      const { data, error } = await sb.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: location.origin + location.pathname } })
      fail(error)
      return data.session ? 'signed-in' : 'check-email'
    },
    async signInWith(provider) {
      fail((await sb.auth.signInWithOAuth({ provider, options: { redirectTo: location.origin + location.pathname } })).error)
    },
    async signOut() { await sb.auth.signOut() },
    async fn<T>(name: string, body: Record<string, unknown>) {
      const { data, error } = await sb.functions.invoke(name, { body })
      if (error) {
        // the function's own message, when it sent one
        let msg = error.message
        try { const j = await (error as { context?: Response }).context?.json(); if (j?.error) msg = j.error } catch { /* keep the generic message */ }
        throw new Error(msg)
      }
      return data as T
    },
    async providers() {
      // ask Supabase which sign-in methods are switched on, so we never show a broken button
      try {
        const r = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } })
        const j = await r.json()
        return { google: !!j.external?.google, github: !!j.external?.github, linkedin: !!j.external?.linkedin_oidc, email: !!j.external?.email }
      } catch { return { google: true, github: false, linkedin: false, email: true } }
    },
  }
}
