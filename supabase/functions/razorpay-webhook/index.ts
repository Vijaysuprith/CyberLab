// Razorpay calls this when a payment is captured, so passes are given even if the member closed the tab before the
// browser reported back. No sign-in token here (verify_jwt = false in supabase/config.toml); the request is trusted
// only if X-Razorpay-Signature matches HMAC-SHA256(raw body, RAZORPAY_WEBHOOK_SECRET).
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { webhookSignatureOk } from '../_shared/core.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('method not allowed', { status: 405 })
  const raw = await req.text()
  const sig = req.headers.get('x-razorpay-signature') ?? ''
  if (!(await webhookSignatureOk(Deno.env.get('RAZORPAY_WEBHOOK_SECRET')!, raw, sig))) return new Response('bad signature', { status: 400 })
  let event: { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string } } } }
  try { event = JSON.parse(raw) } catch { return new Response('bad body', { status: 400 }) }
  if (event.event !== 'payment.captured' && event.event !== 'order.paid') return new Response('ignored', { status: 200 })
  const p = event.payload?.payment?.entity
  if (!p?.id || !p.order_id) return new Response('ignored', { status: 200 })
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  // apply_payment is safe to repeat and checks the amount against the stored order
  const { error } = await admin.rpc('apply_payment', { p_order_id: p.order_id, p_payment_id: p.id, p_amount_paise: p.amount ?? null })
  if (error && !/Unknown order/.test(error.message)) return new Response('retry', { status: 500 })
  return new Response('ok', { status: 200 })
})
