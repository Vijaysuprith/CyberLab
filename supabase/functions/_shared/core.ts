// Shared by the Razorpay functions. Plain TypeScript with Web Crypto only, so the same file runs in Supabase Edge
// Functions (Deno) and in the Node test (scripts/payments_test.mjs).

export const FIELDS = ['cyber', 'data', 'dsa', 'cloud'] as const
export type Field = (typeof FIELDS)[number]
export const PRICE_PAISE = 4900 // Rs 49 per field per month

/** the price is always worked out here, on the server, never taken from the browser */
export function pricePaise(fields: string[]): number {
  const n = fields.length
  const off = n >= 3 ? 10 : n === 2 ? 5 : 0
  return Math.round((n * PRICE_PAISE * (100 - off)) / 100)
}

/** a clean, de-duplicated, ordered list of known fields, or null if anything is wrong */
export function cleanFields(input: unknown): Field[] | null {
  if (!Array.isArray(input) || input.length === 0 || input.length > 4) return null
  const set = new Set<Field>()
  for (const f of input) { if (typeof f !== 'string' || !(FIELDS as readonly string[]).includes(f)) return null; set.add(f as Field) }
  return FIELDS.filter((f) => set.has(f))
}

const enc = new TextEncoder()
export async function hmacHex(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('')
}

/** compare without leaking where the strings differ */
export function safeEqual(a: string, b: string): boolean {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return diff === 0
}

/** Checkout's signature: HMAC-SHA256(order_id + "|" + payment_id) with the key secret */
export async function checkoutSignatureOk(keySecret: string, orderId: string, paymentId: string, signature: string) {
  return safeEqual(await hmacHex(keySecret, `${orderId}|${paymentId}`), signature)
}

/** Webhook signature: HMAC-SHA256 of the raw request body with the webhook secret */
export async function webhookSignatureOk(webhookSecret: string, rawBody: string, signature: string) {
  return safeEqual(await hmacHex(webhookSecret, rawBody), signature)
}

/** CORS for the site's own address(es) only */
export function cors(origin: string | null, allowed: string[]) {
  const ok = origin && allowed.includes(origin)
  return {
    'Access-Control-Allow-Origin': ok ? origin! : allowed[0],
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}
export const siteOrigins = (env: string | undefined) =>
  (env || 'https://vijaysuprith.github.io,http://localhost:5173').split(',').map((s) => s.trim()).filter(Boolean)
