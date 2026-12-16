import type { SupabaseClient } from "@supabase/supabase-js";
import { logDiagnostic } from "@/lib/diagnostics";
import { loadMembership, type Membership } from "@/lib/canvass-repo";

export type CustomerRow = {
  id: string;
  displayName: string;
  companyName: string;
  email: string;
  mobile: string;
  phone: string;
  accountType: string;
  accountSubtype: string;
  status: string;
  needsReview: boolean;
  reviewReasons: string[];
  notes: string;
  city: string;
  brands: string[];
  website: string;
  nextFollowUp: string;
  preferredContact: string;
  tags: string[];
  billToId: string;
  billToName: string;
  customFields: Record<string, string>;
};

export type CustomerLocation = {
  id: string;
  label: string;
  line1: string;
  line2: string;
  city: string;
  state: string;
  postalCode: string;
  isPrimary: boolean;
  isBilling: boolean;
  accessNotes: string;
};

export type CustomerContact = {
  id: string;
  name: string;
  relationship: string;
  email: string;
  mobile: string;
  phone: string;
  isPrimary: boolean;
};

export type CustomerDetail = CustomerRow & {
  locations: CustomerLocation[];
  contacts: CustomerContact[];
};

type Row = Record<string, unknown>;

function text(row: Row, key: string): string {
  const value = row[key];
  return value == null ? "" : String(value);
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

const PAGE = 1000;

async function pageRows(client: SupabaseClient, table: string, columns: string, softDelete: boolean): Promise<Row[]> {
  const rows: Row[] = [];
  for (let from = 0; ; from += PAGE) {
    let query = client.from(table).select(columns);
    if (softDelete) query = query.is("deleted_at", null);
    const { data, error } = await query.range(from, from + PAGE - 1);
    if (error) {
      logDiagnostic(`${table} select failed`, error.message);
      throw new Error(error.message);
    }
    const batch = (data ?? []) as unknown as Row[];
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }
  return rows;
}

async function selectAll(client: SupabaseClient, table: string, columns: string): Promise<Row[]> {
  return pageRows(client, table, columns, true);
}

const CUSTOMER_COLUMNS = "id, display_name, company_name, email, mobile, phone, account_type, account_subtype, status, needs_review, review_reasons, notes, custom_fields, deleted_at";

function customMap(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const fields: Record<string, string> = {};
  for (const [key, item] of Object.entries(value as Record<string, unknown>)) {
    if (item == null || item === "" || typeof item === "object") continue;
    fields[key] = String(item);
  }
  return fields;
}

function extraFields(row: Row): { website: string; nextFollowUp: string } {
  const fields = row.custom_fields && typeof row.custom_fields === "object" ? row.custom_fields as Row : {};
  return {
    website: text(row, "website") || text(fields, "website"),
    nextFollowUp: text(row, "next_follow_up_on") || text(fields, "next_follow_up_on").slice(0, 10),
  };
}

async function selectCustomers(client: SupabaseClient): Promise<Row[]> {
  try {
    return await selectAll(client, "customers", `${CUSTOMER_COLUMNS}, website, next_follow_up_on`);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (!/website|next_follow_up/i.test(message)) throw error;
    logDiagnostic("Apply docs/migrations/v110_customer_fields.sql", message);
    return selectAll(client, "customers", CUSTOMER_COLUMNS);
  }
}

export async function loadCustomerDirectory(client: SupabaseClient, brandCode: string): Promise<{ rows: CustomerRow[]; notice: string }> {
  const membership = await loadMembership(client);
  if (!membership) return { rows: [], notice: "Signed in, but this email is not on the staff list yet." };
  const [brands, links, customers, places] = await Promise.all([
    selectAll(client, "brands", "id, code, display_name, deleted_at"),
    pageRows(client, "customer_brands", "customer_id, brand_id, is_home", false),
    selectCustomers(client),
    selectAll(client, "customer_locations", "id, customer_id, city, is_primary, deleted_at"),
  ]);
  void membership;
  const brandById = new Map(brands.map((row) => [text(row, "id"), text(row, "code").toLowerCase()]));
  const wanted = brandCode.toLowerCase();
  const allowed = new Set(
    links
      .filter((link) => brandById.get(text(link, "brand_id")) === wanted)
      .map((link) => text(link, "customer_id")),
  );
  const brandsFor = new Map<string, string[]>();
  for (const link of links) {
    const id = text(link, "customer_id");
    const code = brandById.get(text(link, "brand_id"));
    if (!code) continue;
    const list = brandsFor.get(id) ?? [];
    list.push(code.toUpperCase());
    brandsFor.set(id, list);
  }
  const cityFor = new Map<string, string>();
  for (const place of places) {
    if (place.is_primary === true || !cityFor.has(text(place, "customer_id"))) {
      cityFor.set(text(place, "customer_id"), text(place, "city"));
    }
  }
  const rows = customers
    .filter((row) => allowed.has(text(row, "id")))
    .map((row) => ({
      id: text(row, "id"),
      displayName: text(row, "display_name") || "Unnamed",
      companyName: text(row, "company_name"),
      email: text(row, "email"),
      mobile: text(row, "mobile"),
      phone: text(row, "phone"),
      accountType: text(row, "account_type") || "residential",
      accountSubtype: text(row, "account_subtype"),
      status: text(row, "status") || "active",
      needsReview: row.needs_review === true,
      reviewReasons: strings(row.review_reasons),
      notes: text(row, "notes"),
      city: cityFor.get(text(row, "id")) ?? "",
      brands: brandsFor.get(text(row, "id")) ?? [],
      ...extraFields(row),
      preferredContact: "",
      tags: [],
      billToId: "",
      billToName: "",
      customFields: {},
    }));
  return { rows, notice: "" };
}

export async function loadCustomerDetail(client: SupabaseClient, id: string): Promise<CustomerDetail | null> {
  const columns = "id, display_name, company_name, email, mobile, phone, account_type, account_subtype, status, needs_review, review_reasons, notes, custom_fields, website, next_follow_up_on, preferred_contact, tags, bill_to_customer_id";
  const first = await client.from("customers").select(columns).eq("id", id).is("deleted_at", null).maybeSingle();
  let record = first.data as unknown as Row | null;
  let error = first.error;
  if (error && /website|next_follow_up/i.test(error.message)) {
    logDiagnostic("Apply docs/migrations/v110_customer_fields.sql", error.message);
    const fallback = await client.from("customers").select("id, display_name, company_name, email, mobile, phone, account_type, account_subtype, status, needs_review, review_reasons, notes, custom_fields").eq("id", id).is("deleted_at", null).maybeSingle();
    record = fallback.data as unknown as Row | null;
    error = fallback.error;
  }
  if (error) {
    logDiagnostic("customers select failed", error.message);
    throw new Error(error.message);
  }
  if (!record) return null;
  const row = record;
  const billToId = text(row, "bill_to_customer_id");
  let billToName = "";
  if (billToId) {
    const bill = await client.from("customers").select("display_name").eq("id", billToId).is("deleted_at", null).maybeSingle();
    if (!bill.error && bill.data) billToName = text(bill.data as unknown as Row, "display_name");
  }
  const [places, people, links, brands] = await Promise.all([
    client.from("customer_locations").select("id, label, line1, line2, city, state, postal_code, is_primary, is_billing, access_notes").eq("customer_id", id).is("deleted_at", null),
    client.from("customer_contacts").select("id, first_name, last_name, relationship, email, mobile, phone, is_primary").eq("customer_id", id).is("deleted_at", null),
    client.from("customer_brands").select("brand_id, is_home").eq("customer_id", id),
    client.from("brands").select("id, code").is("deleted_at", null),
  ]);
  for (const result of [places, people, links, brands]) {
    if (result.error) logDiagnostic("Customer detail lookup failed", result.error.message);
  }
  const brandCode = new Map(((brands.data ?? []) as unknown as Row[]).map((item) => [text(item, "id"), text(item, "code").toUpperCase()]));
  return {
    id,
    displayName: text(row, "display_name") || "Unnamed",
    companyName: text(row, "company_name"),
    email: text(row, "email"),
    mobile: text(row, "mobile"),
    phone: text(row, "phone"),
    accountType: text(row, "account_type") || "residential",
    accountSubtype: text(row, "account_subtype"),
    status: text(row, "status") || "active",
    needsReview: row.needs_review === true,
    reviewReasons: strings(row.review_reasons),
    notes: text(row, "notes"),
    city: "",
    brands: ((links.data ?? []) as unknown as Row[]).map((item) => brandCode.get(text(item, "brand_id")) || "").filter(Boolean),
    ...extraFields(row),
    preferredContact: text(row, "preferred_contact"),
    tags: strings(row.tags),
    billToId,
    billToName,
    customFields: customMap(row.custom_fields),
    locations: ((places.data ?? []) as unknown as Row[]).map((item) => ({
      id: text(item, "id"),
      label: text(item, "label"),
      line1: text(item, "line1"),
      line2: text(item, "line2"),
      city: text(item, "city"),
      state: text(item, "state"),
      postalCode: text(item, "postal_code"),
      isPrimary: item.is_primary === true,
      isBilling: item.is_billing === true,
      accessNotes: text(item, "access_notes"),
    })),
    contacts: ((people.data ?? []) as unknown as Row[]).map((item) => ({
      id: text(item, "id"),
      name: [text(item, "first_name"), text(item, "last_name")].filter(Boolean).join(" "),
      relationship: text(item, "relationship"),
      email: text(item, "email"),
      mobile: text(item, "mobile"),
      phone: text(item, "phone"),
      isPrimary: item.is_primary === true,
    })),
  };
}

export async function loadDuplicateIndex(client: SupabaseClient): Promise<{ people: { id: string; name: string; phones: string[] }[]; places: { customerId: string; line1: string }[] }> {
  const [people, places] = await Promise.all([
    selectAll(client, "customers", "id, display_name, phone, mobile"),
    selectAll(client, "customer_locations", "customer_id, line1"),
  ]);
  return {
    people: people.map((row) => ({ id: text(row, "id"), name: text(row, "display_name"), phones: [text(row, "phone"), text(row, "mobile")].filter(Boolean) })),
    places: places.map((row) => ({ customerId: text(row, "customer_id"), line1: text(row, "line1") })),
  };
}

export type NewCustomerInput = {
  displayName: string;
  company: string;
  accountType: string;
  status: string;
  brandCodes: string[];
  line1: string;
  city: string;
  state: string;
  postalCode: string;
  contactName: string;
  contactRole: string;
  contactPhone: string;
  contactEmail: string;
  notes: string;
  website: string;
  nextFollowUp: string;
  customFields: Record<string, string>;
};

export async function createCustomer(client: SupabaseClient, input: NewCustomerInput): Promise<{ id: string; notice: string }> {
  const member = await loadMembership(client);
  if (!member) throw new Error("This email is not on the staff list.");
  const id = crypto.randomUUID();
  const custom = { ...input.customFields };
  const row: Row = {
    id,
    tenant_id: member.tenantId,
    display_name: input.displayName.trim(),
    company_name: input.company.trim() || null,
    account_type: input.accountType,
    status: input.status,
    phone: input.contactPhone || null,
    email: input.contactEmail || null,
    notes: input.notes.trim() || null,
    website: input.website.trim() || null,
    next_follow_up_on: input.nextFollowUp || null,
    source: "manual",
    custom_fields: custom,
    tags: [],
    needs_review: false,
    review_reasons: [],
    legacy_stats: {},
  };
  let inserted = await client.from("customers").insert(row).select("id").single();
  let notice = "";
  if (inserted.error && /website|next_follow_up/i.test(inserted.error.message)) {
    logDiagnostic("Apply docs/migrations/v110_customer_fields.sql", inserted.error.message);
    const { website: site, next_follow_up_on: follow, ...rest } = row;
    rest.custom_fields = { ...custom, website: site ?? "", next_follow_up_on: follow ?? "" };
    inserted = await client.from("customers").insert(rest).select("id").single();
    notice = "Saved. Website and follow-up stay in custom fields until docs/migrations/v110_customer_fields.sql is applied.";
  }
  if (inserted.error) throw new Error(inserted.error.message);
  const brands = await client.from("brands").select("id, code").is("deleted_at", null);
  if (brands.error) throw new Error(brands.error.message);
  const wanted = new Set(input.brandCodes.map((code) => code.toLowerCase()));
  const home = input.brandCodes[0]?.toLowerCase();
  for (const brand of brands.data ?? []) {
    const code = String(brand.code).toLowerCase();
    if (!wanted.has(code)) continue;
    const link = await client.from("customer_brands").insert({
      tenant_id: member.tenantId,
      customer_id: id,
      brand_id: brand.id,
      is_home: code === home,
      source: "manual",
    });
    if (link.error) throw new Error(link.error.message);
  }
  if (input.line1.trim()) {
    const place = await client.from("customer_locations").insert({
      id: crypto.randomUUID(),
      tenant_id: member.tenantId,
      customer_id: id,
      label: "Primary",
      line1: input.line1.trim(),
      city: input.city.trim() || null,
      state: input.state.trim() || "NJ",
      postal_code: input.postalCode.trim() || null,
      country: "US",
      is_primary: true,
      is_billing: true,
      source: "manual",
    });
    if (place.error) throw new Error(place.error.message);
  }
  if (input.contactName.trim()) {
    const [first, ...restName] = input.contactName.trim().split(" ");
    const person = await client.from("customer_contacts").insert({
      id: crypto.randomUUID(),
      tenant_id: member.tenantId,
      customer_id: id,
      first_name: first,
      last_name: restName.join(" ") || null,
      relationship: input.contactRole.trim() || null,
      phone: input.contactPhone || null,
      email: input.contactEmail || null,
      is_primary: true,
      source: "manual",
    });
    if (person.error) throw new Error(person.error.message);
  }
  return { id, notice };
}

export async function loadBrandLogos(client: SupabaseClient): Promise<Record<string, string>> {
  const { data, error } = await client.from("brands").select("id, code, logo_path").is("deleted_at", null);
  if (error) {
    logDiagnostic("brands logo lookup failed", error.message);
    if (/logo_path/i.test(error.message)) {
      logDiagnostic("Apply docs/brand-logo.sql", "brands.logo_path is not on the database yet.");
    }
    return {};
  }
  const logos: Record<string, string> = {};
  for (const row of (data ?? []) as unknown as Row[]) {
    const path = text(row, "logo_path");
    const code = text(row, "code").toLowerCase();
    if (!path || !code) continue;
    const signed = await client.storage.from("field-media").createSignedUrl(path, 60 * 60);
    if (signed.error) logDiagnostic("Logo signed URL failed", signed.error.message);
    else if (signed.data?.signedUrl) logos[code] = signed.data.signedUrl;
  }
  return logos;
}

export async function uploadBrandLogo(client: SupabaseClient, membership: Membership, brandId: string, file: File): Promise<string> {
  const ext = file.type.includes("png") ? "png" : file.type.includes("webp") ? "webp" : file.type.includes("svg") ? "svg" : "jpg";
  const path = `${membership.tenantId}/brands/${brandId}/logo.${ext}`;
  const uploaded = await client.storage.from("field-media").upload(path, file, { contentType: file.type || "image/png", upsert: true });
  if (uploaded.error) {
    logDiagnostic("Logo upload failed", uploaded.error.message);
    throw new Error(uploaded.error.message);
  }
  const saved = await client.from("brands").update({ logo_path: path }).eq("id", brandId);
  if (saved.error) {
    logDiagnostic("brands.logo_path update failed", saved.error.message);
    throw new Error(`${saved.error.message} Apply docs/brand-logo.sql, then upload again.`);
  }
  const signed = await client.storage.from("field-media").createSignedUrl(path, 60 * 60);
  if (signed.error || !signed.data?.signedUrl) throw new Error(signed.error?.message || "Could not show the logo");
  return signed.data.signedUrl;
}

export async function loadLiveBrands(client: SupabaseClient): Promise<{ id: string; code: string; name: string; logoPath: string }[]> {
  const { data, error } = await client.from("brands").select("id, code, display_name, logo_path").is("deleted_at", null);
  if (error) {
    const fallback = await client.from("brands").select("id, code, display_name").is("deleted_at", null);
    if (fallback.error) {
      logDiagnostic("brands select failed", fallback.error.message);
      throw new Error(fallback.error.message);
    }
    logDiagnostic("Apply docs/brand-logo.sql", error.message);
    return ((fallback.data ?? []) as unknown as Row[]).map((row) => ({
      id: text(row, "id"),
      code: text(row, "code").toLowerCase(),
      name: text(row, "display_name"),
      logoPath: "",
    }));
  }
  return ((data ?? []) as unknown as Row[]).map((row) => ({
    id: text(row, "id"),
    code: text(row, "code").toLowerCase(),
    name: text(row, "display_name"),
    logoPath: text(row, "logo_path"),
  }));
}
