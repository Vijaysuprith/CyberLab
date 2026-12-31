# Online payments with Razorpay (field passes)

Field passes cost Rs 49 per field for 30 days (5% off for two fields, 10% off for three or four). Every challenge
stays free. Payments use Razorpay Standard Checkout: the member pays in Razorpay's own window, so SkillDeck never sees
card, UPI or bank details.

## How it works

1. **Plans page:** the member picks fields and presses "Pay with Razorpay" (shown only when the owner switches
   *Online payments* on in Dashboard > Subscribers).
2. **`supabase/functions/razorpay-order`** (signed-in only): works out the price on the server, creates a Razorpay
   order (Orders API) and a `payments` row.
3. **Razorpay Checkout** takes the payment.
4. **`razorpay-verify`** checks `HMAC-SHA256(order_id|payment_id, key secret)` against Razorpay's signature, for an
   order this member created, then calls `apply_payment`, which adds 30 days to each paid field.
5. **`razorpay-webhook`** (backup, in case the tab was closed) checks `X-Razorpay-Signature` =
   `HMAC-SHA256(raw body, webhook secret)` and calls the same `apply_payment`, which is safe to repeat and checks the
   amount.

Only `service_role` (the functions) can write payments or apply them (migration 0018). `npm run test:db` checks the
prices, both signatures and the database rules.

## Set up (Vijay, once) — start in Test mode

1. **Razorpay account:** sign up at https://razorpay.com and stay in **Test mode** (toggle at the top of the dashboard).
2. **Test API keys:** Account & Settings > API Keys > Generate Test Key. Keep the window open; the secret is shown once.
3. **Supabase function secrets:** Supabase dashboard > Edge Functions > Secrets (or Project Settings > Edge Functions),
   add:
   - `RAZORPAY_KEY_ID` = the test Key ID (starts with `rzp_test_`)
   - `RAZORPAY_KEY_SECRET` = the test Key Secret
   - `RAZORPAY_WEBHOOK_SECRET` = any long random text you make up (also used in step 5)
   Never put these in the repo, a GitHub variable or a chat.
4. **Deploy the functions:** create a Supabase access token (Supabase > Account > Access Tokens), then GitHub repo >
   Settings > Secrets and variables > Actions > **New repository secret** `SUPABASE_ACCESS_TOKEN`. Then Actions >
   *Deploy Edge Functions* > Run workflow. (After that, every change to `supabase/functions` deploys by itself.)
5. **Webhook:** Razorpay dashboard > Account & Settings > Webhooks > Add New Webhook:
   - URL: `https://adhtcqlvxsjocbrzxrjt.supabase.co/functions/v1/razorpay-webhook`
   - Secret: the same text as `RAZORPAY_WEBHOOK_SECRET`
   - Events: `payment.captured` and `order.paid`
6. **Database:** run `supabase/migrations/0018_payments.sql` in the SQL editor.
7. **Switch on:** Dashboard > Subscribers > *Online payments* on. Buy a pass with Razorpay's test card or test UPI and
   check that it appears in the Premium console and under Recent payments.
8. **Going live:** finish Razorpay's activation (KYC, website review: the site's Terms, Privacy, Refund and Contact pages
   are linked in the footer), generate **Live** keys, replace the two key secrets and the webhook (in Live mode), and
   test once with a real Rs 49 payment.
