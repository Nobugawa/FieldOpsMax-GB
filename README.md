# Field Ops Max

Mobile-first office and field prototype for a multi-tenant home-services business. The first tenant is Great Precision. Two brands stay visibly separate:

- **GPPS** — Great Precision Property Services, North Jersey handyman and property work. Estimates continue `EST-0001071`. Invoices continue `INV-0000438`.
- **GPFM** — Great Precision Facilities Management, multi-unit buildings. Its own logo, colors, and `GPFM-EST-` / `GPFM-INV-` numbers.

The demo day is Monday, November 30, 2026. New Jersey sales tax is 6.625% on taxable lines.

## Run it

```bash
npm install
npm run dev
```

The dev server uses Turbopack. Open the URL it prints.

```bash
npm run build   # static export to out/ at the site root
npm test        # tax rounding and sample invoice balances
```

`output: "export"` in `next.config.ts` writes a static site. Leave `NEXT_PUBLIC_BASE_PATH` unset for local dev so the app stays at `/`. The Pages build sets it to `/FieldOpsMax-GB`, which becomes Next’s `basePath` and `assetPrefix`. Routes use a trailing slash, and `public/.nojekyll` is copied into the export.

Public preview (after GitHub Pages is enabled for Actions): https://nobugawa.github.io/FieldOpsMax-GB/

`next dev` still allows an invoice created from an estimate during the session. Refreshing the browser restores the sample book.

The version in the bottom-right of every screen is `v` plus the `version` field in `package.json` (`src/lib/version.ts`).

## What is mocked

All data lives in the browser. `src/lib/data/repository.ts` is the seam. `createMemoryRepository()` in `src/lib/data/memory-repository.ts` clones `src/lib/data/seed.ts`. Screens talk to the React store, and the store calls the repository.

There is no database, no Supabase project, no Stripe account, and no secrets. Photos are colored placeholders. “On my way”, email, and SMS only draft a message. “Pay with card” is a mock hosted page: it records a payment row and never asks for a card number. The “Suggest scope” panel is labeled mock and does not call a model. The contractor accepts a suggestion before it touches the estimate.

Customer share pages (`/share/estimate/...`, `/share/invoice/...`) show sell prices and tax. Cost and margin stay on the office estimate and behind the invoice’s internal switch.

A customer can be saved with a phone number and no email. The job is the container: its timeline links the lead, estimates, visits, photos, invoices, and payments.

Canvassing (`/canvass`) shows a fictional list until you sign in. Sign-in is a Supabase email link or 6-digit code. The signed-in list is the live canvass book and syncs across devices. The xlsx importer stays on this device and does not replace that list. Handwritten notes and photo markup are separate from the signature pad (`docs/canvass-and-ink.md`). Jobs, invoices, and the schedule stay on the sample book.

Screen routes are listed in [docs/SCREENS.md](docs/SCREENS.md). The table shapes are in [docs/schema/phase1.sql](docs/schema/phase1.sql), and `src/lib/data/types.ts` matches that file.

## Next: Supabase

Replace `createMemoryRepository()` with an implementation of `FieldOpsRepository` that reads and writes Postgres.

1. Create a Supabase project and apply `docs/schema/phase1.sql` (generate uuid keys if you prefer them to the sample text ids).
2. Put `organization_id` on every tenant table. Enable RLS. Staff policies should compare `organization_id` to a claim on the JWT. Brand filters are application rules on top of that, so a GPPS dispatcher does not edit GPFM document numbers.
3. Customer share links are a narrow public read by `share_token`, and that query must omit `unit_cost_cents`.
4. Keep the screen components. They already call repository methods instead of importing the seed.
5. Store photos in Supabase Storage. The `photos` row keeps the caption and kind.
6. Do not point the prototype at production customer data.

## Next: Stripe

Card data stays on Stripe. Use Checkout (hosted page) or Elements. Field Ops Max stores the Checkout session id and the payment result, never a PAN, so the app stays out of PCI scope.

1. Create a Checkout Session for `pay_token` when someone opens the payment link. Success and cancel URLs return to the invoice.
2. A webhook (`checkout.session.completed`) writes the `payments` row. The mock button is the stand-in for that webhook.
3. Deposits and partial payments are additional payments against the same invoice. Balance is total minus succeeded payments.
4. Reminders are the `reminder_rules` rows. A later scheduled function sends SMS or email. This prototype only stores the toggles.

**Outside contractors, later.** Stripe Connect can onboard a contractor to their own account.

- **Platform fee:** a Connect destination charge or separate charge with an application fee, if Great Precision takes a percentage.
- **Fee-free:** a direct charge on the contractor’s connected account, with no application fee, when the contractor pays Stripe’s processing fee themselves.

GPPS and GPFM can stay on one platform account until a contractor who is not on payroll needs their own payouts. Connect is optional and not part of this prototype.
