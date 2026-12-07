import { DEMO_TODAY } from "@/lib/format";
import { priceInvoiceLines, priceLines } from "@/lib/money";
import type {
  Brand,
  Customer,
  Database,
  Estimate,
  EstimateOption,
  Invoice,
  Job,
  Property,
  Staff,
  Visit,
} from "@/lib/data/types";

const TRAVEL_MINUTES: Record<string, number> = {
  "Bloomfield|Montclair": 12,
  "Bloomfield|South Orange": 14,
  "Fort Lee|Jersey City": 22,
  "Hoboken|Jersey City": 12,
  "Hoboken|Maplewood": 24,
  "Hoboken|Montclair": 28,
  "Maplewood|Montclair": 18,
  "Maplewood|South Orange": 8,
  "Maplewood|Westfield": 18,
  "Montclair|Ridgewood": 32,
  "Montclair|South Orange": 16,
  "Montclair|Westfield": 30,
  "Bloomfield|Maplewood": 16,
  "Jersey City|Montclair": 30,
};

export function byId<T extends { id: string }>(rows: T[], id: string): T | undefined {
  return rows.find((row) => row.id === id);
}

export function brandOf(db: Database, brandId: string): Brand {
  const brand = byId(db.brands, brandId);
  if (!brand) throw new Error("Unknown brand");
  return brand;
}

export function technicians(db: Database, brandId: string): Staff[] {
  return db.staff.filter((person) => person.brandId === brandId && person.role === "technician" && person.active);
}

export function customerName(db: Database, customerId: string): string {
  return byId(db.customers, customerId)?.displayName ?? "Customer";
}

export function propertyById(db: Database, id: string): Property | undefined {
  return byId(db.properties, id);
}

export function childProperties(db: Database, parentId: string): Property[] {
  return db.properties.filter((property) => property.parentId === parentId);
}

export function descendantIds(db: Database, propertyId: string): string[] {
  const ids = [propertyId];
  for (const child of childProperties(db, propertyId)) {
    ids.push(...descendantIds(db, child.id));
  }
  return ids;
}

export function propertyChain(db: Database, propertyId: string): Property[] {
  const chain: Property[] = [];
  let current = propertyById(db, propertyId);
  const guard = new Set<string>();
  while (current && !guard.has(current.id)) {
    guard.add(current.id);
    chain.unshift(current);
    current = current.parentId ? propertyById(db, current.parentId) : undefined;
  }
  return chain;
}

export function propertyHeading(db: Database, propertyId: string): string {
  const chain = propertyChain(db, propertyId);
  if (chain.length === 0) return "Property";
  if (chain.length === 1 && chain[0].kind === "residence") return chain[0].label;
  return chain.map((property) => property.label).join(" · ");
}

export function propertyCity(db: Database, propertyId: string): string {
  const chain = propertyChain(db, propertyId);
  return chain[0]?.city ?? chain[chain.length - 1]?.city ?? "";
}

export function propertyStreet(db: Database, propertyId: string): string {
  const chain = propertyChain(db, propertyId);
  const withStreet = [...chain].reverse().find((property) => property.street);
  return withStreet?.street ?? "";
}

export function topProperties(db: Database, customerId: string): Property[] {
  return db.properties.filter((property) => property.customerId === customerId && property.parentId === null);
}

export function jobsForCustomer(db: Database, customerId: string): Job[] {
  return db.jobs
    .filter((job) => job.customerId === customerId && !job.deletedAt)
    .sort((a, b) => b.createdOn.localeCompare(a.createdOn));
}

export function jobsForProperty(db: Database, propertyId: string): Job[] {
  const ids = new Set(descendantIds(db, propertyId));
  return db.jobs
    .filter((job) => ids.has(job.propertyId) && !job.deletedAt)
    .sort((a, b) => b.createdOn.localeCompare(a.createdOn));
}

export function estimatesForJob(db: Database, jobId: string): Estimate[] {
  return db.estimates.filter((estimate) => estimate.jobId === jobId);
}

export function invoicesForJob(db: Database, jobId: string): Invoice[] {
  return db.invoices.filter((invoice) => invoice.jobId === jobId);
}

export function optionsFor(db: Database, estimateId: string): EstimateOption[] {
  return db.estimateOptions
    .filter((option) => option.estimateId === estimateId)
    .sort((a, b) => a.sort - b.sort);
}

export function linesForOption(db: Database, optionId: string) {
  return db.estimateLines.filter((line) => line.optionId === optionId);
}

export function optionTotals(db: Database, optionId: string, taxRate: number) {
  return priceLines(linesForOption(db, optionId), taxRate);
}

export function chosenOption(db: Database, estimate: Estimate): EstimateOption | undefined {
  return (
    db.estimateOptions.find((option) => option.id === estimate.selectedOptionId) ??
    db.estimateOptions.find((option) => option.estimateId === estimate.id && option.recommended) ??
    optionsFor(db, estimate.id)[0]
  );
}

export function invoiceMath(db: Database, invoice: Invoice) {
  const lines = db.invoiceLines.filter((line) => line.invoiceId === invoice.id);
  const totals = priceInvoiceLines(lines, invoice.taxRate);
  const paidCents = db.payments
    .filter((payment) => payment.invoiceId === invoice.id && payment.status === "succeeded" && !payment.voidedAt)
    .reduce((sum, payment) => sum + payment.amountCents, 0);
  const balanceCents = Math.max(0, totals.totalCents - paidCents);
  const overdue = balanceCents > 0 && invoice.dueOn < DEMO_TODAY && invoice.status !== "void";
  return { lines, totals, paidCents, balanceCents, overdue };
}

export function collectedInMonth(db: Database, brandId: string, month: string): number {
  return db.payments
    .filter((payment) => payment.status === "succeeded" && !payment.voidedAt && payment.paidOn.startsWith(month))
    .filter((payment) => byId(db.invoices, payment.invoiceId)?.brandId === brandId)
    .reduce((sum, payment) => sum + payment.amountCents, 0);
}

export function openEstimateRecords(db: Database, brandId?: string) {
  return db.estimates.filter((estimate) => {
    if (estimate.status !== "draft" && estimate.status !== "sent") return false;
    if (brandId && estimate.brandId !== brandId) return false;
    return true;
  });
}

export function overdueInvoices(db: Database, brandId?: string) {
  return db.invoices.filter((invoice) => {
    if (brandId && invoice.brandId !== brandId) return false;
    return invoiceMath(db, invoice).overdue;
  });
}

function travelMinutes(fromCity: string, toCity: string): number {
  if (!fromCity || !toCity) return 15;
  if (fromCity === toCity) return 10;
  const key = [fromCity, toCity].sort().join("|");
  return TRAVEL_MINUTES[key] ?? 22;
}

export type PlannedVisit = Visit & {
  travelMinutes: number;
  travelFrom: string;
};

export function planDay(db: Database, technicianId: string, serviceDate: string): PlannedVisit[] {
  const tech = byId(db.staff, technicianId);
  const brand = tech ? byId(db.brands, tech.brandId) : undefined;
  const visits = db.visits
    .filter((visit) => visit.technicianId === technicianId && visit.serviceDate === serviceDate)
    .filter((visit) => visit.status !== "cancelled")
    .sort((a, b) => a.startMinute - b.startMinute);

  let previousCity = brand?.shopCity ?? "";
  let previousLabel = brand ? `${brand.shortName} shop` : "Shop";

  return visits.map((visit) => {
    const job = byId(db.jobs, visit.jobId);
    const city = job ? propertyCity(db, job.propertyId) : "";
    const planned: PlannedVisit = {
      ...visit,
      travelMinutes: travelMinutes(previousCity, city),
      travelFrom: previousLabel,
    };
    previousCity = city;
    previousLabel = city || previousLabel;
    return planned;
  });
}

export function propertyAccess(db: Database, propertyId: string): { gate: string | null; notes: string } {
  const chain = propertyChain(db, propertyId);
  const gate = [...chain].reverse().find((property) => property.gateCode)?.gateCode ?? null;
  const notes = [...chain].reverse().map((property) => property.accessNotes).find(Boolean) ?? "";
  return { gate, notes };
}

export function customersForBrand(db: Database, brandId: string): Customer[] {
  return db.customers
    .filter((customer) => customer.brandId === brandId)
    .sort((a, b) => a.displayName.localeCompare(b.displayName));
}

export function reminderRows(db: Database, invoiceId: string) {
  return db.reminders.filter((rule) => rule.invoiceId === invoiceId);
}
