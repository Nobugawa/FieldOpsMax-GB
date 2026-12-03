import assert from "node:assert/strict";
import test from "node:test";
import { friendlyLeaveBehind, primaryOutcome, toggleOutcome } from "./visit-outcomes.ts";

test("skipped clears every other chip", () => {
  const next = toggleOutcome(["left_materials", "spoke_gatekeeper"], "skipped");
  assert.deepEqual(next, ["skipped"]);
});

test("interest chips keep only one", () => {
  const next = toggleOutcome(["interested", "left_materials"], "not_interested");
  assert.deepEqual(next, ["left_materials", "not_interested"]);
});

test("closed and spoke cannot both stay", () => {
  const next = toggleOutcome(["spoke_gatekeeper", "left_materials"], "closed");
  assert.deepEqual(next, ["left_materials", "closed"]);
});

test("primary outcome follows precedence", () => {
  assert.equal(primaryOutcome(["left_materials", "callback_requested", "spoke_gatekeeper"]), "callback_requested");
});

test("leave-behind paths become labels", () => {
  assert.equal(
    friendlyLeaveBehind("/workspace/gpfm/flyers/GPFM_Restroom_Refresh_HalfPage_2026-11-25_1053.pdf"),
    "GPFM Restroom Refresh flyer (half page)",
  );
  assert.equal(friendlyLeaveBehind("GPFM_business_card.pdf"), "GPFM business card");
  assert.equal(friendlyLeaveBehind("GPFM one-pager").includes("/"), false);
});
