import type { CanvassBusiness, CanvassDataset, CanvassLeg, CanvassVisit, VisitOutcome } from "@/lib/canvass/types";

const OUTCOMES = new Set([
  "closed", "no_one_available", "left_materials", "spoke_gatekeeper", "spoke_decision_maker", "intel_only",
  "interested", "callback_requested", "not_interested", "already_has_vendor", "do_not_contact", "skipped",
]);

export const COLUMN_MAP = {
  site: {
    id: "id",
    bizId: "biz_code",
    name: "name",
    category: "category",
    parentId: "parent_site_id",
    kind: "site_kind",
    address: "address",
    line1: "line1",
    town: "town",
    city: "city",
    phone: "phone",
    website: "website",
    lat: "latitude",
    lng: "longitude",
    fit: "fit",
    priority: "priority",
    targetTypeId: "target_type_id",
    askFor: "ask_for",
    leaveBehind: "leave_behind",
    pitch: "pitch_angle",
    intel: "intel_prompt",
    loop: "loop_code",
    stop: "stop_number",
    stage: "stage",
    leadAt: "lead_at",
    customerName: "customer_name",
    followUp: "follow_up_date",
    notes: "notes",
    custom: "custom_fields",
    legacyId: "legacy_id",
  },
  route: {
    id: "id",
    code: "code",
    name: "name",
    title: "title",
    plannedOn: "planned_on",
    summary: "drive_summary",
    minutes: "drive_minutes",
    miles: "miles",
    legs: "maps_legs",
  },
  stop: {
    id: "id",
    routeId: "route_id",
    siteId: "site_id",
    order: "stop_order",
    kind: "stop_kind",
    name: "stop_name",
    address: "stop_address",
    maps: "google_maps_url",
  },
  visit: {
    id: "id",
    siteId: "site_id",
    at: "visited_at",
    outcome: "outcome",
    spoke: "spoke_with",
    role: "spoke_with_role",
    leave: "leave_behinds",
    fm: "intel_fm_company",
    platform: "intel_platform",
    pm: "intel_management_company",
    notes: "notes",
    followUp: "follow_up_date",
    photos: "photo_attachment_ids",
    ink: "ink_document_id",
  },
} as const;

const KNOWN_SITE_KINDS = new Set(["business", "plaza", "campus", "other"]);
const KNOWN_FITS = new Set(["gpps", "gpfm", "gpfm_intel", "both", "referral", "bid_channel", "skip"]);
const KNOWN_PRIORITIES = new Set(["high", "med", "low"]);
const KNOWN_STAGES = new Set([
  "prospect", "visited", "contact_made", "interested", "lead", "estimate", "quoted", "won", "client", "lost", "not_now", "do_not_contact", "opted_out",
]);
export type Membership = {
  staffId: string;
  tenantId: string;
  displayName: string;
  email: string;
  role: string;
};

export type LiveBundle = {
  sites: Record<string, unknown>[];
  routes: Record<string, unknown>[];
  stops: Record<string, unknown>[];
  links: Record<string, unknown>[];
  visits: Record<string, unknown>[];
  bids: Record<string, unknown>[];
  targets: Record<string, unknown>[];
  attachments: Record<string, unknown>[];
};

type Row = Record<string, unknown>;

export function cell(row: Row, column: string): string {
  if (!(column in row)) return "";
  const value = row[column];
  if (value == null) return "";
  return String(value);
}

function noteMissing(rows: Row[], table: string, columns: string[], notes: string[]) {
  const sample = rows[0];
  if (!sample) return;
  for (const column of columns) {
    if (!(column in sample)) notes.push(`${table}.${column} is missing. Update COLUMN_MAP in src/lib/canvass-repo.ts.`);
  }
}

function fitLabel(value: string, notes: string[]): string {
  const key = value.toLowerCase();
  if (!key) return "";
  if (!KNOWN_FITS.has(key)) notes.push(`Unknown fit "${value}". Shown as typed.`);
  if (key === "gpps") return "GPPS";
  if (key === "gpfm") return "GPFM";
  if (key === "gpfm_intel") return "GPFM-intel";
  if (key === "both") return "Both";
  if (key === "bid_channel") return "bid";
  return key || value;
}

function priorityLabel(value: string, notes: string[]): string {
  const key = value.toLowerCase();
  if (!key) return "";
  if (!KNOWN_PRIORITIES.has(key)) notes.push(`Unknown priority "${value}". Shown as typed.`);
  if (key === "high") return "High";
  if (key === "med") return "Med";
  if (key === "low") return "Low";
  return value;
}

function classify(kind: string, notes: string[]): "plaza" | "business" {
  const key = kind.toLowerCase();
  if (!key || KNOWN_SITE_KINDS.has(key)) {
    return key === "plaza" || key === "campus" ? "plaza" : "business";
  }
  if (key === "referral" || key === "bid" || key === "bid_channel") return "business";
  notes.push(`Unknown site_kind "${kind}". Shown as a business.`);
  return "business";
}

function asLegs(value: unknown, stops: Row[]): CanvassLeg[] {
  if (Array.isArray(value)) {
    const legs = value.flatMap((item, index) => {
      if (typeof item === "string" && item.startsWith("http")) {
        return [{ label: `Google Maps directions leg ${index + 1}`, url: item }];
      }
      if (item && typeof item === "object") {
        const record = item as Row;
        const url = String(record.url ?? record.href ?? record.link ?? "");
        if (!url) return [];
        return [{ label: String(record.label ?? record.title ?? `Google Maps directions leg ${index + 1}`), url }];
      }
      return [];
    });
    if (legs.length) return legs;
  }
  return stops.flatMap((stop, index) => {
    const url = cell(stop, "google_maps_url");
    return url ? [{ label: `Google Maps directions leg ${index + 1}`, url }] : [];
  });
}

export function mapLiveCanvass(bundle: LiveBundle): { data: CanvassDataset; notes: string[] } {
  const notes: string[] = [];
  const sites = bundle.sites;
  noteMissing(sites, "canvass_sites", Object.values(COLUMN_MAP.site), notes);
  noteMissing(bundle.routes, "canvass_routes", Object.values(COLUMN_MAP.route), notes);
  noteMissing(bundle.stops, "canvass_stops", Object.values(COLUMN_MAP.stop), notes);
  noteMissing(bundle.visits, "canvass_visits", Object.values(COLUMN_MAP.visit), notes);

  const targetName = new Map(bundle.targets.map((row) => [cell(row, "id"), cell(row, "name")]));
  const siteById = new Map(sites.map((row) => [cell(row, "id"), row]));
  const visitsBySite = new Map<string, CanvassVisit[]>();
  for (const row of bundle.visits) {
    const outcome = cell(row, "outcome");
    if (outcome && !OUTCOMES.has(outcome)) notes.push(`Unknown visit outcome "${outcome}". Shown as typed.`);
    const outcomes = Array.isArray(row.outcomes) ? row.outcomes.map(String).filter((item) => OUTCOMES.has(item)) : [];
    const visit: CanvassVisit = {
      id: cell(row, "id"),
      at: cell(row, "visited_at"),
      outcome: (outcome || outcomes[0] || "left_materials") as VisitOutcome,
      outcomes: outcomes as VisitOutcome[],
      spokeWith: cell(row, "spoke_with"),
      role: cell(row, "spoke_with_role"),
      leaveBehinds: Array.isArray(row.leave_behinds) ? row.leave_behinds.map(String) : [],
      fmCompany: cell(row, "intel_fm_company"),
      platform: cell(row, "intel_platform"),
      pmCompany: cell(row, "intel_management_company"),
      notes: cell(row, "notes"),
      followUp: cell(row, "follow_up_date"),
      photoDataUrl: "",
      handwritingNote: "",
    };
    const siteId = cell(row, "site_id");
    const list = visitsBySite.get(siteId) ?? [];
    list.push(visit);
    visitsBySite.set(siteId, list);
  }

  const routeKey = routeKeys(bundle.routes);
  const stopsByRoute = new Map<string, Row[]>();
  for (const stop of bundle.stops) {
    const key = routeKey.get(cell(stop, "route_id")) ?? cell(stop, "route_id");
    const list = stopsByRoute.get(key) ?? [];
    list.push(stop);
    stopsByRoute.set(key, list);
  }
  const linksByStop = new Map<string, string[]>();
  for (const link of bundle.links) {
    const stopId = cell(link, "stop_id");
    const list = linksByStop.get(stopId) ?? [];
    list.push(cell(link, "site_id"));
    linksByStop.set(stopId, list);
  }

  const stopForSite = new Map<string, { stopId: string; loop: string; order: number }>();
  const plazas: CanvassDataset["plazas"] = [];
  for (const [loop, stops] of stopsByRoute) {
    const ordered = [...stops].sort((a, b) => Number(a.stop_order ?? 99) - Number(b.stop_order ?? 99));
    for (const stop of ordered) {
      const stopId = cell(stop, "id");
      const kind = cell(stop, "stop_kind");
      if (kind && !["site", "home_start", "home_end"].includes(kind)) notes.push(`Unknown stop_kind "${kind}".`);
      if (kind === "home_start" || kind === "home_end") continue;
      const linked = linksByStop.get(stopId) ?? [];
      const primaryId = cell(stop, "site_id");
      const primary = siteById.get(primaryId);
      const plazaSite = primary && classify(cell(primary, "site_kind"), notes) === "plaza" ? primary : sites.find((site) => linked.includes(cell(site, "id")) && classify(cell(site, "site_kind"), notes) === "plaza");
      plazas.push({
        mallId: stopId,
        name: (plazaSite && cell(plazaSite, "name")) || cell(stop, "stop_name") || "Stop",
        address: (plazaSite && (cell(plazaSite, "address") || cell(plazaSite, "line1"))) || cell(stop, "stop_address"),
        town: (plazaSite && (cell(plazaSite, "town") || cell(plazaSite, "city"))) || "",
        owner: plazaSite ? cell(plazaSite, "owner_name") : "",
        manager: plazaSite ? cell(plazaSite, "manager_name") : "",
        loop,
        stopNumber: Number(stop.stop_order ?? 0) || null,
        newFit: plazaSite ? fitLabel(cell(plazaSite, "fit"), notes) : "",
        askFor: plazaSite ? cell(plazaSite, "ask_for") : "",
        leaveBehind: plazaSite ? cell(plazaSite, "leave_behind") : "",
        intelToCapture: plazaSite ? cell(plazaSite, "intel_prompt") : "",
        lat: plazaSite && cell(plazaSite, "latitude") ? Number(cell(plazaSite, "latitude")) : null,
        lng: plazaSite && cell(plazaSite, "longitude") ? Number(cell(plazaSite, "longitude")) : null,
        notes: "",
        customFields: {},
      });
      const members = new Set(linked);
      if (primaryId) members.add(primaryId);
      for (const siteId of members) {
        if (!stopForSite.has(siteId)) stopForSite.set(siteId, { stopId, loop, order: Number(stop.stop_order ?? 0) });
      }
    }
  }

  const businesses: CanvassBusiness[] = [];
  const referrals: CanvassDataset["referrals"] = [];
  for (const site of sites) {
    const id = cell(site, "id");
    const kind = cell(site, "site_kind");
    const group = classify(kind, notes);
    const fit = cell(site, "fit");
    const stage = cell(site, "stage") || "prospect";
    if (stage && !KNOWN_STAGES.has(stage)) notes.push(`Unknown stage "${stage}" on ${cell(site, "name")}. Shown as typed.`);
    if (group === "plaza") continue;
    const placed = stopForSite.get(id);
    const parent = cell(site, "parent_site_id");
    const parentRow = siteById.get(parent);
    const business = toBusiness(site, notes, targetName, visitsBySite.get(id) ?? [], placed, parentRow);
    businesses.push(business);
    if (fit.toLowerCase() === "referral" || kind.toLowerCase() === "referral") {
      referrals.push({
        id,
        bizId: business.bizId,
        name: business.name,
        type: business.category,
        town: business.town,
        address: business.address,
        loop: business.loop,
        stopNumber: business.stopNumber == null ? "" : String(business.stopNumber),
        askFor: business.askFor,
        leaveBehind: business.leaveBehind,
        whatToAsk: cell(site, "pitch_angle") || cell(site, "notes"),
        customFields: business.customFields,
      });
    }
  }

  const loops = bundle.routes.map((route) => {
    const id = routeKey.get(cell(route, "id")) ?? cell(route, "id");
    const code = cell(route, "code");
    const stops = (stopsByRoute.get(id) ?? []).slice().sort((a, b) => Number(a.stop_order ?? 99) - Number(b.stop_order ?? 99));
    const minutes = cell(route, "drive_minutes");
    const miles = cell(route, "miles");
    const summary = cell(route, "drive_summary") || [minutes && `${minutes} min`, miles && `${miles} mi`].filter(Boolean).join(" · ");
    const status = cell(route, "status");
    if (status && !["draft", "planned", "in_progress", "completed", "postponed"].includes(status)) {
      notes.push(`Unknown route status "${status}".`);
    }
    return {
      id,
      label: code && code.length <= 3 ? `Loop ${code}` : cell(route, "name") || code || "Route",
      title: cell(route, "title") || cell(route, "name") || cell(route, "day_label") || "Route",
      driveSummary: summary,
      legs: asLegs(route.maps_legs, stops.filter((stop) => !["home_start", "home_end"].includes(cell(stop, "stop_kind")))),
      plannedOn: cell(route, "planned_on"),
    };
  });

  const bids = bundle.bids.map((row) => ({
    id: cell(row, "id"),
    entity: cell(row, "name"),
    type: cell(row, "issuer_type"),
    county: cell(row, "county"),
    page: cell(row, "purchasing_url") || cell(row, "portal_url"),
    linkCheck: cell(row, "portal_name"),
    notes: cell(row, "notes"),
    customFields: customObject(row.custom_fields),
  }));

  return { data: { businesses, plazas, loops, referrals, bids }, notes: [...new Set(notes)] };
}

function routeKeys(routes: Row[]): Map<string, string> {
  const codes = routes.map((route) => cell(route, "code")).filter(Boolean);
  const unique = new Set(codes).size === codes.length && codes.length === routes.length;
  return new Map(routes.map((route) => [cell(route, "id"), unique ? cell(route, "code") : cell(route, "id")]));
}

function customObject(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const out: Record<string, string> = {};
  for (const [key, item] of Object.entries(value as Row)) {
    if (item == null || typeof item === "object") continue;
    out[key] = String(item);
  }
  return out;
}

function toBusiness(
  site: Row,
  notes: string[],
  targetName: Map<string, string>,
  visits: CanvassVisit[],
  placed: { stopId: string; loop: string; order: number } | undefined,
  parent: Row | undefined,
): CanvassBusiness {
  const lat = cell(site, "latitude");
  const lng = cell(site, "longitude");
  return {
    id: cell(site, "id"),
    bizId: cell(site, "biz_code") || cell(site, "legacy_id") || cell(site, "id").slice(0, 8),
    name: cell(site, "name") || "Unnamed",
    category: cell(site, "category"),
    mallId: placed?.stopId || cell(site, "parent_site_id"),
    mallName: parent ? cell(parent, "name") : "",
    address: cell(site, "address") || cell(site, "line1"),
    town: cell(site, "town") || cell(site, "city"),
    phone: cell(site, "phone"),
    website: cell(site, "website"),
    loop: placed?.loop || cell(site, "loop_code"),
    stopNumber: placed ? placed.order : cell(site, "stop_number") ? Number(cell(site, "stop_number")) : null,
    priority: priorityLabel(cell(site, "priority"), notes),
    newFit: fitLabel(cell(site, "fit"), notes),
    targetType: targetName.get(cell(site, "target_type_id")) || "",
    askFor: cell(site, "ask_for"),
    leaveBehind: cell(site, "leave_behind"),
    pitchAngle: cell(site, "pitch_angle"),
    intelToCapture: cell(site, "intel_prompt"),
    lat: lat ? Number(lat) : null,
    lng: lng ? Number(lng) : null,
    notes: cell(site, "notes"),
    stage: cell(site, "stage") || "prospect",
    followUp: cell(site, "follow_up_date"),
    customFields: customObject(site.custom_fields),
    visits: visits.sort((a, b) => b.at.localeCompare(a.at)),
    leadAt: cell(site, "lead_at") || null,
    customerName: cell(site, "customer_name") || null,
    customerId: cell(site, "customer_id") || customObject(site.custom_fields).customer_id || null,
  };
}

