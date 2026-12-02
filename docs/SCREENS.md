# Screens

Field Ops Max v1.0.0. Routes below are the clickable prototype. On GitHub Pages they sit under `/FieldOpsMax-GB/` and end with a trailing slash (https://nobugawa.github.io/FieldOpsMax-GB/). Locally the same routes are at the site root. Sample records are pre-rendered for static export. Records created during a session (a new customer, or an invoice converted from an estimate) stay in browser memory and open in `next dev`.

| Screen | Route | What you can do |
| --- | --- | --- |
| Dashboard | `/` | November collections for GPPS and GPFM, open estimates, overdue balance, today's stops for the active brand |
| Today / Schedule | `/schedule` | Day and week, technician lanes, drag or tap to reschedule, travel hints, mock on-my-way text |
| Customers | `/customers` | Search, phone-only customers, save a customer with a phone number |
| Customer | `/customers/cust_lena` | Two properties and job history. `cust_helen` is phone-only. Signed-in customers open at `/customers/record?id=` |
| Branding | `/settings/branding` | Upload a GPPS or GPFM logo. Requires `docs/brand-logo.sql` before the path can be saved |
| Property | `/properties/prop_harbor` | Complex → buildings → units. `prop_unit_4b` has turnover history |
| Jobs | `/jobs` | Filter all, open estimates, in motion, closed. `?bucket=estimates` opens the estimate bucket |
| Job | `/jobs/job_helen` | Status chips and a timeline of lead, estimate, visit, photo. `job_marcus` links the good/better/best estimate |
| Estimate builder | `/estimates/est_marcus` | Price book and bundles, labor/parts/materials, internal cost and margin, customer preview, mock scope suggestion. `est_helen` is approved and can become the next invoice |
| Invoices | `/invoices` | Brand-scoped numbers. `?bucket=overdue` shows David Lang |
| Invoice | `/invoices/inv_naomi` | `INV-0000438`, deposit, balance, reminders, copy payment link, mock card pay |
| Technician | `/tech` | Today's stops, gate code, checklist, photo placeholders, signature, collect payment |
| Customer estimate | `/share/estimate/tok_est_1071` | Sell prices and tax only |
| Customer invoice | `/share/invoice/tok_inv_0438` | Balance and a pay link. No internal cost |
| Hosted pay (mock) | `/pay/tok_pay_0438` | Simulate a successful card or a decline. No card fields |
| Settings | `/settings` | Large-delete threshold, who you are working as, links to words, checklists, and trash |
| Words and labels | `/settings/terminology` | Tenant terms, singular and plural, presets, and number prefixes |
| Sign-in and security | `/settings/security` | Tenant login methods and authenticator policy. Mock only |
| Sign in | `/login` | Required when there is no session. Email link, 6-digit code, or Explore demo data. Google is shown and not available yet |
| Diagnostics | `/settings/diagnostics` | Canvass membership, sync, and column mismatch notes |
| Checklist library | `/settings/checklists` | Standard templates, versions, and history. Office only for edits |
| Trash | `/settings/trash` | Restore deleted items. Empty trash asks you to type EMPTY |
| Prospects | `/canvass` | Pipeline from Prospect through Won, Lost, and Do not contact. Filters for fit, loop, town, priority, and target type |
| Funnel | `/canvass/funnel` | Stage counts, conversion, visits, outcomes, follow-ups due |
| Route | `/canvass/route` | Today's loop. Plazas in stop order with tenant businesses, map legs, ask-for, pitch, leave-behind, and intel |
| Visit | `/canvass/visit?id=biz_4` | One-handed outcome chips, intel, photo, handwritten note, and a convert-to-lead confirm |
| Prospect | `/canvass/prospect?id=biz_4` | Visit timeline and change log. Lead and customer conversion keep the history |
| Channels | `/canvass/channels` | Referral channel, bid channel, and a CSV export of visits |
| Import | `/settings/import` | Canvass workbook (.xlsx) parsed in the browser into IndexedDB. Clear asks you to type CLEAR |

The footer on every screen reads the version from `package.json`.
