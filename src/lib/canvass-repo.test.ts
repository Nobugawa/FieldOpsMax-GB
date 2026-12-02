import assert from "node:assert/strict";
import test from "node:test";
import { mapLiveCanvass } from "./canvass/map-live.ts";

test("maps live rows onto the canvass book and keeps unknown kinds", () => {
  const site = "11111111-1111-4111-8111-111111111111";
  const plaza = "22222222-2222-4222-8222-222222222222";
  const route = "33333333-3333-4333-8333-333333333333";
  const stop = "44444444-4444-4444-8444-444444444444";
  const mapped = mapLiveCanvass({
    sites: [
      {
        id: plaza,
        site_kind: "plaza",
        name: "Sample Plaza",
        address: "1 Demo Road",
        town: "Wayne",
        fit: "gpfm",
        stage: "prospect",
      },
      {
        id: site,
        site_kind: "kiosk",
        biz_code: "B-9",
        name: "Demo Shop",
        town: "Wayne",
        fit: "gpps",
        priority: "high",
        stage: "interested",
        parent_site_id: plaza,
        ask_for: "Owner",
        pitch_angle: "Handyman",
        leave_behind: "card",
        intel_prompt: "FM company",
        loop_code: "A",
        lead_at: null,
        customer_name: null,
        custom_fields: { extra: "kept" },
      },
    ],
    routes: [
      {
        id: route,
        code: "A",
        name: "Loop A",
        title: "Loop A — Wed",
        planned_on: "2026-12-02",
        drive_summary: "20 minutes",
        maps_legs: [{ label: "Google Maps directions leg 1", url: "https://www.google.com/maps/dir/?api=1&destination=40.9,-74.2" }],
        status: "planned",
      },
    ],
    stops: [
      { id: stop, route_id: route, site_id: plaza, stop_order: 1, stop_kind: "site", stop_name: "Sample Plaza", google_maps_url: "https://www.google.com/maps/dir/?api=1&destination=40.9,-74.2" },
    ],
    links: [{ stop_id: stop, site_id: site }],
    visits: [
      { id: "55555555-5555-4555-8555-555555555555", site_id: site, visited_at: "2026-12-02T15:00:00Z", outcome: "interested", spoke_with: "Alex", spoke_with_role: "Owner", leave_behinds: ["card"], notes: "hi" },
    ],
    bids: [{ id: "66666666-6666-4666-8666-666666666666", name: "County Demo", issuer_type: "county", county: "Passaic", purchasing_url: "https://example.com", notes: "fake" }],
    targets: [],
    attachments: [],
  });

  assert.equal(mapped.data.businesses.length, 1);
  assert.equal(mapped.data.businesses[0].name, "Demo Shop");
  assert.equal(mapped.data.businesses[0].newFit, "GPPS");
  assert.equal(mapped.data.businesses[0].priority, "High");
  assert.equal(mapped.data.businesses[0].mallId, stop);
  assert.equal(mapped.data.businesses[0].loop, "A");
  assert.equal(mapped.data.businesses[0].visits.length, 1);
  assert.equal(mapped.data.plazas[0].name, "Sample Plaza");
  assert.equal(mapped.data.loops[0].plannedOn, "2026-12-02");
  assert.equal(mapped.data.loops[0].legs[0].url.startsWith("https://"), true);
  assert.equal(mapped.data.bids[0].entity, "County Demo");
  assert.equal(mapped.data.businesses[0].customFields.extra, "kept");
  assert.ok(mapped.notes.some((line) => line.includes("kiosk")));
});
