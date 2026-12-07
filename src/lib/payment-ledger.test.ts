import assert from "node:assert/strict";
import test from "node:test";
import { confirmPaymentText, countsAsPaid } from "./payment-ledger.ts";

test("check confirmation names the check, the amount, and the invoice", () => {
  assert.equal(
    confirmPaymentText({ method: "check", checkNumber: "1234", amountLabel: "$50.00", invoiceNumber: "INV-0000434" }),
    "Record check #1234 for $50.00 on INV-0000434?",
  );
});

test("a voided payment does not count toward the balance", () => {
  assert.equal(countsAsPaid({ status: "succeeded", voidedAt: null }), true);
  assert.equal(countsAsPaid({ status: "succeeded", voidedAt: "2026-12-07T22:00:00Z" }), false);
});
