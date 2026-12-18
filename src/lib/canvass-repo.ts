import type { SupabaseClient } from "@supabase/supabase-js";
import { logDiagnostic } from "@/lib/diagnostics";
import type { CanvassDataset, CanvassVisit } from "@/lib/canvass/types";
import { cell, mapLiveCanvass, type Membership } from "@/lib/canvass/map-live";

type Row = Record<string, unknown>;

function emptyDataset(): CanvassDataset {
  return { businesses: [], plazas: [], loops: [], referrals: [], bids: [] };
}

export { COLUMN_MAP, mapLiveCanvass } from "@/lib/canvass/map-live";
export type { Membership } from "@/lib/canvass/map-live";

const PAGE = 1000;

const VISIT_COLUMNS = "id, site_id, visited_at, outcome, outcomes, spoke_with, spoke_with_role, leave_behinds, intel_fm_company, intel_platform, intel_management_company, notes, follow_up_date, photo_attachment_ids, ink_document_id, deleted_at";

async function selectVisits(client: SupabaseClient): Promise<Row[]> {
  try {
    return await selectAll(client, "canvass_visits", VISIT_COLUMNS, true);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/outcomes/i.test(message)) throw error;
    logDiagnostic("canvass_visits.outcomes is missing", "Apply docs/migrations/v107_canvass_outcomes.sql. Using the primary outcome only.");
    return selectAll(client, "canvass_visits", VISIT_COLUMNS.replace("outcome, outcomes,", "outcome,"), true);
  }
}

async function selectAll(client: SupabaseClient, table: string, columns: string, softDelete: boolean): Promise<Row[]> {
  let list = columns;
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    let query = client.from(table).select(list);
    if (softDelete) query = query.is("deleted_at", null);
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) {
      logDiagnostic(`${table} select failed`, `${error.message}. Columns: ${list}`);
      if (list !== "*") {
        list = "*";
        rows.length = 0;
        from = -PAGE;
        continue;
      }
      throw new Error(`${table}: ${error.message}`);
    }
    const batch = (data ?? []) as unknown as Row[];
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }
  return rows;
}

export async function loadMembership(client: SupabaseClient): Promise<Membership | null> {
  const { data: userData, error: userError } = await client.auth.getUser();
  if (userError) {
    logDiagnostic("auth.getUser failed", userError.message);
    throw new Error(userError.message);
  }
  const userId = userData.user?.id;
  if (!userId) return null;
  const { data, error } = await client
    .from("staff_members")
    .select("id, tenant_id, display_name, email, role, user_id")
    .eq("user_id", userId)
    .is("deleted_at", null);
  if (error) {
    logDiagnostic("staff_members select failed", error.message);
    throw new Error(error.message);
  }
  const row = (data ?? [])[0] as Row | undefined;
  if (!row) return null;
  return {
    staffId: cell(row, "id"),
    tenantId: cell(row, "tenant_id"),
    displayName: cell(row, "display_name"),
    email: cell(row, "email"),
    role: cell(row, "role"),
  };
}

export async function loadLiveCanvass(client: SupabaseClient): Promise<{ data: CanvassDataset; membership: Membership | null; notice: string }> {
  const membership = await loadMembership(client);
  if (!membership) {
    return { data: emptyDataset(), membership: null, notice: "Signed in, but this email is not on the staff list yet." };
  }
  const [sites, routes, stops, links, visits, bids, targets] = await Promise.all([
    selectAll(client, "canvass_sites", "id, tenant_id, site_kind, parent_site_id, biz_code, name, category, address, line1, city, town, phone, website, latitude, longitude, fit, priority, target_type_id, ask_for, leave_behind, pitch_angle, intel_prompt, owner_name, manager_name, loop_code, stop_number, stage, lead_at, customer_name, customer_id, follow_up_date, notes, custom_fields, legacy_id, deleted_at", true),
    selectAll(client, "canvass_routes", "id, code, name, title, day_label, planned_on, status, drive_minutes, miles, drive_summary, maps_legs, deleted_at", true),
    selectAll(client, "canvass_stops", "id, route_id, site_id, stop_order, stop_kind, stop_name, stop_address, google_maps_url, deleted_at", true),
    selectAll(client, "canvass_stop_sites", "tenant_id, stop_id, site_id", false),
    selectVisits(client),
    selectAll(client, "bid_issuers", "id, name, issuer_type, county, purchasing_url, portal_url, portal_name, notes, custom_fields, deleted_at", true),
    selectAll(client, "canvass_target_types", "id, name, deleted_at", true),
  ]);
  const mapped = mapLiveCanvass({ sites, routes, stops, links, visits, bids, targets, attachments: [] });
  for (const item of mapped.notes) logDiagnostic("Column or value mismatch", item);
  const withPhotos = await attachSignedPhotos(client, mapped.data, visits);
  return { data: withPhotos, membership, notice: "" };
}

async function attachSignedPhotos(client: SupabaseClient, data: CanvassDataset, visits: Row[]): Promise<CanvassDataset> {
  const ids = visits.flatMap((row) => (Array.isArray(row.photo_attachment_ids) ? row.photo_attachment_ids.map(String) : []));
  if (!ids.length) return data;
  const { data: files, error } = await client.from("attachments").select("id, storage_path, storage_bucket").in("id", ids.slice(0, 100)).is("deleted_at", null);
  if (error) {
    logDiagnostic("attachments select failed", error.message);
    return data;
  }
  const paths = new Map<string, string>();
  for (const file of files ?? []) {
    const path = cell(file as Row, "storage_path");
    if (!path) continue;
    const signed = await client.storage.from(cell(file as Row, "storage_bucket") || "field-media").createSignedUrl(path, 60 * 60);
    if (signed.error) logDiagnostic("signed url failed", signed.error.message);
    else if (signed.data?.signedUrl) paths.set(cell(file as Row, "id"), signed.data.signedUrl);
  }
  const urlByVisit = new Map<string, string>();
  for (const row of visits) {
    const photoIds = Array.isArray(row.photo_attachment_ids) ? row.photo_attachment_ids.map(String) : [];
    const url = photoIds.map((id) => paths.get(id)).find(Boolean);
    if (url) urlByVisit.set(cell(row, "id"), url);
  }
  return {
    ...data,
    businesses: data.businesses.map((business) => ({
      ...business,
      visits: business.visits.map((visit) => ({ ...visit, photoDataUrl: urlByVisit.get(visit.id) || visit.photoDataUrl })),
    })),
  };
}

export async function loadChangeLog(client: SupabaseClient, siteId: string): Promise<Row[]> {
  const { data, error } = await client
    .from("record_change_log")
    .select("occurred_at, action, entity_table, entity_id, old_values, new_values")
    .or(`entity_id.eq.${siteId},parent_id.eq.${siteId}`)
    .order("occurred_at", { ascending: false })
    .limit(80);
  if (error) {
    logDiagnostic("record_change_log select failed", error.message);
    throw new Error(error.message);
  }
  return (data ?? []) as unknown as Row[];
}

export async function updateLiveVisit(client: SupabaseClient, visitId: string, patch: Record<string, unknown>): Promise<void> {
  let saved = await client.from("canvass_visits").update(patch).eq("id", visitId);
  if (saved.error && /outcomes/i.test(saved.error.message)) {
    const { outcomes: _ignored, ...rest } = patch;
    void _ignored;
    saved = await client.from("canvass_visits").update(rest).eq("id", visitId);
  }
  if (saved.error) {
    logDiagnostic("canvass_visits update failed", saved.error.message);
    throw new Error(saved.error.message);
  }
}

export function isOfflineError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  const message = error instanceof Error ? error.message : String(error ?? "");
  return /failed to fetch|network|load failed|offline|timeout/i.test(message);
}

function dataUrlToBlob(dataUrl: string): { blob: Blob; ext: string } | null {
  const comma = dataUrl.indexOf(",");
  const match = /^data:([^;,]+);base64/.exec(dataUrl.slice(0, comma));
  if (!match || comma < 0) return null;
  const mime = match[1];
  const binary = atob(dataUrl.slice(comma + 1));
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  const ext = mime.includes("png") ? "png" : mime.includes("jpeg") ? "jpg" : mime.includes("webp") ? "webp" : mime.includes("mp4") ? "mp4" : mime.includes("webm") ? "webm" : mime.includes("quicktime") ? "mov" : "bin";
  return { blob: new Blob([bytes], { type: mime }), ext };
}

async function uploadBlob(client: SupabaseClient, tenantId: string, siteId: string, blob: Blob, ext: string, visitId: string, kind: string): Promise<string> {
  const id = crypto.randomUUID();
  const path = `${tenantId}/canvass/${siteId}/${id}.${ext}`;
  const uploaded = await client.storage.from("field-media").upload(path, blob, { contentType: blob.type || "application/octet-stream", upsert: false });
  if (uploaded.error) {
    logDiagnostic("field-media upload failed", uploaded.error.message);
    throw new Error(uploaded.error.message);
  }
  const inserted = await client.from("attachments").insert({
    id,
    tenant_id: tenantId,
    storage_bucket: "field-media",
    storage_path: path,
    file_name: `${id}.${ext}`,
    mime_type: blob.type || null,
    size_bytes: blob.size,
    kind,
    canvass_site_id: siteId,
    canvass_visit_id: visitId,
    customer_visible: false,
  });
  if (inserted.error) {
    logDiagnostic("attachments insert failed", inserted.error.message);
    throw new Error(inserted.error.message);
  }
  return id;
}

export async function saveLiveVisit(
  client: SupabaseClient,
  membership: Membership,
  businessId: string,
  visit: CanvassVisit,
  options: { asLead: boolean; makeCustomer: boolean; customerName?: string },
): Promise<void> {
  const visitRow = {
    id: visit.id,
    tenant_id: membership.tenantId,
    site_id: businessId,
    staff_id: membership.staffId,
    visited_at: visit.at,
    spoke_with: visit.spokeWith || null,
    spoke_with_role: visit.role || null,
    outcome: visit.outcome,
    outcomes: visit.outcomes?.length ? visit.outcomes : [visit.outcome],
    follow_up_date: visit.followUp || null,
    leave_behinds: visit.leaveBehinds,
    intel_fm_company: visit.fmCompany || null,
    intel_platform: visit.platform || null,
    intel_management_company: visit.pmCompany || null,
    notes: visit.notes || null,
    client_created_at: visit.at,
  };
  let saved = await client.from("canvass_visits").upsert(visitRow, { onConflict: "id" });
  if (saved.error && /outcomes/i.test(saved.error.message)) {
    logDiagnostic("canvass_visits.outcomes is missing", "Apply docs/migrations/v107_canvass_outcomes.sql. Saved the primary outcome only.");
    const { outcomes: _ignored, ...withoutOutcomes } = visitRow;
    void _ignored;
    saved = await client.from("canvass_visits").upsert(withoutOutcomes, { onConflict: "id" });
  }
  if (saved.error) {
    logDiagnostic("canvass_visits upsert failed", `${saved.error.message}. Columns: ${Object.keys(visitRow).join(", ")}`);
    throw new Error(saved.error.message);
  }

  const photoIds: string[] = [];
  let inkId: string | null = null;
  try {
    const shots = visit.photos?.length ? visit.photos : visit.photoDataUrl ? [{ id: visit.id, dataUrl: visit.photoDataUrl, annotationPng: visit.annotationPng, annotationLayers: visit.annotationLayers }] : [];
    for (const shot of shots) {
      if (!shot.dataUrl.startsWith("data:")) continue;
      const file = dataUrlToBlob(shot.dataUrl);
      if (!file) continue;
      const photoId = await uploadBlob(client, membership.tenantId, businessId, file.blob, "jpg", visit.id, "photo");
      photoIds.push(photoId);
      if (shot.annotationPng?.startsWith("data:")) {
        const flat = dataUrlToBlob(shot.annotationPng);
        if (flat) {
          const rendered = await uploadBlob(client, membership.tenantId, businessId, flat.blob, "png", visit.id, "annotation");
          const annotation = await client.from("photo_annotations").insert({
            id: crypto.randomUUID(),
            tenant_id: membership.tenantId,
            source_attachment_id: photoId,
            layers: shot.annotationLayers ?? [],
            rendered_attachment_id: rendered,
          });
          if (annotation.error) logDiagnostic("photo_annotations insert failed", annotation.error.message);
        }
      }
    }
    if (visit.handwritingNote.startsWith("data:")) {
      const file = dataUrlToBlob(visit.handwritingNote);
      if (file) {
        const attachmentId = await uploadBlob(client, membership.tenantId, businessId, file.blob, file.ext, visit.id, "ink");
        inkId = crypto.randomUUID();
        const ink = await client.from("ink_documents").insert({
          id: inkId,
          tenant_id: membership.tenantId,
          subject_type: "canvass_visit",
          subject_id: visit.id,
          strokes: visit.inkStrokes ?? [],
          rendered_attachment_id: attachmentId,
          ocr_status: "none",
          ocr_text: null,
          ocr_engine: null,
        });
        if (ink.error) {
          logDiagnostic("ink_documents insert failed", ink.error.message);
          inkId = null;
        }
      }
    }
    if (photoIds.length || inkId) {
      const linked = await client.from("canvass_visits").update({
        photo_attachment_ids: photoIds,
        ink_document_id: inkId,
      }).eq("id", visit.id);
      if (linked.error) logDiagnostic("canvass_visits media update failed", linked.error.message);
    }
  } catch (error) {
    logDiagnostic("Visit media was not stored", error instanceof Error ? error.message : String(error));
  }

  const stage = options.makeCustomer ? "won" : options.asLead ? "lead" : visit.outcome === "do_not_contact" ? "do_not_contact" : visit.outcome === "not_interested" || visit.outcome === "already_has_vendor" ? "lost" : visit.outcome === "spoke_decision_maker" ? "contact_made" : visit.outcome === "interested" || visit.outcome === "callback_requested" ? "interested" : "visited";
  const patch: Row = {
    stage,
    stage_source: options.makeCustomer ? "manual" : options.asLead ? "lead_conversion" : "visit",
    stage_visit_id: visit.id,
    stage_reason: visit.outcome,
    follow_up_date: visit.followUp || null,
  };
  if (options.asLead || options.makeCustomer) {
    patch.lead_at = visit.at;
    patch.lead_confirmed_by = membership.staffId;
    patch.lead_confirmed_at = new Date().toISOString();
  }
  if (options.makeCustomer && options.customerName) patch.customer_name = options.customerName;
  if (visit.fmCompany) patch.intel_fm_company = visit.fmCompany;
  if (visit.platform) patch.intel_platform = visit.platform;
  if (visit.pmCompany) patch.intel_management_company = visit.pmCompany;
  const updated = await client.from("canvass_sites").update(patch).eq("id", businessId);
  if (updated.error) {
    logDiagnostic("canvass_sites update failed", `${updated.error.message}. Columns: ${Object.keys(patch).join(", ")}`);
    throw new Error(updated.error.message);
  }
}

export type NewProspectInput = {
  id: string;
  name: string;
  street: string;
  town: string;
  state: string;
  postalCode: string;
  fit: "gpps" | "gpfm" | "both";
  priority: "high" | "med" | "low";
  stage: string;
  targetTypeId: string;
  category: string;
  loop: string;
  contact: string;
  phone: string;
  email: string;
  notes: string;
};

export async function saveLiveProspect(client: SupabaseClient, membership: Membership, input: NewProspectInput): Promise<void> {
  const inserted = await client.from("canvass_sites").insert({
    id: input.id,
    tenant_id: membership.tenantId,
    site_kind: "business",
    name: input.name,
    fit: input.fit,
    priority: input.priority,
    stage: input.stage,
    line1: input.street || null,
    address: input.street || null,
    town: input.town || null,
    city: input.town || null,
    phone: input.phone || null,
    notes: input.notes || null,
    category: input.category || null,
    target_type_id: input.targetTypeId || null,
    loop_code: input.loop || null,
    ask_for: input.contact || null,
    custom_fields: {
      email: input.email,
      state: input.state,
      postal_code: input.postalCode,
    },
  });
  if (inserted.error) {
    logDiagnostic("canvass_sites insert failed", inserted.error.message);
    throw new Error(inserted.error.message);
  }
}

export async function saveLiveStage(client: SupabaseClient, businessId: string, patch: Row): Promise<void> {
  const updated = await client.from("canvass_sites").update(patch).eq("id", businessId);
  if (updated.error) {
    logDiagnostic("canvass_sites update failed", `${updated.error.message}. Columns: ${Object.keys(patch).join(", ")}`);
    throw new Error(updated.error.message);
  }
}
