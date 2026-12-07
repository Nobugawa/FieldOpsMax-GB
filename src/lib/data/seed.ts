import type {
  Assembly,
  ChecklistLog,
  ChecklistTemplate,
  ChecklistTemplateItem,
  ChecklistTemplateVersion,
  Customer,
  Database,
  Estimate,
  EstimateLine,
  EstimateOption,
  Invoice,
  InvoiceLine,
  Job,
  JobChecklist,
  JobChecklistItem,
  JobEvent,
  Payment,
  Photo,
  PriceBookItem,
  Property,
  ReminderRule,
  Staff,
  TrashEntry,
  Visit,
} from "@/lib/data/types";

const ORG = "org_gp";
const GPPS = "brand_gpps";
const GPFM = "brand_gpfm";
const TAX = 0.06625;

function line(
  id: string,
  optionId: string,
  kind: EstimateLine["kind"],
  name: string,
  qty: number,
  unit: string,
  unitCostCents: number,
  unitPriceCents: number,
  description = "",
): EstimateLine {
  return {
    id,
    optionId,
    priceBookItemId: null,
    assemblyId: null,
    kind,
    name,
    description,
    qty,
    unit,
    unitCostCents,
    unitPriceCents,
    taxable: true,
  };
}

function ev(
  id: string,
  jobId: string,
  at: string,
  kind: JobEvent["kind"],
  title: string,
  body: string,
  refType?: JobEvent["refType"],
  refId?: string,
): JobEvent {
  return { id, jobId, at, kind, title, body, refType, refId, actorId: "staff_philos" };
}

const staff: Staff[] = [
  {
    id: "staff_philos",
    organizationId: ORG,
    brandId: GPPS,
    role: "owner",
    name: "Philos Kim",
    phone: "9735550100",
    email: "philos@greatprecision.example",
    color: "#1c1915",
    active: true,
  },
  {
    id: "staff_andre",
    organizationId: ORG,
    brandId: GPPS,
    role: "technician",
    name: "Andre Ellis",
    phone: "9735550142",
    email: "andre@greatprecision.example",
    color: "#1e4d3a",
    active: true,
  },
  {
    id: "staff_sofia",
    organizationId: ORG,
    brandId: GPPS,
    role: "technician",
    name: "Sofia Rahman",
    phone: "9735550166",
    email: "sofia@greatprecision.example",
    color: "#8a5a2a",
    active: true,
  },
  {
    id: "staff_malik",
    organizationId: ORG,
    brandId: GPFM,
    role: "technician",
    name: "Malik Brooks",
    phone: "2015550174",
    email: "malik@greatprecision.example",
    color: "#1f6f78",
    active: true,
  },
];

const customers: Customer[] = [
  { id: "cust_priya", organizationId: ORG, brandId: GPPS, displayName: "Priya Shah", phone: "9735550188", email: null, notes: "Called from the car. Phone is the only contact on file.", createdOn: "2026-11-29" },
  { id: "cust_marcus", organizationId: ORG, brandId: GPPS, displayName: "Marcus Adelman", phone: "2015550190", email: "marcus.adelman@example.com", notes: "Prefers a text when the estimate link is ready.", createdOn: "2026-11-20" },
  { id: "cust_helen", organizationId: ORG, brandId: GPPS, displayName: "Helen Cho", phone: "9735550148", email: null, notes: "Phone only. Do not email. Dog is in the yard until noon.", createdOn: "2026-11-24" },
  { id: "cust_naomi", organizationId: ORG, brandId: GPPS, displayName: "Naomi Feldman", phone: "2015550177", email: "naomi.feldman@example.com", notes: "Deposit already taken. Lobby buzzer is 512.", createdOn: "2026-11-18" },
  { id: "cust_robert", organizationId: ORG, brandId: GPPS, displayName: "Robert Okonkwo", phone: "9735550164", email: "robert.okonkwo@example.com", notes: "Hall and stair repaint. Paint stays in the garage.", createdOn: "2026-11-12" },
  { id: "cust_david", organizationId: ORG, brandId: GPPS, displayName: "David Lang", phone: "9085550133", email: null, notes: "Phone only. Invoice is past due. Call before texting again.", createdOn: "2026-10-18" },
  { id: "cust_lena", organizationId: ORG, brandId: GPPS, displayName: "Lena Brooks", phone: "9735550127", email: "lena.brooks@example.com", notes: "Two properties: her home in South Orange and a rental in Bloomfield.", createdOn: "2026-09-02" },
  { id: "cust_anita", organizationId: ORG, brandId: GPPS, displayName: "Anita Morales", phone: "8625550115", email: "anita.morales@example.com", notes: "October faucet job, paid in full.", createdOn: "2026-10-12" },
  { id: "cust_bennett", organizationId: ORG, brandId: GPPS, displayName: "Chris Bennett", phone: "9735550194", email: "chris.bennett@example.com", notes: "Storm door closer. Home during the day.", createdOn: "2026-11-22" },
  { id: "cust_jill", organizationId: ORG, brandId: GPPS, displayName: "Jill Park", phone: "9735550108", email: "jill.park@example.com", notes: "Roof leak was outside our scope. Referred to a roofer.", createdOn: "2026-11-08" },
  { id: "cust_harbor", organizationId: ORG, brandId: GPFM, displayName: "Harborview Court Condominium", phone: "2015550160", email: "manager@harborview.example", notes: "Property manager Dana Ruiz. Bill the association, not the unit occupant.", createdOn: "2026-04-01" },
  { id: "cust_meridian", organizationId: ORG, brandId: GPFM, displayName: "The Meridian", phone: "2015550119", email: "engineering@meridian.example", notes: "Contact Omar Hassan in engineering. Quarterly filter contract.", createdOn: "2026-02-14" },
];

const properties: Property[] = [
  { id: "prop_priya", organizationId: ORG, brandId: GPPS, customerId: "cust_priya", parentId: null, kind: "residence", label: "Home", street: "26 Valley Road", city: "Montclair", state: "NJ", postalCode: "07042", gateCode: null, accessNotes: "Street parking on Valley. Closet is off the upstairs hall." },
  { id: "prop_marcus", organizationId: ORG, brandId: GPPS, customerId: "cust_marcus", parentId: null, kind: "residence", label: "Home", street: "18 Heights Road", city: "Ridgewood", state: "NJ", postalCode: "07450", gateCode: null, accessNotes: "Deck is behind the slider. Samples can be left on the grill cover." },
  { id: "prop_helen", organizationId: ORG, brandId: GPPS, customerId: "cust_helen", parentId: null, kind: "residence", label: "Home", street: "48 Prospect Street", city: "Maplewood", state: "NJ", postalCode: "07040", gateCode: null, accessNotes: "Side door. Dog is in the yard until noon." },
  { id: "prop_naomi", organizationId: ORG, brandId: GPPS, customerId: "cust_naomi", parentId: null, kind: "residence", label: "Condo", street: "512 Garden Street", city: "Hoboken", state: "NJ", postalCode: "07030", gateCode: "4412", accessNotes: "Lobby buzzer 512. Super is Luis. Service elevator until 3 PM." },
  { id: "prop_robert", organizationId: ORG, brandId: GPPS, customerId: "cust_robert", parentId: null, kind: "residence", label: "Home", street: "90 Scotland Road", city: "South Orange", state: "NJ", postalCode: "07079", gateCode: null, accessNotes: "Paint cans stay in the garage. Floor protection is already down." },
  { id: "prop_david", organizationId: ORG, brandId: GPPS, customerId: "cust_david", parentId: null, kind: "residence", label: "Home", street: "22 Elm Street", city: "Westfield", state: "NJ", postalCode: "07090", gateCode: null, accessNotes: "Living room and hall were painted in October." },
  { id: "prop_lena_home", organizationId: ORG, brandId: GPPS, customerId: "cust_lena", parentId: null, kind: "residence", label: "Home", street: "14 Prospect Place", city: "South Orange", state: "NJ", postalCode: "07079", gateCode: null, accessNotes: "Front door. Guest bedroom was the November touch-up." },
  { id: "prop_lena_rental", organizationId: ORG, brandId: GPPS, customerId: "cust_lena", parentId: null, kind: "residence", label: "Bloomfield rental", street: "88 Broad Street", city: "Bloomfield", state: "NJ", postalCode: "07003", gateCode: "2290", accessNotes: "Lockbox on the porch rail. Tenants are out through December." },
  { id: "prop_anita", organizationId: ORG, brandId: GPPS, customerId: "cust_anita", parentId: null, kind: "residence", label: "Home", street: "6 Park Avenue", city: "Bloomfield", state: "NJ", postalCode: "07003", gateCode: null, accessNotes: "Kitchen faucet. Paid October 30." },
  { id: "prop_bennett", organizationId: ORG, brandId: GPPS, customerId: "cust_bennett", parentId: null, kind: "residence", label: "Home", street: "40 South Mountain Avenue", city: "Montclair", state: "NJ", postalCode: "07042", gateCode: null, accessNotes: "Storm door is the side entrance off the driveway." },
  { id: "prop_jill", organizationId: ORG, brandId: GPPS, customerId: "cust_jill", parentId: null, kind: "residence", label: "Home", street: "7 Claremont Avenue", city: "Montclair", state: "NJ", postalCode: "07042", gateCode: null, accessNotes: "Cancelled. Roof work was referred out." },
  { id: "prop_harbor", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", parentId: null, kind: "complex", label: "Harborview Court", street: "400 Marin Boulevard", city: "Jersey City", state: "NJ", postalCode: "07302", gateCode: "1947#", accessNotes: "Visitor lot on Marin. Check in with the desk if the gate arm is down." },
  { id: "prop_harbor_a", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", parentId: "prop_harbor", kind: "building", label: "Tower A", street: "400 Marin Boulevard", city: "Jersey City", state: "NJ", postalCode: "07302", gateCode: "1947#", accessNotes: "Residential tower. Service elevator on the loading side." },
  { id: "prop_harbor_b", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", parentId: "prop_harbor", kind: "building", label: "Tower B", street: "410 Marin Boulevard", city: "Jersey City", state: "NJ", postalCode: "07302", gateCode: "1947#", accessNotes: "Tower B shares the garage with Tower A." },
  { id: "prop_unit_4b", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", parentId: "prop_harbor_a", kind: "unit", label: "Unit 4B", street: "400 Marin Boulevard", city: "Jersey City", state: "NJ", postalCode: "07302", gateCode: "0831", accessNotes: "Vacant make-ready. Lockbox is on the kitchen cabinet." },
  { id: "prop_unit_9c", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", parentId: "prop_harbor_a", kind: "unit", label: "Unit 9C", street: "400 Marin Boulevard", city: "Jersey City", state: "NJ", postalCode: "07302", gateCode: null, accessNotes: "Occupied. Call Dana before knocking. Leak is under the kitchen sink." },
  { id: "prop_unit_2a", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", parentId: "prop_harbor_b", kind: "unit", label: "Unit 2A", street: "410 Marin Boulevard", city: "Jersey City", state: "NJ", postalCode: "07302", gateCode: null, accessNotes: "No open work. Last turnover was August." },
  { id: "prop_meridian", organizationId: ORG, brandId: GPFM, customerId: "cust_meridian", parentId: null, kind: "complex", label: "The Meridian", street: "2100 Linwood Avenue", city: "Fort Lee", state: "NJ", postalCode: "07024", gateCode: "2208", accessNotes: "Loading dock faces Linwood. Ask engineering before the penthouse mechanical room." },
  { id: "prop_meridian_n", organizationId: ORG, brandId: GPFM, customerId: "cust_meridian", parentId: "prop_meridian", kind: "building", label: "North wing", street: "2100 Linwood Avenue", city: "Fort Lee", state: "NJ", postalCode: "07024", gateCode: "2208", accessNotes: "Filters live in the north mechanical closet." },
  { id: "prop_unit_12f", organizationId: ORG, brandId: GPFM, customerId: "cust_meridian", parentId: "prop_meridian_n", kind: "unit", label: "Mechanical 12", street: "2100 Linwood Avenue", city: "Fort Lee", state: "NJ", postalCode: "07024", gateCode: "2208", accessNotes: "Not an apartment. Common mechanical room for the north stack." },
];

const jobs: Job[] = [
  { id: "job_priya", organizationId: ORG, brandId: GPPS, customerId: "cust_priya", propertyId: "prop_priya", title: "Closet doors sticking", summary: "Upstairs closet doors drag on the carpet.", internalNotes: "Phone-only lead. Confirm the address before scheduling.", status: "lead", source: "phone", primaryStaffId: null, createdOn: "2026-11-29" },
  { id: "job_marcus", organizationId: ORG, brandId: GPPS, customerId: "cust_marcus", propertyId: "prop_marcus", title: "Rear deck boards", summary: "Replace cupped boards outside the slider and price a railing repair.", internalNotes: "Bottom rail is soft. Do not show cost or margin on the customer link.", status: "estimate", source: "referral", primaryStaffId: "staff_andre", createdOn: "2026-11-20" },
  { id: "job_helen", organizationId: ORG, brandId: GPPS, customerId: "cust_helen", propertyId: "prop_helen", title: "Powder room supply leak", summary: "Shutoff under the powder room sink weeps when the valve is opened.", internalNotes: "Approved. Andre is on site today.", status: "in_progress", source: "phone", primaryStaffId: "staff_andre", createdOn: "2026-11-24" },
  { id: "job_naomi", organizationId: ORG, brandId: GPPS, customerId: "cust_naomi", propertyId: "prop_naomi", title: "Soft-close cabinet hinges", summary: "Three kitchen doors slam. Swap hinges and adjust.", internalNotes: "Deposit posted on INV-0000438. Balance due after the visit.", status: "scheduled", source: "repeat", primaryStaffId: "staff_andre", createdOn: "2026-11-18" },
  { id: "job_robert", organizationId: ORG, brandId: GPPS, customerId: "cust_robert", propertyId: "prop_robert", title: "Hall and stair paint", summary: "Repaint the hall, stair stringer, and landing.", internalNotes: "Sofia is on the second coat today.", status: "in_progress", source: "repeat", primaryStaffId: "staff_sofia", createdOn: "2026-11-12" },
  { id: "job_david", organizationId: ORG, brandId: GPPS, customerId: "cust_david", propertyId: "prop_david", title: "Living room and hall paint", summary: "Paint completed in October. Invoice is still open.", internalNotes: "Phone only. Overdue since November 15.", status: "complete", source: "canvass", primaryStaffId: "staff_sofia", createdOn: "2026-10-18" },
  { id: "job_lena_rental", organizationId: ORG, brandId: GPPS, customerId: "cust_lena", propertyId: "prop_lena_rental", title: "Rental bathroom refresh", summary: "Vanity, paint, and hardware at the Bloomfield rental.", internalNotes: "Paid November 8.", status: "complete", source: "repeat", primaryStaffId: "staff_andre", createdOn: "2026-10-02" },
  { id: "job_lena_home", organizationId: ORG, brandId: GPPS, customerId: "cust_lena", propertyId: "prop_lena_home", title: "Guest room touch-up", summary: "Walls and trim in the guest room.", internalNotes: "Paid November 18.", status: "complete", source: "repeat", primaryStaffId: "staff_sofia", createdOn: "2026-11-04" },
  { id: "job_anita", organizationId: ORG, brandId: GPPS, customerId: "cust_anita", propertyId: "prop_anita", title: "Kitchen faucet supply", summary: "Replaced the kitchen supply stops.", internalNotes: "Paid October 30. Kept so the invoice sequence stays continuous.", status: "complete", source: "phone", primaryStaffId: "staff_andre", createdOn: "2026-10-20" },
  { id: "job_bennett", organizationId: ORG, brandId: GPPS, customerId: "cust_bennett", propertyId: "prop_bennett", title: "Storm door closer", summary: "Closer is slammed shut. Replace and adjust.", internalNotes: "Approved. Sofia this afternoon.", status: "scheduled", source: "phone", primaryStaffId: "staff_sofia", createdOn: "2026-11-22" },
  { id: "job_jill", organizationId: ORG, brandId: GPPS, customerId: "cust_jill", propertyId: "prop_jill", title: "Ceiling stain after rain", summary: "Active roof leak. Outside handyman scope.", internalNotes: "Cancelled and referred to a roofer. No charge.", status: "cancelled", source: "phone", primaryStaffId: "staff_philos", createdOn: "2026-11-08" },
  { id: "job_h4b", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", propertyId: "prop_unit_4b", title: "Unit 4B make-ready", summary: "Vacant turnover: patch, paint touch, filter, and punch list.", internalNotes: "Association is the customer. Malik this morning.", status: "scheduled", source: "manager", primaryStaffId: "staff_malik", createdOn: "2026-11-21" },
  { id: "job_h9c", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", propertyId: "prop_unit_9c", title: "Unit 9C kitchen leak", summary: "Occupied unit. Supply leak reported by the resident.", internalNotes: "Approved. Visit is tomorrow. Call Dana first.", status: "scheduled", source: "manager", primaryStaffId: "staff_malik", createdOn: "2026-11-26" },
  { id: "job_hcommon", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", propertyId: "prop_harbor", title: "Lobby corridor paint", summary: "Price a repaint of the Tower A lobby corridor.", internalNotes: "Draft estimate. Walkthrough Thursday.", status: "estimate", source: "manager", primaryStaffId: "staff_malik", createdOn: "2026-11-27" },
  { id: "job_4b_aug", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", propertyId: "prop_unit_4b", title: "August filter and paint touch", summary: "Prior turnover on 4B, closed in August.", internalNotes: "History only, so the unit page has a previous visit.", status: "complete", source: "manager", primaryStaffId: "staff_malik", createdOn: "2026-08-04" },
  { id: "job_meridian", organizationId: ORG, brandId: GPFM, customerId: "cust_meridian", propertyId: "prop_unit_12f", title: "North stack filters and lamps", summary: "Quarterly filter change and common-area lamps.", internalNotes: "Approved on the contract rate. Malik this afternoon.", status: "scheduled", source: "repeat", primaryStaffId: "staff_malik", createdOn: "2026-11-15" },
  { id: "job_g012", organizationId: ORG, brandId: GPFM, customerId: "cust_harbor", propertyId: "prop_harbor", title: "October common-area filters", summary: "Garage and lobby filters.", internalNotes: "Paid November 4.", status: "complete", source: "repeat", primaryStaffId: "staff_malik", createdOn: "2026-10-20" },
  { id: "job_g013", organizationId: ORG, brandId: GPFM, customerId: "cust_meridian", propertyId: "prop_meridian", title: "November lamp and filter round", summary: "Earlier November round, already paid.", internalNotes: "Paid November 12.", status: "complete", source: "repeat", primaryStaffId: "staff_malik", createdOn: "2026-11-02" },
];

const estimates: Estimate[] = [
  est("est_bennett", "job_bennett", GPPS, "EST-0001063", "approved", "tok_est_1063", "opt_bennett", "2026-11-22", "Storm door closer and adjustment."),
  est("est_lena_rental", "job_lena_rental", GPPS, "EST-0001064", "approved", "tok_est_1064", "opt_lena_rental", "2026-10-04", "Bathroom refresh at the rental."),
  est("est_anita", "job_anita", GPPS, "EST-0001065", "approved", "tok_est_1065", "opt_anita", "2026-10-22", "Kitchen supply stops."),
  est("est_david", "job_david", GPPS, "EST-0001066", "approved", "tok_est_1066", "opt_david", "2026-10-20", "Living room and hall."),
  est("est_lena_home", "job_lena_home", GPPS, "EST-0001067", "approved", "tok_est_1067", "opt_lena_home", "2026-11-06", "Guest room walls and trim."),
  est("est_robert", "job_robert", GPPS, "EST-0001068", "approved", "tok_est_1068", "opt_robert", "2026-11-14", "Hall, stringer, and landing."),
  est("est_helen", "job_helen", GPPS, "EST-0001069", "approved", "tok_est_1069", "opt_helen", "2026-11-25", "Powder room supply refresh."),
  est("est_naomi", "job_naomi", GPPS, "EST-0001070", "approved", "tok_est_1070", "opt_naomi", "2026-11-26", "Three soft-close hinges."),
  est("est_marcus", "job_marcus", GPPS, "EST-0001071", "sent", "tok_est_1071", "opt_better", "2026-11-28", "Good, better, and best for the rear deck. Better is the recommendation."),
  est("est_h4b", "job_h4b", GPFM, "GPFM-EST-000040", "approved", "tok_gest_040", "opt_h4b", "2026-11-21", "Make-ready for vacant 4B."),
  est("est_h9c", "job_h9c", GPFM, "GPFM-EST-000038", "approved", "tok_gest_038", "opt_h9c", "2026-11-26", "Occupied kitchen leak."),
  est("est_hcommon", "job_hcommon", GPFM, "GPFM-EST-000041", "draft", "tok_gest_041", "opt_hcommon", "2026-11-27", "Lobby corridor, draft until the walkthrough."),
  est("est_meridian", "job_meridian", GPFM, "GPFM-EST-000039", "approved", "tok_gest_039", "opt_meridian", "2026-11-15", "Quarterly north stack."),
  est("est_g012", "job_g012", GPFM, "GPFM-EST-000036", "approved", "tok_gest_036", "opt_g012", "2026-10-20", "October filters."),
  est("est_g013", "job_g013", GPFM, "GPFM-EST-000037", "approved", "tok_gest_037", "opt_g013", "2026-11-02", "November lamps and filters."),
  est("est_4b_aug", "job_4b_aug", GPFM, "GPFM-EST-000028", "approved", "tok_gest_028", "opt_4b_aug", "2026-08-04", "August touch on 4B."),
];

function est(
  id: string,
  jobId: string,
  brandId: string,
  number: string,
  status: Estimate["status"],
  shareToken: string,
  selectedOptionId: string,
  createdOn: string,
  customerNote: string,
): Estimate {
  return {
    id,
    jobId,
    brandId,
    number,
    status,
    taxRate: TAX,
    shareToken,
    customerNote,
    internalNote: "Cost and margin stay on the office copy.",
    validUntil: "2026-12-31",
    selectedOptionId,
    createdOn,
  };
}

const estimateOptions: EstimateOption[] = [
  opt("opt_bennett", "est_bennett", "standard", "Storm door closer", "Replace the closer and set the sweep.", true, 0),
  opt("opt_lena_rental", "est_lena_rental", "standard", "Bathroom refresh", "Labor, paint, and consumables.", true, 0),
  opt("opt_anita", "est_anita", "standard", "Supply stops", "Diagnostic and carpenter time.", true, 0),
  opt("opt_david", "est_david", "standard", "Rooms and hall", "Paint, gallons, and caulk.", true, 0),
  opt("opt_lena_home", "est_lena_home", "standard", "Guest room", "Walls and trim.", true, 0),
  opt("opt_robert", "est_robert", "standard", "Hall and stairs", "Two coats on the hall and stair.", true, 0),
  opt("opt_helen", "est_helen", "standard", "Supply refresh", "Stop, lines, and carpenter time.", true, 0),
  opt("opt_naomi", "est_naomi", "standard", "Soft-close hinges", "Three pairs and adjustment.", true, 0),
  opt("opt_good", "est_marcus", "good", "Good · pressure-treated", "Replace the cupped boards with PT lumber.", false, 0),
  opt("opt_better", "est_marcus", "better", "Better · composite", "Composite boards and hidden fasteners.", true, 1),
  opt("opt_best", "est_marcus", "best", "Best · composite and rail", "Composite boards plus the soft rail.", false, 2),
  opt("opt_h4b", "est_h4b", "standard", "Make-ready", "Patch, paint, and filter.", true, 0),
  opt("opt_h9c", "est_h9c", "standard", "Kitchen leak", "Diagnose, patch, and a spare filter.", true, 0),
  opt("opt_hcommon", "est_hcommon", "standard", "Lobby corridor", "Draft labor and paint.", true, 0),
  opt("opt_meridian", "est_meridian", "standard", "Quarterly round", "Filters and lamps.", true, 0),
  opt("opt_g012", "est_g012", "standard", "October filters", "Garage and lobby.", true, 0),
  opt("opt_g013", "est_g013", "standard", "Lamp round", "Lamps and filters.", true, 0),
  opt("opt_4b_aug", "est_4b_aug", "standard", "August touch", "Short visit.", true, 0),
];

function opt(
  id: string,
  estimateId: string,
  tier: EstimateOption["tier"],
  title: string,
  summary: string,
  recommended: boolean,
  sort: number,
): EstimateOption {
  return { id, estimateId, tier, title, summary, recommended, sort };
}

const estimateLines: EstimateLine[] = [
  line("l_ben_1", "opt_bennett", "labor", "Carpenter", 1, "hr", 3800, 9500, "Remove and reset the closer"),
  line("l_ben_2", "opt_bennett", "part", "Storm door closer", 1, "each", 1400, 4200),
  line("l_lr_1", "opt_lena_rental", "labor", "Carpenter", 16, "hr", 3800, 9500),
  line("l_lr_2", "opt_lena_rental", "labor", "Helper", 8, "hr", 2200, 5500),
  line("l_lr_3", "opt_lena_rental", "material", "Interior paint", 4, "gallon", 3800, 6800),
  line("l_lr_4", "opt_lena_rental", "material", "Consumables", 2, "kit", 400, 1200),
  line("l_an_1", "opt_anita", "labor", "Service call", 1, "hr", 4500, 12500),
  line("l_an_2", "opt_anita", "labor", "Carpenter", 2, "hr", 3800, 9500),
  line("l_dv_1", "opt_david", "labor", "Painter", 6, "hr", 3200, 8500),
  line("l_dv_2", "opt_david", "material", "Interior paint", 3, "gallon", 3800, 6800),
  line("l_dv_3", "opt_david", "material", "Painter's caulk", 2, "tube", 500, 1400),
  line("l_lh_1", "opt_lena_home", "labor", "Painter", 4, "hr", 3200, 8500),
  line("l_lh_2", "opt_lena_home", "material", "Interior paint", 2, "gallon", 3800, 6800),
  line("l_lh_3", "opt_lena_home", "material", "Painter's caulk", 1, "tube", 500, 1400),
  line("l_ro_1", "opt_robert", "labor", "Painter", 8, "hr", 3200, 8500),
  line("l_ro_2", "opt_robert", "material", "Interior paint", 3, "gallon", 3800, 6800),
  line("l_ro_3", "opt_robert", "material", "Painter's caulk", 2, "tube", 500, 1400),
  line("l_he_1", "opt_helen", "labor", "Service call", 1, "hr", 4500, 12500),
  line("l_he_2", "opt_helen", "labor", "Carpenter", 1.5, "hr", 3800, 9500),
  line("l_he_3", "opt_helen", "part", "Supply stop, 1/2 in", 1, "each", 800, 2400),
  line("l_he_4", "opt_helen", "part", "Braided supply line", 2, "each", 600, 1800),
  line("l_na_1", "opt_naomi", "labor", "Carpenter", 2, "hr", 3800, 9500),
  line("l_na_2", "opt_naomi", "part", "Soft-close hinge", 3, "pair", 900, 2800),
  line("l_na_3", "opt_naomi", "material", "Consumables", 1, "kit", 400, 1200),
  line("l_mg_1", "opt_good", "labor", "Carpenter", 6, "hr", 3800, 9500, "Pull and replace cupped boards"),
  line("l_mg_2", "opt_good", "material", "PT deck board, 12 ft", 8, "board", 1100, 2800),
  line("l_mg_3", "opt_good", "material", "Consumables", 1, "kit", 400, 1200),
  line("l_mb_1", "opt_better", "labor", "Carpenter", 7, "hr", 3800, 9500),
  line("l_mb_2", "opt_better", "material", "Composite deck board, 12 ft", 8, "board", 2800, 6200),
  line("l_mb_3", "opt_better", "part", "Hidden fastener pack", 8, "pack", 400, 1400),
  line("l_mb_4", "opt_better", "material", "Consumables", 1, "kit", 400, 1800),
  line("l_mx_1", "opt_best", "labor", "Carpenter", 10, "hr", 3800, 9500),
  line("l_mx_2", "opt_best", "material", "Composite deck board, 12 ft", 8, "board", 2800, 6200),
  line("l_mx_3", "opt_best", "part", "Hidden fastener pack", 8, "pack", 400, 1400),
  line("l_mx_4", "opt_best", "labor", "Painter", 4, "hr", 3200, 8500, "Railing refinish"),
  line("l_mx_5", "opt_best", "material", "Railing refinish kit", 1, "kit", 3100, 8600),
  line("l_mx_6", "opt_best", "material", "Consumables", 1, "kit", 400, 1800),
  line("l_4b_1", "opt_h4b", "labor", "Facilities technician", 6, "hr", 4200, 11000),
  line("l_4b_2", "opt_h4b", "labor", "Unit-turn painter", 3, "hr", 3200, 8000),
  line("l_4b_3", "opt_h4b", "part", "HVAC filter", 1, "each", 700, 1800),
  line("l_4b_4", "opt_h4b", "material", "Drywall patch kit", 1, "kit", 800, 2400),
  line("l_9c_1", "opt_h9c", "labor", "Facilities technician", 3, "hr", 4200, 11000),
  line("l_9c_2", "opt_h9c", "material", "Drywall patch kit", 1, "kit", 800, 2400),
  line("l_9c_3", "opt_h9c", "part", "HVAC filter", 1, "each", 700, 1800),
  line("l_hc_1", "opt_hcommon", "labor", "Facilities technician", 8, "hr", 4200, 11000),
  line("l_hc_2", "opt_hcommon", "material", "Interior paint", 6, "gallon", 3800, 6800),
  line("l_me_1", "opt_meridian", "labor", "Facilities technician", 3, "hr", 4200, 11000),
  line("l_me_2", "opt_meridian", "part", "HVAC filter", 12, "each", 700, 1800),
  line("l_me_3", "opt_meridian", "part", "Common-area lamp", 8, "each", 700, 2200),
  line("l_12_1", "opt_g012", "labor", "Facilities technician", 5, "hr", 4200, 11000),
  line("l_12_2", "opt_g012", "part", "HVAC filter", 8, "each", 700, 1800),
  line("l_13_1", "opt_g013", "labor", "Facilities technician", 4, "hr", 4200, 11000),
  line("l_13_2", "opt_g013", "part", "Common-area lamp", 10, "each", 700, 2200),
  line("l_13_3", "opt_g013", "part", "HVAC filter", 6, "each", 700, 1800),
  line("l_aug_1", "opt_4b_aug", "labor", "Facilities technician", 2, "hr", 4200, 11000),
  line("l_aug_2", "opt_4b_aug", "part", "HVAC filter", 1, "each", 700, 1800),
];

const invoices: Invoice[] = [
  inv("inv_david", "job_david", GPPS, "est_david", "INV-0000434", "open", "2026-10-28", "2026-11-15", "tok_inv_0434", "tok_pay_0434", "October paint. Balance is past due."),
  inv("inv_anita", "job_anita", GPPS, "est_anita", "INV-0000435", "paid", "2026-10-30", "2026-11-06", "tok_inv_0435", "tok_pay_0435", "Paid in full."),
  inv("inv_lena_rental", "job_lena_rental", GPPS, "est_lena_rental", "INV-0000436", "paid", "2026-11-06", "2026-11-13", "tok_inv_0436", "tok_pay_0436", "Rental bathroom."),
  inv("inv_lena_home", "job_lena_home", GPPS, "est_lena_home", "INV-0000437", "paid", "2026-11-16", "2026-11-23", "tok_inv_0437", "tok_pay_0437", "Guest room."),
  inv("inv_naomi", "job_naomi", GPPS, "est_naomi", "INV-0000438", "partial", "2026-11-27", "2026-12-07", "tok_inv_0438", "tok_pay_0438", "Deposit received. Balance due after the visit."),
  inv("inv_g012", "job_g012", GPFM, "est_g012", "GPFM-INV-000012", "paid", "2026-11-04", "2026-11-18", "tok_ginv_012", "tok_gpay_012", "October filters."),
  inv("inv_g013", "job_g013", GPFM, "est_g013", "GPFM-INV-000013", "paid", "2026-11-12", "2026-11-26", "tok_ginv_013", "tok_gpay_013", "Lamp and filter round."),
];

function inv(
  id: string,
  jobId: string,
  brandId: string,
  estimateId: string,
  number: string,
  status: Invoice["status"],
  issuedOn: string,
  dueOn: string,
  shareToken: string,
  payToken: string,
  customerNote: string,
): Invoice {
  return {
    id,
    jobId,
    brandId,
    estimateId,
    number,
    status,
    issuedOn,
    dueOn,
    taxRate: TAX,
    shareToken,
    payToken,
    customerNote,
  };
}

const invoiceOption: Record<string, string> = {
  inv_david: "opt_david",
  inv_anita: "opt_anita",
  inv_lena_rental: "opt_lena_rental",
  inv_lena_home: "opt_lena_home",
  inv_naomi: "opt_naomi",
  inv_g012: "opt_g012",
  inv_g013: "opt_g013",
};

const invoiceLines: InvoiceLine[] = Object.entries(invoiceOption).flatMap(([invoiceId, optionId]) =>
  estimateLines
    .filter((row) => row.optionId === optionId)
    .map((row) => ({
      id: `il_${row.id}`,
      invoiceId,
      kind: row.kind,
      name: row.name,
      description: row.description,
      qty: row.qty,
      unit: row.unit,
      unitCostCents: row.unitCostCents,
      unitPriceCents: row.unitPriceCents,
      taxable: row.taxable,
    })),
);

const payments: Payment[] = [
  pay("pay_anita", "inv_anita", 33587, "card", "2026-10-30", "Paid in full"),
  pay("pay_lena_rental", "inv_lena_rental", 240546, "check", "2026-11-08", "Office check", "441"),
  pay("pay_lena_home", "inv_lena_home", 52246, "card", "2026-11-18", "Paid in full"),
  pay("pay_naomi", "inv_naomi", 25000, "card", "2026-11-28", "Deposit"),
  pay("pay_g012", "inv_g012", 73998, "ach", "2026-11-04", "Association ACH"),
  pay("pay_g013", "inv_g013", 81888, "ach", "2026-11-12", "Engineering ACH"),
];

function pay(
  id: string,
  invoiceId: string,
  amountCents: number,
  method: Payment["method"],
  paidOn: string,
  note: string,
  checkNumber?: string,
): Payment {
  return {
    id,
    invoiceId,
    amountCents,
    method,
    status: "succeeded",
    paidOn,
    note,
    checkNumber,
    stripeCheckoutSessionId: method === "card" ? "mock_cs_seed" : null,
  };
}

const visits: Visit[] = [
  { id: "visit_helen", jobId: "job_helen", technicianId: "staff_andre", serviceDate: "2026-11-30", startMinute: 8 * 60, endMinute: 9 * 60 + 30, status: "in_progress", arrivalWindowNote: "On site" },
  { id: "visit_naomi", jobId: "job_naomi", technicianId: "staff_andre", serviceDate: "2026-11-30", startMinute: 10 * 60 + 30, endMinute: 12 * 60, status: "scheduled", arrivalWindowNote: "Late morning" },
  { id: "visit_robert", jobId: "job_robert", technicianId: "staff_sofia", serviceDate: "2026-11-30", startMinute: 9 * 60, endMinute: 12 * 60 + 30, status: "in_progress", arrivalWindowNote: "Second coat" },
  { id: "visit_bennett", jobId: "job_bennett", technicianId: "staff_sofia", serviceDate: "2026-11-30", startMinute: 13 * 60 + 30, endMinute: 15 * 60, status: "scheduled", arrivalWindowNote: "After lunch" },
  { id: "visit_h4b", jobId: "job_h4b", technicianId: "staff_malik", serviceDate: "2026-11-30", startMinute: 8 * 60 + 30, endMinute: 11 * 60 + 30, status: "scheduled", arrivalWindowNote: "Make-ready" },
  { id: "visit_meridian", jobId: "job_meridian", technicianId: "staff_malik", serviceDate: "2026-11-30", startMinute: 12 * 60 + 30, endMinute: 14 * 60 + 30, status: "scheduled", arrivalWindowNote: "After the unit turn" },
  { id: "visit_h9c", jobId: "job_h9c", technicianId: "staff_malik", serviceDate: "2026-12-01", startMinute: 9 * 60, endMinute: 11 * 60 + 30, status: "scheduled", arrivalWindowNote: "Call Dana before arrival" },
  { id: "visit_marcus", jobId: "job_marcus", technicianId: "staff_andre", serviceDate: "2026-12-01", startMinute: 13 * 60, endMinute: 14 * 60 + 30, status: "scheduled", arrivalWindowNote: "Review composite samples" },
  { id: "visit_marcus_measure", jobId: "job_marcus", technicianId: "staff_andre", serviceDate: "2026-11-26", startMinute: 14 * 60, endMinute: 15 * 60, status: "complete", arrivalWindowNote: "Measured" },
  { id: "visit_hcommon", jobId: "job_hcommon", technicianId: "staff_malik", serviceDate: "2026-12-03", startMinute: 10 * 60, endMinute: 11 * 60, status: "scheduled", arrivalWindowNote: "Walkthrough" },
];

const checklistTemplates: ChecklistTemplate[] = [
  { id: "tpl_supply", brandId: GPPS, name: "Powder-room supply refresh", jobType: "Plumbing repair", currentVersion: 2 },
  { id: "tpl_paint", brandId: GPPS, name: "Interior repaint", jobType: "Paint", currentVersion: 1 },
  { id: "tpl_turn", brandId: GPFM, name: "Make-ready unit turn", jobType: "Unit turnover", currentVersion: 2 },
];

const checklistTemplateVersions: ChecklistTemplateVersion[] = [
  { id: "tpl_supply_v1", templateId: "tpl_supply", version: 1, createdAt: "2026-11-01T10:00:00-05:00", createdById: "staff_philos", note: "First office standard." },
  { id: "tpl_supply_v2", templateId: "tpl_supply", version: 2, createdAt: "2026-11-20T14:00:00-05:00", createdById: "staff_philos", note: "After photo is required." },
  { id: "tpl_paint_v1", templateId: "tpl_paint", version: 1, createdAt: "2026-10-15T11:00:00-04:00", createdById: "staff_philos", note: "Hall and stair paint." },
  { id: "tpl_turn_v1", templateId: "tpl_turn", version: 1, createdAt: "2026-08-01T09:00:00-04:00", createdById: "staff_philos", note: "Original turnover list." },
  { id: "tpl_turn_v2", templateId: "tpl_turn", version: 2, createdAt: "2026-11-18T09:30:00-05:00", createdById: "staff_philos", note: "HVAC filter called out by name." },
];

function templateItems(versionId: string, rows: Array<[string, boolean, boolean]>): ChecklistTemplateItem[] {
  return rows.map(([label, required, needsPhoto], sort) => ({
    id: `${versionId}_${sort}`,
    versionId,
    label,
    required,
    needsPhoto,
    sort,
  }));
}

const checklistTemplateItems: ChecklistTemplateItem[] = [
  ...templateItems("tpl_supply_v1", [
    ["Water is off at the stop", true, false],
    ["Old supply lines are out", true, false],
    ["New stop and lines are on", true, false],
    ["Water is back and the cabinet is dry", true, false],
  ]),
  ...templateItems("tpl_supply_v2", [
    ["Water is off at the stop", true, false],
    ["Old supply lines are out", true, false],
    ["New stop and lines are on", true, false],
    ["Water is back and the cabinet is dry", true, false],
    ["After photo is in the job", true, true],
  ]),
  ...templateItems("tpl_paint_v1", [
    ["Floors are covered", true, false],
    ["First coat is dry", true, false],
    ["Second coat on the hall", true, false],
    ["Trim is cut in", false, false],
    ["Photos of the landing", true, true],
  ]),
  ...templateItems("tpl_turn_v1", [
    ["Unit is vacant and utilities are on", true, false],
    ["Existing damage photographed", true, true],
    ["Nail holes patched", false, false],
    ["Paint touch on the marked walls", false, false],
    ["Smoke detector tested", true, false],
    ["Lockbox closed", true, false],
  ]),
  ...templateItems("tpl_turn_v2", [
    ["Unit is vacant and utilities are on", true, false],
    ["Existing damage photographed", true, true],
    ["Nail holes patched", false, false],
    ["Paint touch on the marked walls", false, false],
    ["HVAC filter replaced", true, true],
    ["Smoke detector tested", true, false],
    ["Lockbox closed", true, false],
  ]),
];

function jobCopy(
  id: string,
  jobId: string,
  templateId: string,
  templateVersion: number,
  name: string,
  rows: Array<[string, boolean, boolean, boolean]>,
): { list: JobChecklist; items: JobChecklistItem[] } {
  return {
    list: { id, jobId, templateId, templateVersion, name },
    items: rows.map(([label, required, needsPhoto, done], sort) => ({
      id: `${id}_${sort}`,
      checklistId: id,
      label,
      required,
      needsPhoto,
      sort,
      done,
    })),
  };
}

const helenList = jobCopy("jcl_helen", "job_helen", "tpl_supply", 2, "Powder-room supply refresh", [
  ["Water is off at the stop", true, false, true],
  ["Old supply lines are out", true, false, true],
  ["New stop and lines are on", true, false, false],
  ["Water is back and the cabinet is dry", true, false, false],
  ["After photo is in the job", true, true, false],
]);
const naomiList = jobCopy("jcl_naomi", "job_naomi", "tpl_supply", 2, "Powder-room supply refresh", [
  ["Door count matches the estimate", false, false, false],
  ["Hinges swapped", true, false, false],
  ["Doors close without a slam", true, false, false],
  ["After photo", false, true, false],
]);
const robertList = jobCopy("jcl_robert", "job_robert", "tpl_paint", 1, "Interior repaint", [
  ["Floors are covered", true, false, true],
  ["First coat is dry", true, false, false],
  ["Second coat on the hall", true, false, false],
  ["Trim is cut in", false, false, false],
  ["Photos of the landing", true, true, false],
]);
const turnList = jobCopy("jcl_h4b", "job_h4b", "tpl_turn", 2, "Make-ready unit turn", [
  ["Unit is vacant and utilities are on", true, false, false],
  ["Existing damage photographed", true, true, false],
  ["Nail holes patched", false, false, false],
  ["Paint touch on the marked walls", false, false, false],
  ["HVAC filter replaced", true, true, true],
  ["Smoke detector tested", true, false, false],
  ["Lockbox closed", true, false, false],
]);

const jobChecklists: JobChecklist[] = [helenList.list, naomiList.list, robertList.list, turnList.list];
const jobChecklistItems: JobChecklistItem[] = [
  ...helenList.items,
  ...naomiList.items,
  ...robertList.items,
  ...turnList.items,
];

const checklistLogs: ChecklistLog[] = [
  { id: "clog_helen_1", checklistId: "jcl_helen", itemId: "jcl_helen_0", at: "2026-11-30T08:12:00-05:00", actorId: "staff_andre", action: "checked", detail: 'checked "Water is off at the stop"' },
  { id: "clog_helen_2", checklistId: "jcl_helen", itemId: "jcl_helen_1", at: "2026-11-30T08:18:00-05:00", actorId: "staff_andre", action: "checked", detail: 'checked "Old supply lines are out"' },
  { id: "clog_h4b", checklistId: "jcl_h4b", itemId: "jcl_h4b_4", at: "2026-12-01T15:24:00-05:00", actorId: "staff_malik", action: "checked", detail: 'checked "HVAC filter replaced"' },
  { id: "clog_robert", checklistId: "jcl_robert", itemId: "jcl_robert_0", at: "2026-11-30T09:10:00-05:00", actorId: "staff_sofia", action: "checked", detail: 'checked "Floors are covered"' },
];

const trash: TrashEntry[] = [
  {
    id: "trash_caulk",
    kind: "estimate_line",
    label: "Painter's caulk",
    sizeCents: 1400,
    deletedAt: "2026-11-30T16:05:00-05:00",
    deletedById: "staff_philos",
    snapshot: {
      id: "line_trashed_caulk",
      optionId: "opt_david",
      priceBookItemId: null,
      assemblyId: null,
      kind: "material",
      name: "Painter's caulk",
      description: "Extra tube, removed from the office copy",
      qty: 1,
      unit: "tube",
      unitCostCents: 500,
      unitPriceCents: 1400,
      taxable: true,
    },
  },
];

const photos: Photo[] = [
  { id: "photo_helen", jobId: "job_helen", visitId: "visit_helen", kind: "before", caption: "Supply stop under the powder-room sink", tone: "amber", takenAt: "2026-11-30T08:20:00-05:00" },
  { id: "photo_marcus_boards", jobId: "job_marcus", visitId: "visit_marcus_measure", kind: "before", caption: "Cupped boards outside the slider", tone: "stone", takenAt: "2026-11-26T14:10:00-05:00" },
  { id: "photo_marcus_rail", jobId: "job_marcus", visitId: "visit_marcus_measure", kind: "before", caption: "Soft bottom rail near the house wall", tone: "teal", takenAt: "2026-11-26T14:16:00-05:00" },
];

const jobEvents: JobEvent[] = [
  ev("e1", "job_priya", "2026-11-29T16:40:00-05:00", "lead", "Phone lead", "Priya called about closet doors. No email. Address is 26 Valley Road, still to confirm on site.", "visit"),
  ev("e2", "job_marcus", "2026-11-20T09:05:00-05:00", "lead", "Referral from a neighbor", "Deck boards cupping outside the slider."),
  ev("e3", "job_marcus", "2026-11-26T15:05:00-05:00", "visit", "Site measure", "Andre measured eight boards and flagged the soft bottom rail.", "visit", "visit_marcus_measure"),
  ev("e4", "job_marcus", "2026-11-26T15:10:00-05:00", "photo", "Before photos", "Boards and the bottom rail.", "photo", "photo_marcus_boards"),
  ev("e5", "job_marcus", "2026-11-28T11:00:00-05:00", "estimate", "Estimate sent", "EST-0001071 with good, better, and best. Better is recommended.", "estimate", "est_marcus"),
  ev("e6", "job_helen", "2026-11-24T18:12:00-05:00", "lead", "After-hours call", "Helen has a weeping supply stop. Phone only.", ),
  ev("e7", "job_helen", "2026-11-25T10:30:00-05:00", "estimate", "Estimate approved", "EST-0001069 supply refresh.", "estimate", "est_helen"),
  ev("e8", "job_helen", "2026-11-30T07:40:00-05:00", "status", "Scheduled for today", "Andre, 8:00–9:30 AM."),
  ev("e9", "job_helen", "2026-11-30T08:05:00-05:00", "status", "Arrived", "Side door. Dog was already inside."),
  ev("e10", "job_helen", "2026-11-30T08:20:00-05:00", "photo", "Before photo", "Supply stop under the sink.", "photo", "photo_helen"),
  ev("e11", "job_naomi", "2026-11-26T13:00:00-05:00", "estimate", "Estimate approved", "EST-0001070.", "estimate", "est_naomi"),
  ev("e12", "job_naomi", "2026-11-27T09:00:00-05:00", "invoice", "Invoice issued", "INV-0000438. Deposit requested.", "invoice", "inv_naomi"),
  ev("e13", "job_naomi", "2026-11-28T15:12:00-05:00", "payment", "Deposit posted", "$250.00 card payment. Balance remains.", "invoice", "inv_naomi"),
  ev("e14", "job_david", "2026-10-28T16:00:00-05:00", "invoice", "Invoice issued", "INV-0000434 due November 15.", "invoice", "inv_david"),
  ev("e15", "job_david", "2026-11-16T09:00:00-05:00", "note", "Past due", "No email on file. Reminder is a phone call."),
  ev("e16", "job_jill", "2026-11-08T11:20:00-05:00", "lead", "Ceiling stain", "Active drip after rain."),
  ev("e17", "job_jill", "2026-11-09T14:00:00-05:00", "status", "Cancelled", "Referred to a roofer. No estimate issued."),
  ev("e18", "job_h4b", "2026-11-21T10:00:00-05:00", "estimate", "Make-ready approved", "GPFM-EST-000040. Association billing.", "estimate", "est_h4b"),
  ev("e19", "job_4b_aug", "2026-08-12T15:00:00-05:00", "status", "Turnover closed", "Filter and paint touch completed."),
  ev("e20", "job_hcommon", "2026-11-27T16:30:00-05:00", "estimate", "Draft started", "GPFM-EST-000041 is still internal.", "estimate", "est_hcommon"),
  ev("e21", "job_robert", "2026-11-30T09:05:00-05:00", "status", "In progress", "Sofia started the second coat."),
  ev("e22", "job_lena_home", "2026-11-18T12:00:00-05:00", "payment", "Paid", "INV-0000437 paid in full.", "invoice", "inv_lena_home"),
  ev("e23", "job_lena_rental", "2026-11-08T12:00:00-05:00", "payment", "Paid", "INV-0000436 paid by check.", "invoice", "inv_lena_rental"),
];

const priceBook: PriceBookItem[] = [
  pb("pb_diag", GPPS, "GP-DIAG", "Service call", "labor", "Trip", "hr", 4500, 12500),
  pb("pb_carp", GPPS, "GP-CARP", "Carpenter", "labor", "Labor", "hr", 3800, 9500),
  pb("pb_paint", GPPS, "GP-PAINT", "Painter", "labor", "Labor", "hr", 3200, 8500),
  pb("pb_helper", GPPS, "GP-HELP", "Helper", "labor", "Labor", "hr", 2200, 5500),
  pb("pb_stop", GPPS, "GP-STOP", "Supply stop, 1/2 in", "part", "Plumbing", "each", 800, 2400),
  pb("pb_line", GPPS, "GP-LINE", "Braided supply line", "part", "Plumbing", "each", 600, 1800),
  pb("pb_hinge", GPPS, "GP-HINGE", "Soft-close hinge", "part", "Hardware", "pair", 900, 2800),
  pb("pb_closer", GPPS, "GP-CLOSE", "Storm door closer", "part", "Hardware", "each", 1400, 4200),
  pb("pb_fastener", GPPS, "GP-FAST", "Hidden fastener pack", "part", "Deck", "pack", 400, 1400),
  pb("pb_pt", GPPS, "GP-PT", "PT deck board, 12 ft", "material", "Deck", "board", 1100, 2800),
  pb("pb_comp", GPPS, "GP-COMP", "Composite deck board, 12 ft", "material", "Deck", "board", 2800, 6200),
  pb("pb_gallon", GPPS, "GP-GAL", "Interior paint", "material", "Paint", "gallon", 3800, 6800),
  pb("pb_caulk", GPPS, "GP-CAULK", "Painter's caulk", "material", "Paint", "tube", 500, 1400),
  pb("pb_consumable", GPPS, "GP-CONS", "Consumables", "material", "Shop", "kit", 400, 1200),
  pb("pb_rail", GPPS, "GP-RAIL", "Railing refinish kit", "material", "Deck", "kit", 3100, 8600),
  pb("pb_ftech", GPFM, "FM-TECH", "Facilities technician", "labor", "Labor", "hr", 4200, 11000),
  pb("pb_upaint", GPFM, "FM-PAINT", "Unit-turn painter", "labor", "Labor", "hr", 3200, 8000),
  pb("pb_filter", GPFM, "FM-FILT", "HVAC filter", "part", "Mechanical", "each", 700, 1800),
  pb("pb_lamp", GPFM, "FM-LAMP", "Common-area lamp", "part", "Lighting", "each", 700, 2200),
  pb("pb_patch", GPFM, "FM-PATCH", "Drywall patch kit", "material", "Walls", "kit", 800, 2400),
  pb("pb_ggal", GPFM, "FM-GAL", "Interior paint", "material", "Paint", "gallon", 3800, 6800),
];

function pb(
  id: string,
  brandId: string,
  sku: string,
  name: string,
  kind: PriceBookItem["kind"],
  category: string,
  unit: string,
  unitCostCents: number,
  unitPriceCents: number,
): PriceBookItem {
  return { id, brandId, sku, name, kind, category, unit, unitCostCents, unitPriceCents, taxable: true, active: true };
}

const assemblies: Assembly[] = [
  {
    id: "asm_supply",
    brandId: GPPS,
    name: "Powder-room supply refresh",
    description: "Service call, a new stop, two braided lines, and carpenter time.",
    items: [
      { priceBookItemId: "pb_diag", qty: 1 },
      { priceBookItemId: "pb_stop", qty: 1 },
      { priceBookItemId: "pb_line", qty: 2 },
      { priceBookItemId: "pb_carp", qty: 1.5 },
    ],
  },
  {
    id: "asm_deck",
    brandId: GPPS,
    name: "Composite board package",
    description: "Eight composite boards, hidden fasteners, and seven carpenter hours.",
    items: [
      { priceBookItemId: "pb_carp", qty: 7 },
      { priceBookItemId: "pb_comp", qty: 8 },
      { priceBookItemId: "pb_fastener", qty: 8 },
      { priceBookItemId: "pb_consumable", qty: 1 },
    ],
  },
  {
    id: "asm_turn",
    brandId: GPFM,
    name: "Make-ready unit turn",
    description: "Technician time, paint labor, a filter, and a patch kit.",
    items: [
      { priceBookItemId: "pb_ftech", qty: 6 },
      { priceBookItemId: "pb_upaint", qty: 3 },
      { priceBookItemId: "pb_filter", qty: 1 },
      { priceBookItemId: "pb_patch", qty: 1 },
    ],
  },
];

const reminderIds = invoices.map((invoice) => invoice.id);
const reminders: ReminderRule[] = reminderIds.flatMap((invoiceId) => [
  { id: `${invoiceId}_before`, invoiceId, label: "3 days before the due date", offsetDays: -3, channel: "email", enabled: true },
  { id: `${invoiceId}_due`, invoiceId, label: "On the due date", offsetDays: 0, channel: "sms", enabled: true },
  { id: `${invoiceId}_after`, invoiceId, label: "7 days after the due date", offsetDays: 7, channel: "sms", enabled: invoiceId === "inv_david" || invoiceId === "inv_naomi" },
]);

export const seed: Database = {
  organization: { id: ORG, name: "Great Precision", slug: "great-precision" },
  brands: [
    {
      id: GPPS,
      organizationId: ORG,
      code: "gpps",
      legalName: "Great Precision Property Services",
      shortName: "GPPS",
      trade: "Handyman and property services",
      phone: "9735550148",
      email: "office@greatprecision.example",
      street: "100 Precision Way",
      city: "Montclair",
      state: "NJ",
      postalCode: "07042",
      shopCity: "Montclair",
      estimatePrefix: "EST-",
      invoicePrefix: "INV-",
      numberWidth: 7,
      nextEstimateNumber: 1072,
      nextInvoiceNumber: 439,
      taxRate: TAX,
      taxLabel: "NJ sales tax",
      accentNote: "Residential and light commercial, North Jersey.",
    },
    {
      id: GPFM,
      organizationId: ORG,
      code: "gpfm",
      legalName: "Great Precision Facilities Management",
      shortName: "GPFM",
      trade: "Multi-unit facilities",
      phone: "2015550194",
      email: "facilities@greatprecision.example",
      street: "88 Hudson Street",
      city: "Jersey City",
      state: "NJ",
      postalCode: "07302",
      shopCity: "Jersey City",
      estimatePrefix: "GPFM-EST-",
      invoicePrefix: "GPFM-INV-",
      numberWidth: 6,
      nextEstimateNumber: 42,
      nextInvoiceNumber: 14,
      taxRate: TAX,
      taxLabel: "NJ sales tax",
      accentNote: "Associations and multi-unit buildings. Separate document numbers.",
    },
  ],
  staff,
  customers,
  properties,
  jobs,
  jobEvents,
  priceBook,
  assemblies,
  estimates,
  estimateOptions,
  estimateLines,
  aiProposals: [],
  visits,
  checklist: [],
  checklistTemplates,
  checklistTemplateVersions,
  checklistTemplateItems,
  jobChecklists,
  jobChecklistItems,
  checklistLogs,
  trash,
  settings: { largeDeleteThresholdCents: 25000 },
  photos,
  signatures: [],
  invoices,
  invoiceLines,
  payments,
  reminders,
};

export const SEEDED_CUSTOMER_IDS = customers.map((row) => row.id);
export const SEEDED_PROPERTY_IDS = properties.map((row) => row.id);
export const SEEDED_JOB_IDS = jobs.map((row) => row.id);
export const SEEDED_ESTIMATE_IDS = estimates.map((row) => row.id);
export const SEEDED_INVOICE_IDS = invoices.map((row) => row.id);
