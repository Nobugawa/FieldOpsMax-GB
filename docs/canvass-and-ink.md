# Canvass funnel and ink

Signed-out canvass screens use the fictional sample list and show “Demo data — sign in to see your list.” Signed-in screens read and write the live Supabase project through `src/lib/canvass-repo.ts`. There is no `claim_membership` call. The tenant id comes from `staff_members` where `user_id` is the signed-in user. Visits use a client uuid and upsert on `id`. Photos, video, and ink go to the private `field-media` bucket at `{tenant_id}/canvass/{site_id}/{uuid}.{ext}`. Offline visits wait in IndexedDB and sync when the phone is online. The xlsx importer is device-only and does not replace the signed-in list. Column mismatches are listed under Settings → Diagnostics.

Field Ops Max v1.0.3. The canvass book is a field-test funnel. The ink pieces are reusable and are not tied to canvassing.

## Privacy

The site is a public static export. Do not commit a real prospect workbook. The repository ships a fictional list (about 40 businesses, 6 plazas, 2 loops). A real `.xlsx` is chosen on the phone, parsed in the browser with SheetJS (`xlsx`), and written to IndexedDB (`fom-canvass` / `datasets` / `imported`). It is not uploaded. Clear imported data asks the user to type `CLEAR`, then the fictional list shows again.

## Workbook

`parseCanvassWorkbook` in `src/lib/canvass/parse-xlsx.ts` reads by header name, not column position. Unknown headers land in `customFields`.

| Sheet | Header row | Notes |
| --- | --- | --- |
| Businesses | 3 | Biz ID, business name, loop, stop, priority, New Fit, ask-for, leave-behind, pitch, mall, address, town, lat, lng, and the rest of the canvass columns |
| Plazas | 3 | Mall ID, loop, stop, name, address, town, owner, manager, fit, ask-for |
| Loop A … Loop F | scanned | Title on row 1, drive summary on row 3, “Google Maps directions leg N” lines, then a stop table whose header contains Stop and Mall ID or Biz ID |
| Referral channel | 4 | Biz ID, Name, Type, Town, and the ask |
| Bid channel | 4 | Entity, Type, County, purchasing page, notes |
| Unrouted new stops | 3 | Read if present; extra columns stay in custom fields when a later pass maps them |

Stop order also comes from Loop + Stop # on Businesses and Plazas. New Fit values such as GPFM, GPPS, GPFM-intel, skip, and referral are stored as text.

## Stages and visits

`CANVASS_STAGES`: prospect, visited, contact_made, interested, estimate, won, lost, do_not_contact.

`VISIT_OUTCOMES`: closed, no_one_available, left_materials, spoke_gatekeeper, spoke_decision_maker, intel_only, interested, callback_requested, not_interested, already_has_vendor, do_not_contact, skipped.

`stageForOutcome` moves the card. Interested and callback open “Convert to lead?”. Saying yes sets `leadAt` and keeps the visit. A later “make customer” sets `customerName` and stage `won` without dropping visits. Export visits writes a CSV in the browser.

Screens: `/canvass`, `/canvass/funnel`, `/canvass/route`, `/canvass/visit?id=`, `/canvass/prospect?id=`, `/canvass/channels`, `/settings/import`. Query ids stay on static hosting when the imported ids were not known at build time.

## Stylus

`useStylus(ref, handlers, penOnly)` in `src/lib/ink/use-stylus.ts`.

- Listens to Pointer Events.
- Each point is `{ x, y, pressure, tiltX, tiltY, t, pointerType }`.
- Mouse pressure is treated as 0.5. A pen reports its own pressure and tilt (iPad Pencil, Android stylus, Windows pen).
- While a pen pointer is down, touch pointers are ignored (palm rejection).
- `penOnly` ignores every pointer that is not `pointerType === "pen"`.
- Points are smoothed with a light mix of the previous point (35%) and the new point (65%).
- Canvas coordinates are scaled from CSS pixels to the canvas bitmap.

## Handwriting area

`HandwritingArea` in `src/components/ink/handwriting-area.tsx`.

```ts
type InkDocument = {
  id: string;
  strokes: InkStroke[];
  pngDataUrl: string;
  ocr_status: "none" | "pending" | "done";
  ocr_text: string;
  ocr_engine: string;
  createdAt: string;
};
```

`InkStroke` is `{ id, color, width, points }` and each point matches the stylus point above. Save stores the vector strokes and a PNG data URL. `ocr_status` starts at `none`. This build does not call an OCR service. The component is the “Handwritten note” on a job and on a canvass visit. It is separate from the technician signature pad.

Props: `onSave?: (doc: InkDocument) => void`.

## Image annotation

`ImageAnnotator` in `src/components/ink/image-annotator.tsx`.

Layers: `pen`, `arrow`, `rect`, `circle`, `text`, `highlight`, `blur`, `measure`. They are stored as `AnnotationLayer[]` on a `PhotoAnnotation` (`id`, `sourceId`, `layers`, `pngDataUrl`, `createdAt`). Undo and redo keep their own stacks. Export draws the layers onto a copy and returns a flattened PNG. The source photo element is never painted back into. The same editor is on job photos, the technician stop, and the visit logger. Stylus and finger both work; pen-only uses the same toggle as handwriting.

## SQL (not applied)

`docs/canvass.sql` is a design snippet for a later migration. It is not run against any database.
