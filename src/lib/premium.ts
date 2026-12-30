// Field passes (migration 0016): one subscription per field, Rs 49 a month each. The owner's "Paid features on"
// switch (setting premium_gate) decides whether passes are needed at all; with it off, everything is open (beta).
import { useSession, RANK } from './backend'
import { useRpc } from '../components/community/shared'
import type { Domain } from '../content/challenges'

export interface Pass { domain: Domain; starts_at: string; ends_at: string | null; source: 'manual' | 'razorpay' }
export interface MyPlan { paid_on: boolean; active: boolean; fields: Pass[] }

export const PRICE = 49 // rupees per field per month
export const discountFor = (n: number) => (n >= 3 ? 0.1 : n === 2 ? 0.05 : 0)
/** monthly price in rupees for n fields, rounded to paise */
export const quote = (n: number) => Math.round(n * PRICE * (1 - discountFor(n)) * 100) / 100
export const rupees = (x: number) => `₹${x.toFixed(x % 1 ? 2 : 0)}`

/** The member's passes; null while loading or when signed out. */
export function usePlan(): MyPlan | null {
  const s = useSession()
  const { data } = useRpc<MyPlan>(s.me ? 'my_plan' : 'get_settings', {}, [s.me?.id], true)
  return s.me && data && 'fields' in data ? data : null
}

/** Is a paid feature locked for this visitor? field: the pass it needs (any pass when left out). */
export function useAccess(field?: Domain): { locked: boolean; loading: boolean; paidOn: boolean } {
  const s = useSession()
  const { data: settings, loading } = useRpc<{ premium_gate?: boolean }>('get_settings', {}, [], true)
  const plan = usePlan()
  const paidOn = settings?.premium_gate === true
  if (!paidOn) return { locked: false, loading, paidOn }
  if (s.me && RANK[s.me.role] >= RANK.developer) return { locked: false, loading: false, paidOn }
  if (s.me && !plan) return { locked: false, loading: true, paidOn }
  const has = !!plan && (field ? plan.fields.some((f) => f.domain === field) : plan.active)
  return { locked: !has, loading: false, paidOn }
}
