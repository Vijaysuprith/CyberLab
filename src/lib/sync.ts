// Saves attempts to the signed-in account and keeps local and account progress in step.
import { api, sessionStore } from './backend'
import { progress } from './store'

const inflight = new Set<Promise<unknown>>()

export async function recordAttempt(slug: string, passed: number, total: number, failed: string[] = []) {
  if (!sessionStore.get().me) return
  const run = (async () => {
    try { await (await api()).rpc('record_submission', { p_slug: slug, p_passed: passed, p_total: total, p_failed: failed }) } catch { /* offline: local progress still counts */ }
  })()
  inflight.add(run)
  try { await run } finally { inflight.delete(run) }
}

/** Resolves once every attempt sent so far has reached the account (or failed). */
export const attemptsSaved = () => Promise.all([...inflight]).then(() => undefined)

let synced = ''
export async function syncProgress() {
  const me = sessionStore.get().me
  if (!me || synced === me.id) return
  synced = me.id
  for (const slug of progress.adopt(me.id, me.solved)) await recordAttempt(slug, 1, 1)
}
