import * as XLSX from "xlsx";
import type {
  CanvassBid,
  CanvassBusiness,
  CanvassDataset,
  CanvassLoop,
  CanvassPlaza,
  CanvassReferral,
  CanvassStage,
} from "@/lib/canvass/types";

type Row = unknown[];

function text(value: unknown): string {
  if (value == null) return "";
  return String(value).trim();
}

function norm(value: string): string {
  return value.toLowerCase().replace(/\s+/g, " ").trim();
}

function headerIndex(rows: Row[], expectedRow: number, mustInclude: string[]): number {
  const wanted = mustInclude.map(norm);
  const scan = (index: number) => {
    const cells = (rows[index] ?? []).map((cell) => norm(text(cell)));
    return wanted.every((name) => cells.includes(name));
  };
  if (scan(expectedRow)) return expectedRow;
  for (let index = 0; index < Math.min(rows.length, 30); index += 1) {
    if (scan(index)) return index;
  }
  return expectedRow;
}

function objects(rows: Row[], headerAt: number): Record<string, string>[] {
  const headers = (rows[headerAt] ?? []).map((cell) => text(cell));
  const out: Record<string, string>[] = [];
  for (const row of rows.slice(headerAt + 1)) {
    if (row.every((cell) => text(cell) === "")) continue;
    const record: Record<string, string> = {};
    headers.forEach((header, index) => {
      if (!header) return;
      record[header] = text(row[index]);
    });
    if (Object.values(record).some(Boolean)) out.push(record);
  }
  return out;
}

function pick(record: Record<string, string>, names: string[]): string {
  const wanted = names.map(norm);
  for (const [key, value] of Object.entries(record)) {
    if (wanted.includes(norm(key))) return value;
  }
  return "";
}

function custom(record: Record<string, string>, used: string[]): Record<string, string> {
  const known = new Set(used.map(norm));
  const extra: Record<string, string> = {};
  for (const [key, value] of Object.entries(record)) {
    if (!known.has(norm(key)) && value) extra[key] = value;
  }
  return extra;
}

function num(value: string): number | null {
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function stageFrom(record: Record<string, string>): CanvassStage {
  const outcome = pick(record, ["Outcome"]).toLowerCase();
  if (outcome.includes("do not")) return "do_not_contact";
  if (outcome.includes("not interested") || outcome.includes("vendor")) return "lost";
  if (outcome.includes("interested") || outcome.includes("callback")) return "interested";
  if (outcome.includes("decision")) return "contact_made";
  if (outcome) return "visited";
  return "prospect";
}

const BIZ_USED = [
  "Biz ID", "Business name", "Category", "Mall ID", "Mall / location", "Address", "Town", "Phone", "Website",
  "Loop (v1.1)", "Stop # (v1.1)", "Stop # (Nov 27 reseq)", "Priority", "New Fit", "Target type", "Ask for (role)",
  "Leave-behind file", "Pitch angle", "Intel to capture (FM company/platform)", "Lat", "Lng", "Notes", "Follow-up", "Outcome",
];

function businesses(rows: Row[]): CanvassBusiness[] {
  const header = headerIndex(rows, 2, ["Biz ID", "Business name"]);
  return objects(rows, header).map((record, index) => {
    const stop = pick(record, ["Stop # (Nov 27 reseq)", "Stop # (v1.1)"]);
    return {
      id: `imp_b_${index + 1}`,
      bizId: pick(record, ["Biz ID"]) || `B-${index + 1}`,
      name: pick(record, ["Business name"]) || "Unnamed",
      category: pick(record, ["Category"]),
      mallId: pick(record, ["Mall ID"]),
      mallName: pick(record, ["Mall / location"]),
      address: pick(record, ["Address"]),
      town: pick(record, ["Town"]),
      phone: pick(record, ["Phone"]),
      website: pick(record, ["Website"]),
      loop: pick(record, ["Loop (v1.1)"]),
      stopNumber: num(stop),
      priority: pick(record, ["Priority"]),
      newFit: pick(record, ["New Fit", "Fit (Nov 27 retag)", "Fit"]),
      targetType: pick(record, ["Target type"]),
      askFor: pick(record, ["Ask for (role)"]),
      leaveBehind: pick(record, ["Leave-behind file"]),
      pitchAngle: pick(record, ["Pitch angle"]),
      intelToCapture: pick(record, ["Intel to capture (FM company/platform)"]),
      lat: num(pick(record, ["Lat"])),
      lng: num(pick(record, ["Lng"])),
      notes: pick(record, ["Notes"]),
      stage: stageFrom(record),
      followUp: pick(record, ["Follow-up"]),
      customFields: custom(record, BIZ_USED),
      visits: [],
      leadAt: null,
      customerName: null,
    };
  });
}

function plazas(rows: Row[]): CanvassPlaza[] {
  const header = headerIndex(rows, 2, ["Mall ID"]);
  return objects(rows, header).map((record) => ({
    mallId: pick(record, ["Mall ID"]),
    name: pick(record, ["Mall / plaza name"]),
    address: pick(record, ["Address"]),
    town: pick(record, ["Town"]),
    owner: pick(record, ["Owner / landlord"]),
    manager: pick(record, ["Property manager / leasing"]),
    loop: pick(record, ["Loop (v1.1)"]),
    stopNumber: num(pick(record, ["Stop # (Nov 27 reseq)", "Stop # (v1.1)"])),
    newFit: pick(record, ["New Fit"]),
    askFor: pick(record, ["Ask for (role)"]),
    leaveBehind: pick(record, ["Leave-behind file"]),
    intelToCapture: pick(record, ["Intel to capture (FM company/platform)"]),
    lat: num(pick(record, ["Lat"])),
    lng: num(pick(record, ["Lng"])),
    notes: pick(record, ["Notes"]),
    customFields: custom(record, ["Mall ID", "Mall / plaza name", "Address", "Town", "Notes"]),
  }));
}

function loopSheet(name: string, rows: Row[]): CanvassLoop {
  const title = text(rows[0]?.[0]) || name;
  const drive = text(rows[2]?.[0]);
  const legs = rows
    .map((row) => text(row[0]))
    .filter((line) => /google maps directions leg/i.test(line))
    .map((line) => {
      const url = rows.find((row) => text(row[0]) === line)?.slice(1).map(text).find((cell) => cell.startsWith("http")) ?? "";
      const inline = line.match(/https?:\S+/)?.[0] ?? url;
      return { label: line.replace(/https?:\S+/, "").trim(), url: inline };
    });
  return { id: name.replace(/loop\s+/i, "").trim().slice(0, 1).toUpperCase() || name, title, driveSummary: drive, legs };
}

function referrals(rows: Row[]): CanvassReferral[] {
  const header = headerIndex(rows, 3, ["Biz ID", "Name"]);
  return objects(rows, header).map((record, index) => ({
    id: `imp_r_${index + 1}`,
    bizId: pick(record, ["Biz ID"]),
    name: pick(record, ["Name"]),
    type: pick(record, ["Type"]),
    town: pick(record, ["Town"]),
    address: pick(record, ["Address"]),
    loop: pick(record, ["Loop (v1.1)"]),
    stopNumber: pick(record, ["Stop # (v1.1)"]),
    askFor: pick(record, ["Ask for"]),
    leaveBehind: pick(record, ["Leave-behind"]),
    whatToAsk: pick(record, ["What to ask"]),
    customFields: custom(record, ["Biz ID", "Name", "Type", "Town", "Address"]),
  }));
}

function bids(rows: Row[]): CanvassBid[] {
  const header = headerIndex(rows, 3, ["Entity"]);
  return objects(rows, header).map((record, index) => ({
    id: `imp_bid_${index + 1}`,
    entity: pick(record, ["Entity"]),
    type: pick(record, ["Type"]),
    county: pick(record, ["County"]),
    page: pick(record, ["Purchasing / vendor-registration page"]),
    linkCheck: pick(record, ["Link check"]),
    notes: pick(record, ["Notes"]),
    customFields: custom(record, ["Entity", "Type", "County", "Notes"]),
  }));
}

export function parseCanvassWorkbook(data: ArrayBuffer): CanvassDataset {
  const book = XLSX.read(data, { type: "array" });
  const sheet = (name: string) => {
    const found = book.Sheets[name];
    return found ? (XLSX.utils.sheet_to_json(found, { header: 1, raw: false, defval: "" }) as Row[]) : [];
  };
  const loops = book.SheetNames.filter((name) => /^loop\s+[a-f]$/i.test(name.trim())).map((name) => loopSheet(name, sheet(name)));
  return {
    businesses: businesses(sheet("Businesses")),
    plazas: plazas(sheet("Plazas")),
    loops,
    referrals: referrals(sheet("Referral channel")),
    bids: bids(sheet("Bid channel")),
  };
}
