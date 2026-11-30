import assert from "node:assert/strict";
import { test } from "node:test";
import { priceInvoiceLines, taxCents } from "./money.ts";
import { seed } from "./data/seed.ts";

test("NJ sales tax rounds half up to the cent", () => {
  assert.equal(taxCents(28600, 0.06625), 1895);
  assert.equal(taxCents(74200, 0.06625), 4916);
});

test("seed invoices match their recorded payments", () => {
  const expectedBalance: Record<string, number> = {
    inv_david: 79116,
    inv_anita: 0,
    inv_lena_rental: 0,
    inv_lena_home: 0,
    inv_naomi: 5495,
    inv_g012: 0,
    inv_g013: 0,
  };

  for (const invoice of seed.invoices) {
    const lines = seed.invoiceLines.filter((line) => line.invoiceId === invoice.id);
    const total = priceInvoiceLines(lines, invoice.taxRate).totalCents;
    const paid = seed.payments
      .filter((payment) => payment.invoiceId === invoice.id && payment.status === "succeeded")
      .reduce((sum, payment) => sum + payment.amountCents, 0);
    assert.equal(total - paid, expectedBalance[invoice.id], invoice.number);
  }
});

test("document sequences continue past the sample", () => {
  const gpps = seed.brands.find((brand) => brand.code === "gpps");
  const gpfm = seed.brands.find((brand) => brand.code === "gpfm");
  assert.equal(gpps?.nextInvoiceNumber, 439);
  assert.equal(gpps?.nextEstimateNumber, 1072);
  assert.ok(seed.estimates.some((estimate) => estimate.number === "EST-0001071"));
  assert.ok(seed.invoices.some((invoice) => invoice.number === "INV-0000438"));
  assert.ok(seed.invoices.some((invoice) => invoice.number.startsWith("GPFM-INV-")));
  assert.notEqual(gpfm?.invoicePrefix, gpps?.invoicePrefix);
});
