// Premium plans (migration 0013): the signed-in member's plan, and whether premium content is locked to members.
// Until payments exist, the owner and super admins grant plans from the dashboard's Subscribers tab.
import { useSession, RANK } from './backend'
import { useRpc } from '../components/community/shared'

export type PlanId = 'pro' | 'campus'
export interface MyPlan { plan: PlanId | null; status?: 'active' | 'cancelled'; source?: 'manual' | 'razorpay'; starts_at?: string; ends_at?: string | null; active: boolean }
export const PLAN_NAME: Record<PlanId, string> = { pro: 'Pro', campus: 'Campus' }

/** The member's plan; null while loading or when signed out. */
export function usePlan(): MyPlan | null {
  const s = useSession()
  const { data } = useRpc<MyPlan>(s.me ? 'my_plan' : 'get_settings', {}, [s.me?.id], true)
  return s.me && data && 'active' in data ? data : null
}

/** Is premium content locked to members with a plan right now? Staff (admin and up) always get in. */
export function usePremiumAccess(): { locked: boolean; loading: boolean } {
  const s = useSession()
  const { data: settings, loading } = useRpc<{ premium_gate?: boolean }>('get_settings', {}, [], true)
  const plan = usePlan()
  const gate = settings?.premium_gate === true
  if (!gate) return { locked: false, loading }
  if (s.me && RANK[s.me.role] >= RANK.admin) return { locked: false, loading: false }
  if (s.me && !plan) return { locked: false, loading: true }
  return { locked: !plan?.active, loading: false }
}
