// POST { razorpay_order_id, razorpay_payment_id, razorpay_signature } from Checkout's success handler, with the
// member's sign-in token. Checks the signature with the key secret, then gives the passes (apply_payment).
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { checkoutSignatureOk, cors, siteOrigins } from '../_shared/core.ts'

Deno.serve(async (req) => {
  const headers = { ...cors(req.headers.get('origin'), siteOrigins(Deno.env.get('SITE_ORIGINS'))), 'Content-Type': 'application/json' }
  if (req.method === 'OPTIONS') return new Response('ok', { headers })
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: { user } } = await asUser.auth.getUser()
    if (!user) return reply(401, { error: 'Sign in first' })
    const b = await req.json().catch(() => ({}))
    const orderId = String(b.razorpay_order_id ?? ''), paymentId = String(b.razorpay_payment_id ?? ''), signature = String(b.razorpay_signature ?? '')
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    // the order must be one this member started; never trust an order id on its own
    const { data: pay } = await admin.from('payments').select('razorpay_order_id, user_id').eq('razorpay_order_id', orderId).maybeSingle()
    if (!pay || pay.user_id !== user.id) return reply(404, { error: 'Unknown order' })
    if (!(await checkoutSignatureOk(Deno.env.get('RAZORPAY_KEY_SECRET')!, pay.razorpay_order_id, paymentId, signature))) {
      return reply(400, { error: 'The payment could not be verified' })
    }
    const { data, error } = await admin.rpc('apply_payment', { p_order_id: pay.razorpay_order_id, p_payment_id: paymentId })
    if (error) return reply(500, { error: 'Payment received but passes not applied yet; they will be added automatically' })
    return reply(200, data)
  } catch {
    return reply(500, { error: 'Something went wrong' })
  }
})
