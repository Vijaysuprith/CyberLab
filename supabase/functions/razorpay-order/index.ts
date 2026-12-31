// POST { fields: ['dsa', 'cloud'] } with the member's sign-in token -> creates a Razorpay order for that many field
// passes and returns what Checkout needs. The price is computed here. Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET
// (Supabase provides SUPABASE_URL, SUPABASE_ANON_KEY and SUPABASE_SERVICE_ROLE_KEY to every function).
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { cleanFields, cors, pricePaise, siteOrigins } from '../_shared/core.ts'

Deno.serve(async (req) => {
  const headers = { ...cors(req.headers.get('origin'), siteOrigins(Deno.env.get('SITE_ORIGINS'))), 'Content-Type': 'application/json' }
  if (req.method === 'OPTIONS') return new Response('ok', { headers })
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers })
  try {
    const url = Deno.env.get('SUPABASE_URL')!
    const asUser = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: req.headers.get('Authorization') ?? '' } } })
    const { data: { user } } = await asUser.auth.getUser()
    if (!user) return reply(401, { error: 'Sign in first' })
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const { data: setting } = await admin.from('settings').select('value').eq('key', 'payments_enabled').maybeSingle()
    if (setting?.value !== true) return reply(403, { error: 'Online payments are not open yet' })
    const body = await req.json().catch(() => ({}))
    const fields = cleanFields(body.fields)
    if (!fields) return reply(400, { error: 'Pick one to four fields' })
    const amount = pricePaise(fields)
    const keyId = Deno.env.get('RAZORPAY_KEY_ID')!, keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')!
    const r = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: { Authorization: 'Basic ' + btoa(`${keyId}:${keySecret}`), 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount, currency: 'INR', receipt: `sd_${user.id.slice(0, 8)}_${Date.now()}`, notes: { user_id: user.id, fields: fields.join(',') } }),
    })
    const order = await r.json()
    if (!r.ok || !order.id) return reply(502, { error: 'Razorpay could not create the order. Try again in a minute.' })
    const { error } = await admin.from('payments').insert({ user_id: user.id, fields, amount_paise: amount, razorpay_order_id: order.id })
    if (error) return reply(500, { error: 'Could not save the order' })
    return reply(200, { order_id: order.id, amount, currency: 'INR', key_id: keyId, fields })
  } catch {
    return reply(500, { error: 'Something went wrong' })
  }
})
