import { addDays, DEMO_TODAY, documentNumber, formatMinute, formatPhone } from "@/lib/format";
import { toggleJobChecklistItem, trashEstimateLine } from "@/lib/data/office";
import { priceLines } from "@/lib/money";
import type {
  AiProposal,
  Database,
  EstimateLine,
  InvoiceLine,
  JobStatus,
  NewCustomerInput,
  RecordPaymentInput,
  UpdatePaymentInput,
  ReminderRule,
  RescheduleInput,
  VisitStatus,
} from "@/lib/data/types";

function clone(db: Database): Database {
  return structuredClone(db);
}

function nid(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}`;
}

function stamp(): string {
  return new Date().toISOString();
}

function requireVisit(db: Database, visitId: string) {
  const visit = db.visits.find((item) => item.id === visitId);
  if (!visit) throw new Error("That stop is no longer on the schedule.");
  return visit;
}

function jobStatusForVisit(status: VisitStatus): JobStatus {
  if (status === "en_route") return "en_route";
  if (status === "arrived") return "arrived";
  if (status === "in_progress") return "in_progress";
  if (status === "complete") return "complete";
  if (status === "cancelled") return "cancelled";
  return "scheduled";
}

function pushEvent(
  db: Database,
  jobId: string,
  kind: Database["jobEvents"][number]["kind"],
  title: string,
  body: string,
  ref?: { refType: "estimate" | "invoice" | "visit" | "photo"; refId: string },
) {
  db.jobEvents.push({
    id: nid("evt"),
    jobId,
    at: stamp(),
    kind,
    title,
    body,
    ...ref,
    actorId: "staff_philos",
  });
}

export function rescheduleVisit(db: Database, input: RescheduleInput): Database {
  const next = clone(db);
  const visit = requireVisit(next, input.visitId);
  const duration = Math.max(30, visit.endMinute - visit.startMinute);
  if (input.startMinute < 7 * 60 || input.startMinute + duration > 18 * 60) {
    throw new Error("Stops stay inside the 7:00 AM to 6:00 PM office day.");
  }
  const tech = next.staff.find((person) => person.id === input.technicianId);
  if (!tech || tech.role !== "technician") {
    throw new Error("Choose a technician on this brand.");
  }
  const job = next.jobs.find((item) => item.id === visit.jobId);
  if (job && tech.brandId !== job.brandId) {
    throw new Error("That technician works under the other brand.");
  }
  visit.technicianId = input.technicianId;
  visit.serviceDate = input.serviceDate;
  visit.startMinute = input.startMinute;
  visit.endMinute = input.startMinute + duration;
  if (job && (job.status === "approved" || job.status === "estimate")) {
    job.status = "scheduled";
  }
  pushEvent(
    next,
    visit.jobId,
    "visit",
    "Visit moved",
    `${tech.name} · ${input.serviceDate} · ${formatMinute(visit.startMinute)}–${formatMinute(visit.endMinute)}`,
    { refType: "visit", refId: visit.id },
  );
  return next;
}

export function setVisitStatus(db: Database, visitId: string, status: VisitStatus): Database {
  const next = clone(db);
  const visit = requireVisit(next, visitId);
  if (status === "complete" && !next.signatures.some((item) => item.visitId === visit.id)) {
    throw new Error("Capture a signature before marking this stop complete.");
  }
  visit.status = status;
  const job = next.jobs.find((item) => item.id === visit.jobId);
  if (job && job.status !== "cancelled") {
    if (status === "complete") {
      const open = next.visits.some(
        (item) => item.jobId === job.id && item.status !== "complete" && item.status !== "cancelled",
      );
      job.status = open ? "scheduled" : "complete";
    } else {
      job.status = jobStatusForVisit(status);
    }
  }
  pushEvent(next, visit.jobId, "status", `Stop marked ${status.replaceAll("_", " ")}`, "", {
    refType: "visit",
    refId: visit.id,
  });
  return next;
}

export function sendOnMyWay(db: Database, visitId: string): { db: Database; message: string } {
  const preview = clone(db);
  const visit = requireVisit(preview, visitId);
  const job = preview.jobs.find((item) => item.id === visit.jobId);
  const customer = preview.customers.find((item) => item.id === job?.customerId);
  const tech = preview.staff.find((item) => item.id === visit.technicianId);
  const brand = preview.brands.find((item) => item.id === job?.brandId);
  const first = customer?.displayName.split(" ")[0] ?? "there";
  const techFirst = tech?.name.split(" ")[0] ?? "Your technician";
  const message = `Hi ${first}, ${techFirst} from ${brand?.shortName ?? "Great Precision"} is on the way and should arrive around ${formatMinute(visit.startMinute)}. Reply if access instructions changed.`;
  const next = setVisitStatus(db, visitId, "en_route");
  const jobId = visit.jobId;
  pushEvent(next, jobId, "message", "On-my-way text drafted", message, {
    refType: "visit",
    refId: visitId,
  });
  return { db: next, message };
}

export function toggleChecklist(db: Database, itemId: string, actorId = "staff_philos"): Database {
  return toggleJobChecklistItem(db, itemId, actorId);
}

export function addPhoto(db: Database, visitId: string, kind: "before" | "after" | "other"): Database {
  const next = clone(db);
  const visit = requireVisit(next, visitId);
  const tones = { before: "amber", after: "forest", other: "stone" } as const;
  const photo = {
    id: nid("photo"),
    jobId: visit.jobId,
    visitId: visit.id,
    kind,
    caption: `${kind === "before" ? "Before" : kind === "after" ? "After" : "Site"} photo · placeholder`,
    tone: tones[kind],
    takenAt: stamp(),
  };
  next.photos.push(photo);
  pushEvent(next, visit.jobId, "photo", "Photo added", photo.caption, {
    refType: "photo",
    refId: photo.id,
  });
  return next;
}

export function saveSignature(
  db: Database,
  visitId: string,
  signedName: string,
  dataUrl: string,
): Database {
  const next = clone(db);
  const visit = requireVisit(next, visitId);
  const name = signedName.trim();
  if (!name) throw new Error("Type the name that goes with the signature.");
  if (!dataUrl.startsWith("data:image")) throw new Error("Draw a signature before saving it.");
  next.signatures = next.signatures.filter((item) => item.visitId !== visit.id);
  next.signatures.push({
    id: nid("sig"),
    visitId: visit.id,
    signedName: name,
    signedAt: stamp(),
    dataUrl,
  });
  pushEvent(next, visit.jobId, "note", "Signature captured", name, {
    refType: "visit",
    refId: visit.id,
  });
  return next;
}

export function createCustomer(db: Database, input: NewCustomerInput): Database {
  let phone = input.phone.replace(/\D/g, "");
  if (phone.length === 11 && phone.startsWith("1")) phone = phone.slice(1);
  if (phone.length !== 10) {
    throw new Error("A 10-digit phone number is enough to save a customer.");
  }
  const next = clone(db);
  const name = input.displayName.trim() || formatPhoneLoose(phone);
  const customer = {
    id: nid("cust"),
    organizationId: next.organization.id,
    brandId: input.brandId,
    displayName: name,
    phone,
    email: input.email?.trim() || null,
    notes: "Added in the office. Property details can follow.",
    createdOn: DEMO_TODAY,
  };
  next.customers.unshift(customer);
  if (input.city.trim()) {
    next.properties.push({
      id: nid("prop"),
      organizationId: next.organization.id,
      brandId: input.brandId,
      customerId: customer.id,
      parentId: null,
      kind: "residence",
      label: "Home",
      street: "Street to confirm",
      city: input.city.trim(),
      state: "NJ",
      postalCode: "",
      gateCode: null,
      accessNotes: "",
    });
  }
  return next;
}

function formatPhoneLoose(digits: string): string {
  return formatPhone(digits);
}

function lineFromBook(
  optionId: string,
  item: Database["priceBook"][number],
  qty: number,
  assemblyId: string | null,
): EstimateLine {
  return {
    id: nid("line"),
    optionId,
    priceBookItemId: item.id,
    assemblyId,
    kind: item.kind,
    name: item.name,
    description: item.category,
    qty,
    unit: item.unit,
    unitCostCents: item.unitCostCents,
    unitPriceCents: item.unitPriceCents,
    taxable: item.taxable,
  };
}

export function addPriceBookLine(db: Database, optionId: string, priceBookItemId: string): Database {
  const next = clone(db);
  const option = next.estimateOptions.find((item) => item.id === optionId);
  if (!option) throw new Error("Choose an option before adding a line.");
  const item = next.priceBook.find((row) => row.id === priceBookItemId);
  if (!item) throw new Error("That price book item is not on this brand.");
  next.estimateLines.push(lineFromBook(optionId, item, 1, null));
  return next;
}

export function addAssembly(db: Database, optionId: string, assemblyId: string): Database {
  const next = clone(db);
  const option = next.estimateOptions.find((item) => item.id === optionId);
  const assembly = next.assemblies.find((item) => item.id === assemblyId);
  if (!option || !assembly) throw new Error("That bundle is not available.");
  for (const part of assembly.items) {
    const item = next.priceBook.find((row) => row.id === part.priceBookItemId);
    if (!item) continue;
    next.estimateLines.push(lineFromBook(optionId, item, part.qty, assembly.id));
  }
  const estimate = next.estimates.find((item) => item.id === option.estimateId);
  if (estimate) {
    pushEvent(next, estimate.jobId, "estimate", "Bundle added", assembly.name, {
      refType: "estimate",
      refId: estimate.id,
    });
  }
  return next;
}

export function updateLine(
  db: Database,
  lineId: string,
  patch: { qty?: number; unitPriceCents?: number },
): Database {
  const next = clone(db);
  const line = next.estimateLines.find((item) => item.id === lineId);
  if (!line) throw new Error("Line was not found.");
  if (patch.qty != null) {
    if (patch.qty <= 0) throw new Error("Quantity has to be greater than zero.");
    line.qty = patch.qty;
  }
  if (patch.unitPriceCents != null) {
    if (patch.unitPriceCents < 0) throw new Error("Sell price cannot be negative.");
    line.unitPriceCents = patch.unitPriceCents;
  }
  return next;
}

export function removeLine(db: Database, lineId: string, actorId = "staff_philos"): Database {
  return trashEstimateLine(db, lineId, actorId);
}

export function selectOption(db: Database, estimateId: string, optionId: string): Database {
  const next = clone(db);
  const estimate = next.estimates.find((item) => item.id === estimateId);
  if (!estimate) throw new Error("Estimate was not found.");
  estimate.selectedOptionId = optionId;
  return next;
}

export function sendEstimate(db: Database, estimateId: string): Database {
  const next = clone(db);
  const estimate = next.estimates.find((item) => item.id === estimateId);
  if (!estimate) throw new Error("Estimate was not found.");
  estimate.status = estimate.status === "approved" ? "approved" : "sent";
  const job = next.jobs.find((item) => item.id === estimate.jobId);
  if (job && job.status === "lead") job.status = "estimate";
  pushEvent(next, estimate.jobId, "estimate", "Estimate marked sent", estimate.number, {
    refType: "estimate",
    refId: estimate.id,
  });
  return next;
}

export function approveEstimate(db: Database, estimateId: string): Database {
  const next = clone(db);
  const estimate = next.estimates.find((item) => item.id === estimateId);
  if (!estimate) throw new Error("Estimate was not found.");
  const option =
    next.estimateOptions.find((item) => item.id === estimate.selectedOptionId) ??
    next.estimateOptions.find((item) => item.estimateId === estimate.id && item.recommended) ??
    next.estimateOptions.find((item) => item.estimateId === estimate.id);
  if (!option) throw new Error("Add an option before approving.");
  estimate.selectedOptionId = option.id;
  estimate.status = "approved";
  const job = next.jobs.find((item) => item.id === estimate.jobId);
  if (job && (job.status === "lead" || job.status === "estimate")) {
    job.status = "approved";
  }
  pushEvent(
    next,
    estimate.jobId,
    "estimate",
    "Estimate approved",
    `${estimate.number} · ${option.title}`,
    { refType: "estimate", refId: estimate.id },
  );
  return next;
}

const MOCK_BY_ESTIMATE: Record<string, Omit<AiProposal, "id" | "accepted">[]> = {
  est_marcus: [
    {
      estimateId: "est_marcus",
      title: "Soft bottom rail",
      rationale:
        "Mock read of the deck notes: the bottom rail is soft near the slider. Proposed as labor plus a refinish kit. Accept to drop it on the option you have open.",
      lines: [
        {
          kind: "labor",
          name: "Carpenter",
          description: "Sister and refasten the soft rail",
          qty: 2,
          unit: "hr",
          unitCostCents: 3800,
          unitPriceCents: 9500,
          taxable: true,
        },
        {
          kind: "material",
          name: "Railing refinish kit",
          description: "Cut ends and bottom rail",
          qty: 1,
          unit: "kit",
          unitCostCents: 3100,
          unitPriceCents: 8600,
          taxable: true,
        },
      ],
    },
    {
      estimateId: "est_marcus",
      title: "Seal composite cut ends",
      rationale:
        "Mock read of the before photo: fresh cuts at the house wall. A consumables kit covers end seal so the boards do not swell.",
      lines: [
        {
          kind: "material",
          name: "Consumables",
          description: "End seal and rags",
          qty: 1,
          unit: "kit",
          unitCostCents: 400,
          unitPriceCents: 1200,
          taxable: true,
        },
      ],
    },
  ],
};

export function requestAiSuggestions(db: Database, estimateId: string): Database {
  const next = clone(db);
  const estimate = next.estimates.find((item) => item.id === estimateId);
  if (!estimate) throw new Error("Estimate was not found.");
  if (next.aiProposals.some((item) => item.estimateId === estimateId)) return next;
  const canned = MOCK_BY_ESTIMATE[estimateId];
  const brand = next.brands.find((item) => item.id === estimate.brandId);
  const proposals = canned ?? [
    {
      estimateId,
      title: "Return hour",
      rationale: `Mock suggestion from the job notes. ${brand?.shortName ?? "The office"} still has to accept it before it touches the estimate.`,
      lines: [
        {
          kind: "labor" as const,
          name: brand?.code === "gpfm" ? "Facilities technician" : "Carpenter",
          description: "Return to close the punch list",
          qty: 1,
          unit: "hr",
          unitCostCents: brand?.code === "gpfm" ? 4200 : 3800,
          unitPriceCents: brand?.code === "gpfm" ? 11000 : 9500,
          taxable: true,
        },
      ],
    },
  ];
  for (const proposal of proposals) {
    next.aiProposals.push({ ...proposal, id: nid("ai"), accepted: false });
  }
  return next;
}

export function acceptAiProposal(db: Database, proposalId: string, optionId: string): Database {
  const next = clone(db);
  const proposal = next.aiProposals.find((item) => item.id === proposalId);
  if (!proposal || proposal.accepted) return next;
  const option = next.estimateOptions.find((item) => item.id === optionId);
  if (!option || option.estimateId !== proposal.estimateId) {
    throw new Error("Open the option you want the suggestion added to.");
  }
  for (const line of proposal.lines) {
    next.estimateLines.push({
      id: nid("line"),
      optionId,
      priceBookItemId: null,
      assemblyId: null,
      kind: line.kind,
      name: line.name,
      description: line.description,
      qty: line.qty,
      unit: line.unit,
      unitCostCents: line.unitCostCents,
      unitPriceCents: line.unitPriceCents,
      taxable: line.taxable,
    });
  }
  proposal.accepted = true;
  const estimate = next.estimates.find((item) => item.id === proposal.estimateId);
  if (estimate) {
    pushEvent(next, estimate.jobId, "estimate", "Suggestion accepted", proposal.title, {
      refType: "estimate",
      refId: estimate.id,
    });
  }
  return next;
}

export function dismissAiProposal(db: Database, proposalId: string): Database {
  const next = clone(db);
  next.aiProposals = next.aiProposals.filter((item) => item.id !== proposalId);
  return next;
}

function defaultReminders(invoiceId: string): ReminderRule[] {
  return [
    {
      id: nid("rem"),
      invoiceId,
      label: "3 days before the due date",
      offsetDays: -3,
      channel: "email",
      enabled: true,
    },
    {
      id: nid("rem"),
      invoiceId,
      label: "On the due date",
      offsetDays: 0,
      channel: "sms",
      enabled: true,
    },
    {
      id: nid("rem"),
      invoiceId,
      label: "7 days after the due date",
      offsetDays: 7,
      channel: "sms",
      enabled: true,
    },
  ];
}

export function convertEstimateToInvoice(
  db: Database,
  estimateId: string,
): { db: Database; invoiceId: string } {
  const next = clone(db);
  const estimate = next.estimates.find((item) => item.id === estimateId);
  if (!estimate) throw new Error("Estimate was not found.");
  if (estimate.status !== "approved") {
    throw new Error("Approve the estimate before creating an invoice.");
  }
  const existing = next.invoices.find((item) => item.estimateId === estimate.id && item.status !== "void");
  if (existing) return { db: next, invoiceId: existing.id };
  const option =
    next.estimateOptions.find((item) => item.id === estimate.selectedOptionId) ??
    next.estimateOptions.find((item) => item.estimateId === estimate.id && item.recommended);
  if (!option) throw new Error("Select the option to invoice.");
  const brand = next.brands.find((item) => item.id === estimate.brandId);
  if (!brand) throw new Error("Brand was not found.");
  const number = documentNumber(brand.invoicePrefix, brand.nextInvoiceNumber, brand.numberWidth);
  brand.nextInvoiceNumber += 1;
  const invoiceId = nid("inv");
  const issuedOn = DEMO_TODAY;
  const dueOn = addDays(DEMO_TODAY, 7);
  next.invoices.push({
    id: invoiceId,
    jobId: estimate.jobId,
    brandId: brand.id,
    estimateId: estimate.id,
    number,
    status: "open",
    issuedOn,
    dueOn,
    taxRate: estimate.taxRate,
    shareToken: nid("share"),
    payToken: nid("pay"),
    customerNote: estimate.customerNote,
  });
  const sourceLines = next.estimateLines.filter((item) => item.optionId === option.id);
  if (priceLines(sourceLines, estimate.taxRate).totalCents <= 0) {
    throw new Error("Add priced lines before creating an invoice.");
  }
  const lines = sourceLines;
  for (const line of lines) {
    const copy: InvoiceLine = {
      id: nid("invline"),
      invoiceId,
      kind: line.kind,
      name: line.name,
      description: line.description,
      qty: line.qty,
      unit: line.unit,
      unitCostCents: line.unitCostCents,
      unitPriceCents: line.unitPriceCents,
      taxable: line.taxable,
    };
    next.invoiceLines.push(copy);
  }
  next.reminders.push(...defaultReminders(invoiceId));
  pushEvent(next, estimate.jobId, "invoice", "Invoice created", `${number} from ${estimate.number}`, {
    refType: "invoice",
    refId: invoiceId,
  });
  return { db: next, invoiceId };
}

function paidToward(db: Database, invoiceId: string): number {
  return db.payments
    .filter((item) => item.invoiceId === invoiceId && item.status === "succeeded" && !item.voidedAt)
    .reduce((sum, item) => sum + item.amountCents, 0);
}

function refreshInvoicePaid(db: Database, invoiceId: string) {
  const invoice = db.invoices.find((item) => item.id === invoiceId);
  if (!invoice || invoice.status === "void") return;
  const lines = db.invoiceLines.filter((item) => item.invoiceId === invoice.id);
  const total = priceLines(lines, invoice.taxRate).totalCents;
  const paid = paidToward(db, invoice.id);
  invoice.status = paid <= 0 ? "open" : paid >= total ? "paid" : "partial";
}

export function recordPayment(db: Database, input: RecordPaymentInput): Database {
  const next = clone(db);
  const invoice = next.invoices.find((item) => item.id === input.invoiceId);
  if (!invoice || invoice.status === "void") throw new Error("Invoice was not found.");
  if (input.amountCents <= 0) throw new Error("Enter a payment amount greater than zero.");
  if (input.method === "check" && !input.checkNumber?.trim()) throw new Error("Enter the check number.");
  const status = input.status ?? "succeeded";
  next.payments.push({
    id: input.id ?? nid("pmt"),
    invoiceId: invoice.id,
    amountCents: input.amountCents,
    method: input.method,
    status,
    paidOn: input.paidOn || DEMO_TODAY,
    note: input.note,
    checkNumber: input.checkNumber?.trim() || undefined,
    stripeCheckoutSessionId: input.method === "card" ? "stripe_checkout" : null,
  });
  if (status === "succeeded") {
    refreshInvoicePaid(next, invoice.id);
    const detail = input.method === "check" ? `Check #${input.checkNumber?.trim()}` : input.note || input.method;
    pushEvent(
      next,
      invoice.jobId,
      "payment",
      invoice.status === "paid" ? "Invoice paid" : "Payment recorded",
      detail,
      { refType: "invoice", refId: invoice.id },
    );
  }
  return next;
}

export function updatePayment(db: Database, input: UpdatePaymentInput): Database {
  const next = clone(db);
  const payment = next.payments.find((item) => item.id === input.paymentId);
  if (!payment || payment.voidedAt) throw new Error("That payment is not open.");
  if (payment.stripeCheckoutSessionId) throw new Error("Card payments from Stripe stay as recorded. Refunds come later.");
  if (input.amountCents <= 0) throw new Error("Enter a payment amount greater than zero.");
  if (input.method === "check" && !input.checkNumber.trim()) throw new Error("Enter the check number.");
  const invoice = next.invoices.find((item) => item.id === payment.invoiceId);
  payment.amountCents = input.amountCents;
  payment.method = input.method;
  payment.note = input.note;
  payment.checkNumber = input.method === "check" ? input.checkNumber.trim() : undefined;
  payment.paidOn = input.paidOn;
  payment.editedAt = stamp();
  refreshInvoicePaid(next, payment.invoiceId);
  if (invoice) {
    pushEvent(next, invoice.jobId, "payment", "Payment edited", payment.method === "check" ? `Check #${payment.checkNumber}` : payment.note || payment.method, {
      refType: "invoice",
      refId: invoice.id,
    });
  }
  return next;
}

export function voidPayment(db: Database, paymentId: string): Database {
  const next = clone(db);
  const payment = next.payments.find((item) => item.id === paymentId);
  if (!payment || payment.voidedAt) throw new Error("That payment is not open.");
  if (payment.stripeCheckoutSessionId) throw new Error("Card payments from Stripe stay as recorded. Refunds come later.");
  payment.voidedAt = stamp();
  refreshInvoicePaid(next, payment.invoiceId);
  const invoice = next.invoices.find((item) => item.id === payment.invoiceId);
  if (invoice) {
    pushEvent(next, invoice.jobId, "payment", "Payment voided", payment.checkNumber ? `Check #${payment.checkNumber}` : payment.method, {
      refType: "invoice",
      refId: invoice.id,
    });
  }
  return next;
}

export function setPaymentRemote(db: Database, paymentId: string, remoteId: string): Database {
  const next = clone(db);
  const payment = next.payments.find((item) => item.id === paymentId);
  if (payment) payment.remoteId = remoteId;
  return next;
}

export function updateJobNotes(db: Database, jobId: string, notes: string): Database {
  const next = clone(db);
  const job = next.jobs.find((item) => item.id === jobId);
  if (!job) throw new Error("That job is not in the book.");
  job.internalNotes = notes;
  pushEvent(next, job.id, "note", "Office notes updated", notes.trim() || "Notes cleared");
  return next;
}

export function setReminder(db: Database, reminderId: string, enabled: boolean): Database {
  const next = clone(db);
  const rule = next.reminders.find((item) => item.id === reminderId);
  if (!rule) throw new Error("Reminder was not found.");
  rule.enabled = enabled;
  return next;
}
