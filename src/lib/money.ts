import type { EstimateLine, InvoiceLine, LineKind } from "@/lib/data/types";

/** New Jersey state sales tax. Stored on each brand as well; this is the prototype default. */
export const NJ_SALES_TAX_RATE = 0.06625;

export function lineAmountCents(qty: number, unitCents: number): number {
  return Math.round(qty * unitCents);
}

/** Half-up to the cent, matching typical invoice rounding. */
export function taxCents(taxableBaseCents: number, rate: number): number {
  return Math.round(taxableBaseCents * rate);
}

export type PricedLine = {
  kind: LineKind;
  qty: number;
  unitPriceCents: number;
  unitCostCents: number;
  taxable: boolean;
};

export type MoneyTotals = {
  byKind: Record<LineKind, number>;
  subtotalCents: number;
  taxableCents: number;
  taxCents: number;
  totalCents: number;
  costCents: number;
  marginCents: number;
  /** Sell-side margin. Null when sell total is zero. */
  marginRate: number | null;
};

const EMPTY_KINDS: Record<LineKind, number> = {
  labor: 0,
  part: 0,
  material: 0,
};

export function priceLines(lines: PricedLine[], taxRate: number): MoneyTotals {
  const byKind: Record<LineKind, number> = { ...EMPTY_KINDS };
  let subtotalCents = 0;
  let taxableCents = 0;
  let costCents = 0;

  for (const line of lines) {
    const sell = lineAmountCents(line.qty, line.unitPriceCents);
    const cost = lineAmountCents(line.qty, line.unitCostCents);
    byKind[line.kind] += sell;
    subtotalCents += sell;
    costCents += cost;
    if (line.taxable) taxableCents += sell;
  }

  const tax = taxCents(taxableCents, taxRate);
  const totalCents = subtotalCents + tax;
  const marginCents = subtotalCents - costCents;

  return {
    byKind,
    subtotalCents,
    taxableCents,
    taxCents: tax,
    totalCents,
    costCents,
    marginCents,
    marginRate: subtotalCents > 0 ? marginCents / subtotalCents : null,
  };
}

export function priceEstimateLines(lines: EstimateLine[], taxRate: number): MoneyTotals {
  return priceLines(lines, taxRate);
}

export function priceInvoiceLines(lines: InvoiceLine[], taxRate: number): MoneyTotals {
  return priceLines(lines, taxRate);
}

export function formatMoney(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

export function formatPercent(rate: number | null): string {
  if (rate == null || Number.isNaN(rate)) return "—";
  return `${(rate * 100).toFixed(1)}%`;
}

export function formatQty(qty: number): string {
  return Number.isInteger(qty) ? String(qty) : qty.toFixed(1);
}
