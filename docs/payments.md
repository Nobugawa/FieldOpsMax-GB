# Stripe test payments

Field Ops Max talks to Stripe only through two Supabase Edge Functions. The secret key never ships in the browser or in this repo. Square can be added later beside the same `PaymentProcessor` interface in `src/lib/payments.ts`. This build accepts `sk_test_` keys only.

Apply `docs/migrations/v110_payments.sql` before the first pay link. Until that table exists, or until the functions and secrets exist, the invoice shows **Payments not set up**.

## Deploy

From a machine logged into the Supabase CLI, in this repo:

```bash
supabase link --project-ref deviaecwjqugywjlfjxq
supabase secrets set STRIPE_SECRET_KEY=sk_test_... STRIPE_WEBHOOK_SECRET=whsec_... STRIPE_PUBLISHABLE_KEY=pk_test_...
supabase functions deploy stripe-checkout
supabase functions deploy stripe-webhook --no-verify-jwt
```

`supabase/config.toml` already sets `verify_jwt = false` for `stripe-webhook`, because Stripe does not send a Supabase token. `stripe-checkout` keeps JWT verification so only a signed-in staff session can open a checkout.

`SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` are provided to the functions by Supabase. Do not copy them into the Next.js app.

## Stripe dashboard (test mode)

1. Open [Stripe test mode](https://dashboard.stripe.com/test/apikeys) and copy the secret key that starts with `sk_test_`. Put it in `STRIPE_SECRET_KEY`. Do not use a live key. This build refuses `sk_live_`.
2. Developers → Webhooks → Add endpoint.
3. Endpoint URL: `https://deviaecwjqugywjlfjxq.supabase.co/functions/v1/stripe-webhook`
4. Event: `checkout.session.completed`.
5. Open the endpoint and copy the signing secret (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
6. On an invoice, **Get pay link** opens a hosted Checkout Session. **Take card here** opens Embedded Checkout inside the invoice. Both use the same invoice metadata, so `checkout.session.completed` records either payment. Pay with the test card `4242 4242 4242 4242`, any future date, and any CVC.
7. The in-app form needs a test publishable key. Set the function secret `STRIPE_PUBLISHABLE_KEY` to `pk_test_...` (the status action returns it), or set `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` on the static host. A missing or live key shows **In-app card form not set up** and leaves the pay link working. Never put `sk_` in the browser.
8. Redeploy `stripe-checkout` after this build. The webhook function is unchanged. Return URLs are built only from the allowed origins (Netlify production, deploy previews, GitHub Pages, and localhost) and otherwise fall back to `https://fieldopsmax.netlify.app`.
9. Apply `docs/migrations/v111_payments.sql` before editing or voiding a manual payment that was also saved in Supabase. Check and cash edits on the sample book still save locally if that migration is not applied yet.
7. The webhook records one `payments` row (idempotent on the Stripe event id, with the brand stored on the row) and marks that invoice `paid`.

The sample invoice book in the app is unchanged. The pay link mirrors that invoice into the `invoices` table first, keyed by the sample id.
