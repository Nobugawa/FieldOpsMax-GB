export const TERM_KEYS = [
  "job",
  "money",
  "invoice",
  "estimate",
  "customer",
  "technician",
  "priceBook",
  "checklist",
  "property",
] as const;

export type TermKey = (typeof TERM_KEYS)[number];
export type TermForm = "singular" | "plural";
export type TermCap = "keep" | "lower" | "sentence";

export type TermPair = { singular: string; plural: string };
export type Prefixes = { job: string; estimate: string; invoice: string };

export type Terminology = {
  terms: Record<TermKey, TermPair>;
  prefixes: Prefixes;
};

export const TERM_LABEL: Record<TermKey, string> = {
  job: "Job",
  money: "Money section",
  invoice: "Invoice",
  estimate: "Estimate",
  customer: "Customer",
  technician: "Technician",
  priceBook: "Price book",
  checklist: "Checklist",
  property: "Property",
};

export const DEFAULT_TERMINOLOGY: Terminology = {
  terms: {
    job: { singular: "Job", plural: "Jobs" },
    money: { singular: "Money", plural: "Money" },
    invoice: { singular: "Invoice", plural: "Invoices" },
    estimate: { singular: "Estimate", plural: "Estimates" },
    customer: { singular: "Customer", plural: "Customers" },
    technician: { singular: "Technician", plural: "Technicians" },
    priceBook: { singular: "Price book", plural: "Price books" },
    checklist: { singular: "Checklist", plural: "Checklists" },
    property: { singular: "Property", plural: "Properties" },
  },
  prefixes: { job: "JOB-", estimate: "EST-", invoice: "INV-" },
};

export const ALTERNATIVES: Record<TermKey, TermPair[]> = {
  job: [
    DEFAULT_TERMINOLOGY.terms.job,
    { singular: "Work Order", plural: "Work Orders" },
    { singular: "Ticket", plural: "Tickets" },
    { singular: "Service Call", plural: "Service Calls" },
    { singular: "Project", plural: "Projects" },
  ],
  money: [
    DEFAULT_TERMINOLOGY.terms.money,
    { singular: "Invoices", plural: "Invoices" },
    { singular: "Billing", plural: "Billing" },
    { singular: "Payments", plural: "Payments" },
    { singular: "Accounting", plural: "Accounting" },
  ],
  invoice: [
    DEFAULT_TERMINOLOGY.terms.invoice,
    { singular: "Bill", plural: "Bills" },
  ],
  estimate: [
    DEFAULT_TERMINOLOGY.terms.estimate,
    { singular: "Quote", plural: "Quotes" },
    { singular: "Proposal", plural: "Proposals" },
    { singular: "Bid", plural: "Bids" },
  ],
  customer: [
    DEFAULT_TERMINOLOGY.terms.customer,
    { singular: "Client", plural: "Clients" },
    { singular: "Account", plural: "Accounts" },
    { singular: "Owner", plural: "Owners" },
    { singular: "Resident", plural: "Residents" },
  ],
  technician: [
    DEFAULT_TERMINOLOGY.terms.technician,
    { singular: "Tech", plural: "Techs" },
    { singular: "Field Worker", plural: "Field Workers" },
    { singular: "Crew Member", plural: "Crew Members" },
    { singular: "Pro", plural: "Pros" },
  ],
  priceBook: [
    DEFAULT_TERMINOLOGY.terms.priceBook,
    { singular: "Price list", plural: "Price lists" },
    { singular: "Services", plural: "Services" },
    { singular: "Catalog", plural: "Catalogs" },
    { singular: "Items", plural: "Items" },
  ],
  checklist: [
    DEFAULT_TERMINOLOGY.terms.checklist,
    { singular: "Task list", plural: "Task lists" },
    { singular: "Punch list", plural: "Punch lists" },
  ],
  property: [
    DEFAULT_TERMINOLOGY.terms.property,
    { singular: "Site", plural: "Sites" },
    { singular: "Unit", plural: "Units" },
    { singular: "Location", plural: "Locations" },
  ],
};

export const PRESETS: { id: string; label: string; terminology: Terminology }[] = [
  {
    id: "residential",
    label: "Residential handyman",
    terminology: structuredClone(DEFAULT_TERMINOLOGY),
  },
  {
    id: "facilities",
    label: "Facilities / property mgmt",
    terminology: {
      terms: {
        ...DEFAULT_TERMINOLOGY.terms,
        job: { singular: "Work Order", plural: "Work Orders" },
        money: { singular: "Invoices", plural: "Invoices" },
        customer: { singular: "Client", plural: "Clients" },
        property: { singular: "Site", plural: "Sites" },
        technician: { singular: "Tech", plural: "Techs" },
        checklist: { singular: "Punch list", plural: "Punch lists" },
        priceBook: { singular: "Price list", plural: "Price lists" },
      },
      prefixes: { job: "WO-", estimate: "EST-", invoice: "INV-" },
    },
  },
];

export const TERMINOLOGY_STORAGE_KEY = "fom.terminology";

export function termText(
  terminology: Terminology,
  key: TermKey,
  form: TermForm = "singular",
  cap: TermCap = "keep",
): string {
  const raw = terminology.terms[key][form].trim() || DEFAULT_TERMINOLOGY.terms[key][form];
  if (cap === "lower") return raw.toLowerCase();
  if (cap === "sentence") return raw.charAt(0).toUpperCase() + raw.slice(1);
  return raw;
}

export function formatDocNumber(stored: string, brandCode: string, prefix: string): string {
  const digits = stored.match(/(\d+)$/)?.[1] ?? "0000";
  const normalized = prefix.endsWith("-") || prefix.length === 0 ? prefix : `${prefix}-`;
  const mark = brandCode === "gpfm" ? "GPFM-" : "";
  return `${mark}${normalized}${digits}`;
}

export function jobDisplayNumber(jobId: string, brandCode: string, prefix: string): string {
  let hash = 0;
  for (const char of jobId) hash = (hash * 33 + char.charCodeAt(0)) % 10000;
  return formatDocNumber(String(hash).padStart(4, "0"), brandCode, prefix);
}

export function mergeTerminology(value: unknown): Terminology {
  const fallback = structuredClone(DEFAULT_TERMINOLOGY);
  if (!value || typeof value !== "object") return fallback;
  const record = value as Partial<Terminology>;
  for (const key of TERM_KEYS) {
    const pair = record.terms?.[key];
    if (pair && typeof pair.singular === "string" && pair.singular.trim()) fallback.terms[key].singular = pair.singular.trim();
    if (pair && typeof pair.plural === "string" && pair.plural.trim()) fallback.terms[key].plural = pair.plural.trim();
  }
  for (const key of ["job", "estimate", "invoice"] as const) {
    const prefix = record.prefixes?.[key];
    if (typeof prefix === "string") fallback.prefixes[key] = prefix.trim();
  }
  return fallback;
}
