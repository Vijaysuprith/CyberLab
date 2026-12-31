// Paying for field passes with Razorpay Standard Checkout. The order (and its price) is created on the server
// (supabase/functions/razorpay-order); Razorpay's own window takes the payment; the server checks Razorpay's
// signature before any pass is given (razorpay-verify, with razorpay-webhook as a backup).
import { api, sessionStore } from './backend'
import type { Domain } from '../content/challenges'

interface Order { order_id: string; amount: number; currency: string; key_id: string; fields: Domain[] }
interface RazorpayResponse { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string }
interface RazorpayInstance { open(): void; on(event: string, cb: (e: { error?: { description?: string } }) => void): void }
declare global { interface Window { Razorpay?: new (opts: Record<string, unknown>) => RazorpayInstance } }

let script: Promise<void> | null = null
function loadCheckout(): Promise<void> {
  if (window.Razorpay) return Promise.resolve()
  return (script ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement('script')
    s.src = 'https://checkout.razorpay.com/v1/checkout.js' // Razorpay asks that this is always loaded from their site
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => { script = null; reject(new Error('Could not load Razorpay. Check your connection and try again.')) }
    document.head.appendChild(s)
  }))
}

export type PayResult = { ok: true; fields: Domain[] } | { ok: false; error: string; cancelled?: boolean }

export async function payForFields(fields: Domain[]): Promise<PayResult> {
  const me = sessionStore.get().me
  if (!me) return { ok: false, error: 'Sign in first' }
  try {
    const b = await api()
    const [order] = await Promise.all([b.fn<Order>('razorpay-order', { fields }), loadCheckout()])
    return await new Promise<PayResult>((resolve) => {
      const rzp = new window.Razorpay!({
        key: order.key_id,
        amount: order.amount,
        currency: order.currency,
        order_id: order.order_id,
        name: 'SkillDeck',
        description: `Field passes for 30 days: ${order.fields.join(', ')}`,
        prefill: { name: me.display_name },
        theme: { color: '#1f3fe0' },
        handler: async (r: RazorpayResponse) => {
          try {
            const v = await b.fn<{ ok: boolean; fields: Domain[] }>('razorpay-verify', { ...r })
            resolve({ ok: true, fields: v.fields })
          } catch (e) { resolve({ ok: false, error: e instanceof Error ? e.message : 'Could not verify the payment' }) }
        },
        modal: { ondismiss: () => resolve({ ok: false, error: 'Payment window closed', cancelled: true }) },
      })
      rzp.on('payment.failed', (e) => resolve({ ok: false, error: e.error?.description || 'The payment failed. No money was taken.' }))
      rzp.open()
    })
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Something went wrong' }
  }
}
