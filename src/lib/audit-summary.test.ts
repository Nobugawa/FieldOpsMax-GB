import assert from "node:assert/strict";
import test from "node:test";
import { summarizeAudit } from "./audit-summary.ts";

test("groups a visit insert with the same-second site update", () => {
  const lines = summarizeAudit([
    {
      at: "2026-12-02T23:22:10.100Z",
      action: "insert",
      table: "canvass_visits",
      newValues: { outcome: "left_materials", updated_at: "x" },
    },
    {
      at: "2026-12-02T23:22:10.400Z",
      action: "update",
      table: "canvass_sites",
      newValues: { stage: "visited", stage_visit_id: "v", updated_at: "x" },
      oldValues: { stage: "prospect" },
    },
  ]);
  assert.equal(lines.length, 1);
  assert.match(lines[0].text, /Visit logged, Left materials/);
});

test("says what a phone change was", () => {
  const lines = summarizeAudit([
    {
      at: "2026-12-02T23:25:00Z",
      action: "update",
      table: "customers",
      oldValues: { phone: "9735550100" },
      newValues: { phone: "9735550199", updated_at: "x" },
    },
  ]);
  assert.equal(lines[0].text, "Phone changed from 9735550100 to 9735550199");
});
