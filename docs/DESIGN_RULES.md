# Design rules

Field Ops Max v1.0.11. These rules apply to every screen.

## Footer version

The bottom-right of every screen shows the app version. The single source is the `version` field in `package.json`, rendered as `v1.0.11` from `src/lib/version.ts`.

## Terminology

Do not hard-code entity labels. Nav, titles, buttons, empty states, dialogs, the technician phone, document previews, trash, and checklists read words through the terminology helper (`t("job.plural")` style, with singular, plural, and capitalization).

The words belong to the tenant. This prototype stores one set in the browser (`localStorage`). A future per-person override is possible and is not built. Number prefixes for jobs, estimates, and invoices are part of the same tenant setting. GPFM still shows a brand mark in front of the prefix.

## Sign-in

Sign-in methods and authenticator rules are a tenant policy, stored in this prototype in `localStorage`. The settings screen is a mock: it does not send email, texts, or TOTP challenges. Phone SMS stays off until an SMS provider is approved. A later build maps this to Supabase Auth (password, email OTP and magic link, phone OTP, Google OAuth, and TOTP MFA). Admin roles that require MFA would be enforced at AAL2 with row-level security. The stored shape is `tenant_settings.auth_policy` jsonb. See `docs/auth-policy.sql`. Nothing is applied.

## Canvass and ink

The public site never ships a real canvass workbook. The sample list is fictional. A file chosen in Settings → Import is parsed with SheetJS in the browser and stored in IndexedDB on that device. Clearing it asks you to type CLEAR. Handwritten notes and photo marks are separate from the signature pad. See `docs/canvass-and-ink.md`.

## Type

The whole app uses Arial, including headings: `font-family: Arial, Helvetica, sans-serif`. No serif faces.

## Desktop width

On desktop, modals, sheets, lists, and table rows do not stretch edge to edge.

- Page content sits in a column about 840px wide.
- Pickers and modals cap at about 640–800px and stay centered. Bottom sheets cap at 720px.
- A price sits next to its label, or the row uses striping or leader dots. Do not park the name on the far left and the price on the far right of a wide row.

## Trash and type-to-confirm

Deleting a small item moves it to Trash. Trash lists what was deleted and can restore it. Settings shows the dollar threshold for a large delete.

Deleting an item at or above that threshold, and Empty Trash, open a type-to-confirm dialog. The dialog shows the item name or a code. The confirm button stays disabled until the user types that text exactly.

## Checklists

Settings holds the checklist library. A standard template has a name, a brand, a job type, and items. Items can be required and can need a photo, and they can be reordered.

Editing a standard saves a new version. The screen shows the version number and the history. Older versions stay as they were.

A job, and the technician phone stop, use a per-job copy of one template version. People can add, remove, reword, and reorder items on that copy without changing the standard.

Every checklist and every item keeps a change log: the person's name and a date-time stamp in Eastern Time, for example `Malik checked "HVAC filter replaced", Dec 1 2026 3:24 PM ET`.

Technicians work the job copy. Editing standard templates is limited to the owner and the office. The library says so.
