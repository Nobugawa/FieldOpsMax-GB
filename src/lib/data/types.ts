/**
 * Field Ops Max phase-1 domain types.
 *
 * Names map 1:1 onto docs/schema/phase1.sql. The UI talks to FieldOpsRepository,
 * never to these tables directly, so a Supabase implementation can replace the
 * in-memory one without rewriting screens.
 *
 * Money is integer cents. Tax rates are decimal fractions (0.06625 = 6.625%).
 * Dates the office schedules against are YYYY-MM-DD in America/New_York.
 * Clock times are minutes from local midnight.
 */

export const JOB_STATUSES = [
  "lead",
  "estimate",
  "approved",
  "scheduled",
  "en_route",
  "arrived",
  "in_progress",
  "complete",
  "cancelled",
] as const;

export type JobStatus = (typeof JOB_STATUSES)[number];

export const JOB_STATUS_LABEL: Record<JobStatus, string> = {
  lead: "Lead",
  estimate: "Estimate",
  approved: "Approved",
  scheduled: "Scheduled",
  en_route: "En route",
  arrived: "Arrived",
  in_progress: "In progress",
  complete: "Complete",
  cancelled: "Cancelled",
};

export type VisitStatus =
  | "scheduled"
  | "en_route"
  | "arrived"
  | "in_progress"
  | "complete"
  | "cancelled";

export type EstimateStatus = "draft" | "sent" | "approved" | "declined" | "expired";

export type InvoiceStatus = "draft" | "open" | "partial" | "paid" | "void";

export type LineKind = "labor" | "part" | "material";

export type OptionTier = "standard" | "good" | "better" | "best";

export type PropertyKind = "residence" | "complex" | "building" | "unit";

export type StaffRole = "owner" | "dispatcher" | "technician";

export type PaymentMethod = "card" | "cash" | "check" | "ach";

export type PaymentStatus = "succeeded" | "failed";

export type ReminderChannel = "sms" | "email";

export type Organization = {
  id: string;
  name: string;
  slug: string;
};

export type Brand = {
  id: string;
  organizationId: string;
  code: "gpps" | "gpfm";
  legalName: string;
  shortName: string;
  trade: string;
  phone: string;
  email: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  shopCity: string;
  estimatePrefix: string;
  invoicePrefix: string;
  numberWidth: number;
  nextEstimateNumber: number;
  nextInvoiceNumber: number;
  taxRate: number;
  taxLabel: string;
  accentNote: string;
};

export type Staff = {
  id: string;
  organizationId: string;
  brandId: string;
  role: StaffRole;
  name: string;
  phone: string;
  email: string;
  color: string;
  active: boolean;
};

/** A customer is valid with a phone number alone. Email is optional. */
export type Customer = {
  id: string;
  organizationId: string;
  brandId: string;
  displayName: string;
  phone: string;
  email: string | null;
  notes: string;
  createdOn: string;
};

export type Property = {
  id: string;
  organizationId: string;
  brandId: string;
  customerId: string;
  parentId: string | null;
  kind: PropertyKind;
  label: string;
  street: string;
  city: string;
  state: string;
  postalCode: string;
  gateCode: string | null;
  accessNotes: string;
};

export type Job = {
  id: string;
  organizationId: string;
  brandId: string;
  customerId: string;
  propertyId: string;
  title: string;
  summary: string;
  internalNotes: string;
  status: JobStatus;
  source: "phone" | "referral" | "repeat" | "canvass" | "manager";
  primaryStaffId: string | null;
  createdOn: string;
  /** Set when the job is in the trash. */
  deletedAt?: string | null;
};

export type JobEventKind =
  | "lead"
  | "note"
  | "estimate"
  | "visit"
  | "photo"
  | "invoice"
  | "payment"
  | "status"
  | "message";

export type JobEvent = {
  id: string;
  jobId: string;
  at: string;
  kind: JobEventKind;
  title: string;
  body: string;
  refType?: "estimate" | "invoice" | "visit" | "photo";
  refId?: string;
  actorId?: string;
};

export type PriceBookItem = {
  id: string;
  brandId: string;
  sku: string;
  name: string;
  kind: LineKind;
  category: string;
  unit: string;
  unitCostCents: number;
  unitPriceCents: number;
  taxable: boolean;
  active: boolean;
};

export type AssemblyItem = {
  priceBookItemId: string;
  qty: number;
};

export type Assembly = {
  id: string;
  brandId: string;
  name: string;
  description: string;
  items: AssemblyItem[];
};

export type Estimate = {
  id: string;
  jobId: string;
  brandId: string;
  number: string;
  status: EstimateStatus;
  taxRate: number;
  shareToken: string;
  customerNote: string;
  internalNote: string;
  validUntil: string;
  selectedOptionId: string | null;
  createdOn: string;
};

export type EstimateOption = {
  id: string;
  estimateId: string;
  tier: OptionTier;
  title: string;
  summary: string;
  recommended: boolean;
  sort: number;
};

export type EstimateLine = {
  id: string;
  optionId: string;
  priceBookItemId: string | null;
  assemblyId: string | null;
  kind: LineKind;
  name: string;
  description: string;
  qty: number;
  unit: string;
  /** Internal. Never rendered on a customer document. */
  unitCostCents: number;
  unitPriceCents: number;
  taxable: boolean;
};

export type AiProposal = {
  id: string;
  estimateId: string;
  title: string;
  rationale: string;
  accepted: boolean;
  lines: Array<{
    kind: LineKind;
    name: string;
    description: string;
    qty: number;
    unit: string;
    unitCostCents: number;
    unitPriceCents: number;
    taxable: boolean;
  }>;
};

export type Visit = {
  id: string;
  jobId: string;
  technicianId: string;
  serviceDate: string;
  startMinute: number;
  endMinute: number;
  status: VisitStatus;
  arrivalWindowNote: string;
};

export type ChecklistItem = {
  id: string;
  visitId: string;
  label: string;
  done: boolean;
  sort: number;
};

export type OfficeSettings = {
  /** Deletes at or above this sell amount ask the user to type a name or code. */
  largeDeleteThresholdCents: number;
};

export type ChecklistTemplate = {
  id: string;
  brandId: string;
  name: string;
  jobType: string;
  currentVersion: number;
};

export type ChecklistTemplateVersion = {
  id: string;
  templateId: string;
  version: number;
  createdAt: string;
  createdById: string;
  note: string;
};

export type ChecklistTemplateItem = {
  id: string;
  versionId: string;
  label: string;
  required: boolean;
  needsPhoto: boolean;
  sort: number;
};

/** A job's own copy of one template version. Edits here do not change the standard. */
export type JobChecklist = {
  id: string;
  jobId: string;
  templateId: string | null;
  templateVersion: number | null;
  name: string;
};

export type JobChecklistItem = {
  id: string;
  checklistId: string;
  label: string;
  required: boolean;
  needsPhoto: boolean;
  sort: number;
  done: boolean;
};

export type ChecklistLogAction =
  | "checked"
  | "unchecked"
  | "added"
  | "removed"
  | "reworded"
  | "reordered"
  | "copied";

export type ChecklistLog = {
  id: string;
  checklistId: string;
  itemId: string | null;
  at: string;
  actorId: string;
  action: ChecklistLogAction;
  /** Phrase after the person's name, e.g. checked "HVAC filter replaced". */
  detail: string;
};

export type TrashKind = "estimate_line" | "job_checklist_item" | "job";

export type TrashEntry = {
  id: string;
  kind: TrashKind;
  label: string;
  sizeCents: number;
  deletedAt: string;
  deletedById: string;
  snapshot: EstimateLine | JobChecklistItem | { jobId: string };
};

export type Photo = {
  id: string;
  jobId: string;
  visitId: string | null;
  kind: "before" | "after" | "other";
  caption: string;
  /** Placeholder swatch until real blob storage exists. */
  tone: "amber" | "stone" | "teal" | "forest";
  takenAt: string;
};

export type Signature = {
  id: string;
  visitId: string;
  signedName: string;
  signedAt: string;
  dataUrl: string;
};

export type ReminderRule = {
  id: string;
  invoiceId: string;
  label: string;
  /** Days relative to the due date. Negative is before the due date. */
  offsetDays: number;
  channel: ReminderChannel;
  enabled: boolean;
};

export type Invoice = {
  id: string;
  jobId: string;
  brandId: string;
  estimateId: string | null;
  number: string;
  status: InvoiceStatus;
  issuedOn: string;
  dueOn: string;
  taxRate: number;
  shareToken: string;
  payToken: string;
  customerNote: string;
};

export type InvoiceLine = {
  id: string;
  invoiceId: string;
  kind: LineKind;
  name: string;
  description: string;
  qty: number;
  unit: string;
  unitCostCents: number;
  unitPriceCents: number;
  taxable: boolean;
};

export type Payment = {
  id: string;
  invoiceId: string;
  amountCents: number;
  method: PaymentMethod;
  status: PaymentStatus;
  paidOn: string;
  note: string;
  checkNumber?: string;
  /** Set when the row was changed after it was recorded. */
  editedAt?: string | null;
  /** Soft void. The row stays visible and no longer counts toward the balance. */
  voidedAt?: string | null;
  /** Stripe Checkout session id. A value here means the row is view-only. */
  stripeCheckoutSessionId: string | null;
  /** Matching public.payments id when the row was also saved in Supabase. */
  remoteId?: string | null;
};

export type Database = {
  organization: Organization;
  brands: Brand[];
  staff: Staff[];
  customers: Customer[];
  properties: Property[];
  jobs: Job[];
  jobEvents: JobEvent[];
  priceBook: PriceBookItem[];
  assemblies: Assembly[];
  estimates: Estimate[];
  estimateOptions: EstimateOption[];
  estimateLines: EstimateLine[];
  aiProposals: AiProposal[];
  visits: Visit[];
  checklist: ChecklistItem[];
  checklistTemplates: ChecklistTemplate[];
  checklistTemplateVersions: ChecklistTemplateVersion[];
  checklistTemplateItems: ChecklistTemplateItem[];
  jobChecklists: JobChecklist[];
  jobChecklistItems: JobChecklistItem[];
  checklistLogs: ChecklistLog[];
  trash: TrashEntry[];
  settings: OfficeSettings;
  photos: Photo[];
  signatures: Signature[];
  invoices: Invoice[];
  invoiceLines: InvoiceLine[];
  payments: Payment[];
  reminders: ReminderRule[];
};

export type RescheduleInput = {
  visitId: string;
  technicianId: string;
  serviceDate: string;
  startMinute: number;
};

export type NewCustomerInput = {
  brandId: string;
  displayName: string;
  phone: string;
  email: string | null;
  city: string;
};

export type NewLineInput = {
  optionId: string;
  priceBookItemId?: string;
  assemblyId?: string;
  proposalId?: string;
};

export type RecordPaymentInput = {
  invoiceId: string;
  amountCents: number;
  method: PaymentMethod;
  note: string;
  status?: PaymentStatus;
  checkNumber?: string;
  paidOn?: string;
  id?: string;
};

export type UpdatePaymentInput = {
  paymentId: string;
  amountCents: number;
  method: PaymentMethod;
  note: string;
  checkNumber: string;
  paidOn: string;
};
