import type { CanvassBusiness, CanvassDataset, CanvassPlaza, CanvassStage } from "@/lib/canvass/types";

type Seed = [string, string, string, CanvassStage, string, string];

const PLAZAS: CanvassPlaza[] = [
  plaza("M01", "A", 1, "River Plaza", "18 Millstone Road", "Riverdale", 40.994, -74.302),
  plaza("M02", "A", 2, "Bloomingdale Square", "40 Oak Hollow", "Bloomingdale", 41.0, -74.33),
  plaza("M03", "A", 3, "Hamburg Shops", "210 Turnpike Court", "Wayne", 40.93, -74.27),
  plaza("M04", "B", 1, "Lakeside Court", "9 Wanaque Avenue", "Pompton Lakes", 41.0, -74.29),
  plaza("M05", "B", 2, "Butler Commons", "55 Maple Terrace", "Butler", 41.004, -74.341),
  plaza("M06", "B", 3, "Pompton Center", "300 Newark-Pompton Way", "Pequannock", 40.96, -74.3),
];

function plaza(
  mallId: string,
  loop: string,
  stop: number,
  name: string,
  address: string,
  town: string,
  lat: number,
  lng: number,
): CanvassPlaza {
  return {
    mallId,
    name,
    address,
    town,
    owner: "North County Holdings",
    manager: "Example Leasing Co",
    loop,
    stopNumber: stop,
    newFit: "GPFM",
    askFor: "Property manager",
    leaveBehind: "GPFM one-pager",
    intelToCapture: "FM company / platform",
    lat,
    lng,
    notes: "Fictional plaza for the field prototype.",
    customFields: {},
  };
}

const ROWS: Seed[] = [
  ["North Mill Bagels", "Food", "M01", "prospect", "High", "GPPS"],
  ["River Dental", "Medical", "M01", "visited", "High", "GPFM"],
  ["Plaza Nails", "Personal care", "M01", "contact_made", "Med", "GPPS"],
  ["Keystone Insurance", "Office", "M01", "interested", "High", "GPFM"],
  ["Millstone Cleaners", "Service", "M01", "estimate", "Med", "GPPS"],
  ["Corner Spirits", "Retail", "M01", "lost", "Low", "skip"],
  ["Oak Hollow Pizza", "Food", "M02", "prospect", "Med", "GPPS"],
  ["Square Optical", "Medical", "M02", "prospect", "High", "GPFM"],
  ["Bloom Fitness", "Fitness", "M02", "visited", "Med", "GPFM-intel"],
  ["Hollow Pharmacy", "Medical", "M02", "contact_made", "High", "GPFM"],
  ["Little Oaks Daycare", "Care", "M02", "interested", "High", "GPPS"],
  ["Square Tailor", "Service", "M02", "do_not_contact", "Low", "skip"],
  ["Turnpike Diner", "Food", "M03", "prospect", "Med", "GPPS"],
  ["Wayne Pet Supply", "Retail", "M03", "visited", "Low", "referral"],
  ["Hamburg Urgent Care", "Medical", "M03", "contact_made", "High", "GPFM"],
  ["Court Barbers", "Personal care", "M03", "prospect", "Med", "GPPS"],
  ["Shops Accounting", "Office", "M03", "estimate", "High", "GPFM"],
  ["Drive-up Oil", "Auto", "M03", "lost", "Low", "skip"],
  ["Lakeview Dental", "Medical", "M04", "prospect", "High", "GPFM"],
  ["Wanaque Gifts", "Retail", "M04", "visited", "Med", "GPPS"],
  ["Lakeside Yoga", "Fitness", "M04", "interested", "Med", "GPPS"],
  ["Court Veterinary", "Medical", "M04", "prospect", "High", "GPFM"],
  ["Pompton Locksmith", "Service", "M04", "contact_made", "Med", "GPPS"],
  ["Shore Ice Cream", "Food", "M04", "won", "Low", "GPPS"],
  ["Butler Bakery", "Food", "M05", "prospect", "Med", "GPPS"],
  ["Commons Hardware", "Retail", "M05", "visited", "High", "GPFM-intel"],
  ["Maple Physical Therapy", "Medical", "M05", "interested", "High", "GPFM"],
  ["Terrace Tutoring", "Education", "M05", "prospect", "Low", "referral"],
  ["Butler Tax Office", "Office", "M05", "estimate", "Med", "GPPS"],
  ["Commons Laundromat", "Service", "M05", "lost", "Low", "skip"],
  ["Pompton Bagel Stop", "Food", "M06", "prospect", "High", "GPPS"],
  ["Center Eye Care", "Medical", "M06", "visited", "High", "GPFM"],
  ["Way Insurance", "Office", "M06", "contact_made", "Med", "GPFM"],
  ["Pequannock Dance", "Fitness", "M06", "prospect", "Low", "GPPS"],
  ["Center Childcare", "Care", "M06", "interested", "High", "GPPS"],
  ["Newark-Pompton Deli", "Food", "M06", "do_not_contact", "Low", "skip"],
  ["Quarry Auto Glass", "Auto", "", "prospect", "Med", "GPPS"],
  ["Hilltop Property Care", "Service", "", "visited", "High", "GPFM"],
  ["Sample Senior Living", "Care", "", "estimate", "High", "GPFM"],
  ["Fictional Credit Union", "Office", "", "interested", "Med", "referral"],
];

function business(row: Seed, index: number): CanvassBusiness {
  const [name, category, mallId, stage, priority, fit] = row;
  const site = PLAZAS.find((item) => item.mallId === mallId);
  const loop = site?.loop ?? (index % 2 === 0 ? "A" : "B");
  const stop = site?.stopNumber ?? 4;
  const follow =
    stage === "interested" || stage === "estimate" ? (index % 2 === 0 ? "2026-12-02" : "2026-12-03") : "";
  return {
    id: `biz_${index + 1}`,
    bizId: `B-${String(index + 1).padStart(4, "0")}`,
    name,
    category,
    mallId,
    mallName: site?.name ?? "Standalone",
    address: site ? `${10 + index} ${site.address}` : `${100 + index} Sample Lane`,
    town: site?.town ?? "Riverdale",
    phone: `(973) 555-${String(2000 + index).slice(-4)}`,
    website: "",
    loop,
    stopNumber: stop,
    priority,
    newFit: fit,
    targetType: category === "Medical" || category === "Office" ? "Multi-site" : "Single site",
    askFor: fit.startsWith("GPFM") ? "Property manager" : "Owner",
    leaveBehind: fit.startsWith("GPFM") ? "GPFM one-pager" : "GPPS door hanger",
    pitchAngle: fit.startsWith("GPFM") ? "Common-area and unit turns" : "Handyman on call for the shop",
    intelToCapture: "FM company / platform / PM company",
    lat: site ? site.lat : 40.99,
    lng: site ? site.lng : -74.31,
    notes: "Fictional prospect. Not from a live canvass list.",
    stage,
    followUp: follow,
    customFields: {},
    visits:
      stage === "prospect"
        ? []
        : [
            {
              id: `vis_${index + 1}`,
              at: "2026-12-01T14:10:00-05:00",
              outcome: stage === "contact_made" ? "spoke_decision_maker" : stage === "interested" ? "interested" : "left_materials",
              spokeWith: "Alex Sample",
              role: "Manager",
              leaveBehinds: [],
              fmCompany: "",
              platform: "",
              pmCompany: "",
              notes: "Sample visit already on the book.",
              followUp: follow,
              photoDataUrl: "",
              handwritingNote: "",
            },
          ],
    leadAt: stage === "interested" || stage === "estimate" || stage === "won" ? "2026-12-01T15:00:00-05:00" : null,
    customerName: stage === "won" ? name : null,
  };
}

export const MOCK_CANVASS: CanvassDataset = {
  businesses: ROWS.map(business),
  plazas: PLAZAS,
  loops: [
    {
      id: "A",
      title: "Loop A — Tue Dec 1 — Riverdale · Bloomingdale · Wayne (start 18 Millstone Road, Riverdale, NJ 07457)",
      driveSummary: "About 40 minutes. Three plazas, then back to the start.",
      legs: [
        { label: "Google Maps directions leg 1", url: "https://www.google.com/maps/dir/?api=1&destination=40.994,-74.302" },
        { label: "Google Maps directions leg 2", url: "https://www.google.com/maps/dir/?api=1&destination=41.000,-74.330" },
        { label: "Google Maps directions leg 3", url: "https://www.google.com/maps/dir/?api=1&destination=40.930,-74.270" },
      ],
    },
    {
      id: "B",
      title: "Loop B — Wed Dec 2 — Pompton Lakes · Butler · Pequannock (start 9 Wanaque Avenue, Pompton Lakes, NJ 07442)",
      driveSummary: "About 35 minutes. Three plazas.",
      legs: [
        { label: "Google Maps directions leg 1", url: "https://www.google.com/maps/dir/?api=1&destination=41.000,-74.290" },
        { label: "Google Maps directions leg 2", url: "https://www.google.com/maps/dir/?api=1&destination=41.004,-74.341" },
        { label: "Google Maps directions leg 3", url: "https://www.google.com/maps/dir/?api=1&destination=40.960,-74.300" },
      ],
    },
  ],
  referrals: [
    {
      id: "ref_1",
      bizId: "R-0001",
      name: "Sample Supply House",
      type: "Vendor",
      town: "Wayne",
      address: "1 Demo Dock",
      loop: "A",
      stopNumber: "3",
      askFor: "Counter manager",
      leaveBehind: "GPPS card",
      whatToAsk: "Who handles shop build-outs nearby?",
      customFields: {},
    },
    {
      id: "ref_2",
      bizId: "R-0002",
      name: "Fictional Chamber Desk",
      type: "Association",
      town: "Pompton Lakes",
      address: "2 Demo Dock",
      loop: "B",
      stopNumber: "1",
      askFor: "Membership lead",
      leaveBehind: "GPFM one-pager",
      whatToAsk: "Which plazas changed managers this year?",
      customFields: {},
    },
  ],
  bids: [
    {
      id: "bid_1",
      entity: "Passaic County Example",
      type: "County",
      county: "Passaic",
      page: "https://example.com/vendor",
      linkCheck: "Unchecked",
      notes: "Fictional purchasing page.",
      customFields: {},
    },
    {
      id: "bid_2",
      entity: "Morris Schools Demo",
      type: "School",
      county: "Morris",
      page: "https://example.com/bids",
      linkCheck: "Unchecked",
      notes: "Fictional bid board.",
      customFields: {},
    },
  ],
};
