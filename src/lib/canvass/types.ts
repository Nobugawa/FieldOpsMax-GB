export const CANVASS_STAGES = [
  { id: "prospect", label: "Prospect" },
  { id: "visited", label: "Visited" },
  { id: "contact_made", label: "Contact made (decision maker)" },
  { id: "interested", label: "Interested" },
  { id: "lead", label: "Lead" },
  { id: "estimate", label: "Estimate / walkthrough" },
  { id: "quoted", label: "Quoted" },
  { id: "won", label: "Won (customer)" },
  { id: "client", label: "Client" },
  { id: "lost", label: "Lost" },
  { id: "not_now", label: "Not now" },
  { id: "do_not_contact", label: "Do not contact" },
  { id: "opted_out", label: "Opted out" },
] as const;

/** Stages that are exits, not the next step in the funnel. */
export const SIDE_STAGES = new Set(["lost", "not_now", "do_not_contact", "opted_out"]);

export type CanvassStage = (typeof CANVASS_STAGES)[number]["id"];

export const VISIT_OUTCOMES = [
  { id: "closed", label: "Closed" },
  { id: "no_one_available", label: "No one available" },
  { id: "left_materials", label: "Left materials" },
  { id: "spoke_gatekeeper", label: "Spoke to gatekeeper" },
  { id: "spoke_decision_maker", label: "Spoke to decision maker" },
  { id: "intel_only", label: "Intel only" },
  { id: "interested", label: "Interested" },
  { id: "callback_requested", label: "Callback requested" },
  { id: "not_interested", label: "Not interested" },
  { id: "already_has_vendor", label: "Already has a vendor" },
  { id: "do_not_contact", label: "Do not contact" },
  { id: "skipped", label: "Skipped" },
] as const;

export type VisitOutcome = (typeof VISIT_OUTCOMES)[number]["id"];

export type CanvassVisit = {
  id: string;
  at: string;
  outcome: VisitOutcome;
  /** Every selected chip. Empty on older rows that only stored outcome. */
  outcomes?: VisitOutcome[];
  spokeWith: string;
  role: string;
  leaveBehinds: string[];
  fmCompany: string;
  platform: string;
  pmCompany: string;
  notes: string;
  followUp: string;
  photoDataUrl: string;
  handwritingNote: string;
  /** Vector strokes saved with the handwritten note. Omitted on the mock book. */
  inkStrokes?: unknown;
  annotationPng?: string;
  annotationLayers?: unknown;
  photos?: { id: string; dataUrl: string; annotationPng?: string; annotationLayers?: unknown }[];
  updatedAt?: string;
};

export type CanvassBusiness = {
  id: string;
  bizId: string;
  name: string;
  category: string;
  mallId: string;
  mallName: string;
  address: string;
  town: string;
  phone: string;
  website: string;
  loop: string;
  stopNumber: number | null;
  priority: string;
  newFit: string;
  targetType: string;
  askFor: string;
  leaveBehind: string;
  pitchAngle: string;
  intelToCapture: string;
  lat: number | null;
  lng: number | null;
  notes: string;
  stage: string;
  followUp: string;
  customFields: Record<string, string>;
  visits: CanvassVisit[];
  leadAt: string | null;
  customerName: string | null;
  customerId?: string | null;
};

export type CanvassPlaza = {
  mallId: string;
  name: string;
  address: string;
  town: string;
  owner: string;
  manager: string;
  loop: string;
  stopNumber: number | null;
  newFit: string;
  askFor: string;
  leaveBehind: string;
  intelToCapture: string;
  lat: number | null;
  lng: number | null;
  notes: string;
  customFields: Record<string, string>;
};

export type CanvassLeg = { label: string; url: string };

export type CanvassLoop = {
  id: string;
  title: string;
  driveSummary: string;
  legs: CanvassLeg[];
  plannedOn?: string;
  label?: string;
};

export type CanvassReferral = {
  id: string;
  bizId: string;
  name: string;
  type: string;
  town: string;
  address: string;
  loop: string;
  stopNumber: string;
  askFor: string;
  leaveBehind: string;
  whatToAsk: string;
  customFields: Record<string, string>;
};

export type CanvassBid = {
  id: string;
  entity: string;
  type: string;
  county: string;
  page: string;
  linkCheck: string;
  notes: string;
  customFields: Record<string, string>;
};

export type CanvassDataset = {
  businesses: CanvassBusiness[];
  plazas: CanvassPlaza[];
  loops: CanvassLoop[];
  referrals: CanvassReferral[];
  bids: CanvassBid[];
};

export function stageForOutcome(outcome: VisitOutcome): CanvassStage | null {
  if (outcome === "skipped" || outcome === "closed") return "visited";
  if (outcome === "spoke_decision_maker") return "contact_made";
  if (outcome === "interested" || outcome === "callback_requested") return "interested";
  if (outcome === "not_interested" || outcome === "already_has_vendor") return "lost";
  if (outcome === "do_not_contact") return "do_not_contact";
  return "visited";
}

export function wantsLead(outcome: VisitOutcome | VisitOutcome[]): boolean {
  const picked = Array.isArray(outcome) ? outcome : [outcome];
  return picked.includes("interested") || picked.includes("callback_requested");
}
