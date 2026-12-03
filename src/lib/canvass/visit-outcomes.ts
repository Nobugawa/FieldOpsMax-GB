export const OUTCOME_PRECEDENCE = [
  "do_not_contact",
  "interested",
  "callback_requested",
  "not_interested",
  "already_has_vendor",
  "spoke_decision_maker",
  "spoke_gatekeeper",
  "left_materials",
  "intel_only",
  "no_one_available",
  "closed",
  "skipped",
] as const;

const INTEREST = new Set(["interested", "not_interested", "do_not_contact", "already_has_vendor"]);
const CLOSED = new Set(["closed", "no_one_available"]);
const SPOKE = new Set(["spoke_gatekeeper", "spoke_decision_maker"]);

/** Toggle a chip. Conflicting chips in the same exclusive group are cleared. */
export function toggleOutcome(current: string[], pick: string): string[] {
  if (pick === "skipped") {
    return current.length === 1 && current[0] === "skipped" ? [] : ["skipped"];
  }
  let next = current.filter((item) => item !== "skipped" && item !== pick);
  const adding = !current.includes(pick);
  if (!adding) return next;
  if (INTEREST.has(pick)) next = next.filter((item) => !INTEREST.has(item));
  if (CLOSED.has(pick)) next = next.filter((item) => !CLOSED.has(item) && !SPOKE.has(item));
  if (SPOKE.has(pick)) next = next.filter((item) => !SPOKE.has(item) && !CLOSED.has(item));
  return [...next, pick];
}

export function primaryOutcome(picked: string[]): string {
  for (const outcome of OUTCOME_PRECEDENCE) {
    if (picked.includes(outcome)) return outcome;
  }
  return picked[0] || "left_materials";
}

/** Turn a workbook path into a label. Never returns a filesystem path. */
export function friendlyLeaveBehind(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "Leave-behind";
  const base = trimmed.split(/[/\\]/).pop() || trimmed;
  let name = base.replace(/\.[a-z0-9]{2,5}$/i, "");
  name = name.replace(/[_-]*\d{4}[-_]\d{2}[-_]\d{2}(?:[_-]?\d{3,6})?/g, " ");
  name = name.replace(/([a-z])([A-Z])/g, "$1 $2");
  name = name.replace(/_+/g, " ").replace(/\s+/g, " ").trim();
  name = name.replace(/\bhalf page\b/i, "flyer (half page)");
  name = name.replace(/\bfull page\b/i, "flyer (full page)");
  name = name.replace(/\bbusiness card\b/i, "business card");
  if (/\bcard\b/i.test(name) && !/business card/i.test(name)) name = name.replace(/\bcard\b/i, "business card");
  if (/[/\\]/.test(name) || name.startsWith(".")) return "Leave-behind";
  return name || "Leave-behind";
}
