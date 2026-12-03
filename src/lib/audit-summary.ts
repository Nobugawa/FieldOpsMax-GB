export type AuditRow = {
  at: string;
  action: string;
  table: string;
  entityId?: string;
  oldValues?: Record<string, unknown>;
  newValues?: Record<string, unknown>;
};

const SKIP = new Set(["updated_at", "updated_by", "created_at", "created_by", "search_text", "stage_changed_at", "stage_visit_id", "stage_source"]);

const LABELS: Record<string, string> = {
  phone: "Phone",
  mobile: "Mobile",
  email: "Email",
  notes: "Notes",
  outcome: "Outcome",
  outcomes: "Outcomes",
  spoke_with: "Spoke with",
  spoke_with_role: "Role",
  follow_up_date: "Follow-up",
  visited_at: "Visit time",
  stage: "Stage",
  display_name: "Name",
  company_name: "Company",
  status: "Status",
  status_reason: "Status reason",
  account_type: "Account type",
  platform: "Platform",
  line1: "Street",
  city: "City",
  first_name: "First name",
  last_name: "Last name",
};

const OUTCOME_LABELS: Record<string, string> = {
  closed: "Closed",
  no_one_available: "No one available",
  left_materials: "Left materials",
  spoke_gatekeeper: "Spoke to gatekeeper",
  spoke_decision_maker: "Spoke to decision maker",
  intel_only: "Intel only",
  interested: "Interested",
  callback_requested: "Callback requested",
  not_interested: "Not interested",
  already_has_vendor: "Already has a vendor",
  do_not_contact: "Do not contact",
  skipped: "Skipped",
};

function label(key: string): string {
  return LABELS[key] ?? key.replaceAll("_", " ");
}

function show(value: unknown): string {
  if (value == null || value === "") return "blank";
  const text = String(value);
  return OUTCOME_LABELS[text] ?? text.replaceAll("_", " ");
}

function meaningful(values: Record<string, unknown> | undefined): [string, unknown][] {
  return Object.entries(values ?? {}).filter(([key]) => !SKIP.has(key));
}

function sentence(row: AuditRow): string | null {
  const next = meaningful(row.newValues);
  const prev = meaningful(row.oldValues);
  if (row.action === "insert" && row.table === "canvass_visits") {
    const outcome = show(row.newValues?.outcome);
    return `Visit logged, ${outcome}`;
  }
  if (row.action === "insert") return `${label(row.table)} added`;
  if (!next.length) return null;
  if (row.table === "canvass_visits") {
    const outcome = next.find(([key]) => key === "outcome");
    if (outcome) return `Visit edited, ${show(outcome[1])}`;
    return `Visit edited, ${next.map(([key]) => label(key)).join(", ")}`;
  }
  return next.map(([key, value]) => {
    const before = prev.find(([oldKey]) => oldKey === key)?.[1];
    if (before !== undefined) return `${label(key)} changed from ${show(before)} to ${show(value)}`;
    return `${label(key)} set to ${show(value)}`;
  }).join(". ");
}

function second(at: string): number {
  const time = new Date(at).getTime();
  return Number.isNaN(time) ? 0 : Math.floor(time / 1000);
}

export function summarizeAudit(rows: AuditRow[]): { at: string; text: string }[] {
  const sorted = [...rows].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  const used = new Set<number>();
  const lines: { at: string; text: string }[] = [];
  sorted.forEach((row, index) => {
    if (used.has(index)) return;
    const text = sentence(row);
    if (!text) {
      used.add(index);
      return;
    }
    if (row.action === "insert" && row.table === "canvass_visits") {
      const partner = sorted.findIndex((other, otherIndex) => (
        otherIndex !== index
        && !used.has(otherIndex)
        && other.table === "canvass_sites"
        && Math.abs(second(other.at) - second(row.at)) <= 2
      ));
      if (partner >= 0) used.add(partner);
    }
    used.add(index);
    lines.push({ at: row.at, text });
  });
  return lines.reverse();
}
