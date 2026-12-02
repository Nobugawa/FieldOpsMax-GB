-- Not applied. Tenant terminology for a later Postgres migration.
-- Missing keys fall back to the application defaults in src/lib/terminology.ts.

create table tenant_settings (
  organization_id text primary key references organizations (id),
  terminology jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Example shape:
-- {
--   "terms": {
--     "job": { "singular": "Work Order", "plural": "Work Orders" },
--     "money": { "singular": "Invoices", "plural": "Invoices" },
--     "invoice": { "singular": "Invoice", "plural": "Invoices" },
--     "estimate": { "singular": "Estimate", "plural": "Estimates" },
--     "customer": { "singular": "Client", "plural": "Clients" },
--     "technician": { "singular": "Tech", "plural": "Techs" },
--     "priceBook": { "singular": "Price list", "plural": "Price lists" },
--     "checklist": { "singular": "Punch list", "plural": "Punch lists" },
--     "property": { "singular": "Site", "plural": "Sites" }
--   },
--   "prefixes": { "job": "WO-", "estimate": "EST-", "invoice": "INV-" }
-- }

comment on column tenant_settings.terminology is
  'Per-tenant labels and document prefixes. A later user_settings.terminology jsonb can override keys for one person.';
