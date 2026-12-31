// Checks the payment helpers the Razorpay functions use: prices, field validation and both signatures.
// Run: npx tsx scripts/payments_test.ts (part of npm run test:db)
import { createHmac } from 'node:crypto'
import { pricePaise, cleanFields, checkoutSignatureOk, webhookSignatureOk, hmacHex, cors, siteOrigins } from '../supabase/functions/_shared/core.ts'

let pass = 0, fail = 0
const ok = (name: string, cond: boolean) => { if (cond) pass++; else { fail++; console.log('FAIL', name) } }

ok('1 field is Rs 49', pricePaise(['dsa']) === 4900)
ok('2 fields are 5% off: Rs 93.10', pricePaise(['dsa', 'cloud']) === 9310)
ok('3 fields are 10% off: Rs 132.30', pricePaise(['dsa', 'cloud', 'data']) === 13230)
ok('4 fields are 10% off: Rs 176.40', pricePaise(['dsa', 'cloud', 'data', 'cyber']) === 17640)
ok('fields are cleaned and ordered', JSON.stringify(cleanFields(['dsa', 'cyber', 'dsa'])) === '["cyber","dsa"]')
ok('unknown fields are refused', cleanFields(['dsa', 'gold']) === null && cleanFields([]) === null && cleanFields('dsa') === null && cleanFields(['a', 'b', 'c', 'd', 'e']) === null)
const secret = 'test_secret_123'
const sig = createHmac('sha256', secret).update('order_ABC|pay_XYZ').digest('hex')
ok('HMAC matches Node crypto', (await hmacHex(secret, 'order_ABC|pay_XYZ')) === sig)
ok('a correct checkout signature passes', await checkoutSignatureOk(secret, 'order_ABC', 'pay_XYZ', sig))
ok('a wrong payment id fails', !(await checkoutSignatureOk(secret, 'order_ABC', 'pay_OTHER', sig)))
ok('a wrong secret fails', !(await checkoutSignatureOk('other', 'order_ABC', 'pay_XYZ', sig)))
ok('an empty signature fails', !(await checkoutSignatureOk(secret, 'order_ABC', 'pay_XYZ', '')))
const body = '{"event":"payment.captured","payload":{"payment":{"entity":{"id":"pay_1","order_id":"order_1","amount":4900}}}}'
const wsig = createHmac('sha256', 'whsec').update(body).digest('hex')
ok('a correct webhook signature passes', await webhookSignatureOk('whsec', body, wsig))
ok('a changed webhook body fails', !(await webhookSignatureOk('whsec', body.replace('4900', '100'), wsig)))
ok('CORS answers only the site', cors('https://evil.example', siteOrigins(undefined))['Access-Control-Allow-Origin'] === 'https://vijaysuprith.github.io'
  && cors('https://vijaysuprith.github.io', siteOrigins(undefined))['Access-Control-Allow-Origin'] === 'https://vijaysuprith.github.io')

console.log(`payments: ${pass} passed, ${fail} failed`)
process.exit(fail ? 1 : 0)
