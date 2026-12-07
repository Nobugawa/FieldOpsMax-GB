import assert from "node:assert/strict";
import test from "node:test";
import { SQUARE_STATUS, interpretCheckoutStatus } from "./payments-status.ts";

test("a missing Stripe function is payments not set up", () => {
  const status = interpretCheckoutStatus({ data: null, error: { message: "Function not found" } });
  assert.equal(status.configured, false);
  assert.equal(status.message, "Payments not set up");
  assert.equal(status.testMode, false);
});

test("a test-mode status stays a badge, not a secret", () => {
  const status = interpretCheckoutStatus({ data: { configured: true, testMode: true }, error: null });
  assert.equal(status.configured, true);
  assert.equal(status.testMode, true);
  assert.equal(JSON.stringify(status).includes("sk_"), false);
});

test("Square is a later processor and is not connected", () => {
  assert.equal(SQUARE_STATUS.configured, false);
  assert.match(SQUARE_STATUS.message, /Square/);
});
