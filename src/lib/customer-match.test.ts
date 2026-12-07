import assert from "node:assert/strict";
import test from "node:test";
import { findDuplicates, parseCustomFields, phoneDigits } from "./customer-match.ts";

test("phone digits drop a leading country code", () => {
  assert.equal(phoneDigits("(973) 555-0100"), "9735550100");
  assert.equal(phoneDigits("1-973-555-0100"), "9735550100");
});

test("custom fields are key: value lines", () => {
  assert.deepEqual(parseCustomFields("gate: side\n\nlot: 4"), { gate: "side", lot: "4" });
  assert.throws(() => parseCustomFields("no separator"), /key: value/);
});

test("duplicate warning matches name, phone, or address", () => {
  const people = [{ id: "a", name: "Davaco", phones: ["4842247183"] }];
  const places = [{ customerId: "a", line1: "12 Main Street" }];
  assert.equal(findDuplicates({ name: "Davaco", phone: "", address: "" }, people, places)[0].reasons[0], "same name");
  assert.equal(findDuplicates({ name: "Other", phone: "484-224-7183", address: "" }, people, places)[0].reasons[0], "same phone");
  assert.equal(findDuplicates({ name: "Other", phone: "", address: "12 Main Street" }, people, places)[0].reasons[0], "same address");
  assert.equal(findDuplicates({ name: "New shop", phone: "2015550199", address: "9 Oak" }, people, places).length, 0);
});
