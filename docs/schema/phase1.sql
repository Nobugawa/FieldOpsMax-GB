-- Field Ops Max phase 1
-- Contract for src/lib/data/types.ts. The prototype keeps this shape in memory.
-- A later Supabase migration can start from this file.
-- Every tenant table carries organization_id. Brand-scoped documents also carry brand_id.
-- Money is integer cents. tax_rate is a fraction (0.06625 = NJ 6.625%).
-- Office dates are date. Visit clocks are minutes from local midnight (America/New_York).

create table organizations (
  id text primary key,
  name text not null,
  slug text not null unique
);

create table brands (
  id text primary key,
  organization_id text not null references organizations (id),
  code text not null,
  legal_name text not null,
  short_name text not null,
  trade text not null,
  phone text not null,
  email text not null,
  street text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  shop_city text not null,
  estimate_prefix text not null,
  invoice_prefix text not null,
  number_width int not null,
  next_estimate_number int not null,
  next_invoice_number int not null,
  tax_rate numeric(7, 5) not null,
  tax_label text not null,
  unique (organization_id, code)
);

create table staff (
  id text primary key,
  organization_id text not null references organizations (id),
  brand_id text not null references brands (id),
  role text not null check (role in ('owner', 'dispatcher', 'technician')),
  name text not null,
  phone text not null,
  email text not null,
  color text not null,
  active boolean not null default true
);

-- A customer is valid with a phone. Email is optional.
create table customers (
  id text primary key,
  organization_id text not null references organizations (id),
  brand_id text not null references brands (id),
  display_name text not null,
  phone text not null,
  email text,
  notes text not null default '',
  created_on date not null
);

-- residence, or complex -> building -> unit via parent_id.
create table properties (
  id text primary key,
  organization_id text not null references organizations (id),
  brand_id text not null references brands (id),
  customer_id text not null references customers (id),
  parent_id text references properties (id),
  kind text not null check (kind in ('residence', 'complex', 'building', 'unit')),
  label text not null,
  street text not null,
  city text not null,
  state text not null,
  postal_code text not null,
  gate_code text,
  access_notes text not null default ''
);

-- The job is the container for estimates, visits, photos, invoices, and payments.
create table jobs (
  id text primary key,
  organization_id text not null references organizations (id),
  brand_id text not null references brands (id),
  customer_id text not null references customers (id),
  property_id text not null references properties (id),
  title text not null,
  summary text not null default '',
  internal_notes text not null default '',
  status text not null check (status in (
    'lead', 'estimate', 'approved', 'scheduled', 'en_route',
    'arrived', 'in_progress', 'complete', 'cancelled'
  )),
  source text not null,
  primary_staff_id text references staff (id),
  created_on date not null
);

create table job_events (
  id text primary key,
  job_id text not null references jobs (id),
  at timestamptz not null,
  kind text not null,
  title text not null,
  body text not null default '',
  ref_type text,
  ref_id text,
  actor_id text references staff (id)
);

create table price_book_items (
  id text primary key,
  brand_id text not null references brands (id),
  sku text not null,
  name text not null,
  kind text not null check (kind in ('labor', 'part', 'material')),
  category text not null,
  unit text not null,
  unit_cost_cents int not null,
  unit_price_cents int not null,
  taxable boolean not null default true,
  active boolean not null default true
);

create table assemblies (
  id text primary key,
  brand_id text not null references brands (id),
  name text not null,
  description text not null default ''
);

create table assembly_items (
  assembly_id text not null references assemblies (id),
  price_book_item_id text not null references price_book_items (id),
  qty numeric(8, 2) not null,
  primary key (assembly_id, price_book_item_id)
);

create table estimates (
  id text primary key,
  job_id text not null references jobs (id),
  brand_id text not null references brands (id),
  number text not null,
  status text not null check (status in ('draft', 'sent', 'approved', 'declined', 'expired')),
  tax_rate numeric(7, 5) not null,
  share_token text not null unique,
  customer_note text not null default '',
  internal_note text not null default '',
  valid_until date not null,
  selected_option_id text,
  created_on date not null,
  unique (brand_id, number)
);

create table estimate_options (
  id text primary key,
  estimate_id text not null references estimates (id),
  tier text not null check (tier in ('standard', 'good', 'better', 'best')),
  title text not null,
  summary text not null default '',
  recommended boolean not null default false,
  sort int not null default 0
);

-- unit_cost_cents is internal and must not be selected for customer documents.
create table estimate_lines (
  id text primary key,
  option_id text not null references estimate_options (id),
  price_book_item_id text references price_book_items (id),
  assembly_id text references assemblies (id),
  kind text not null check (kind in ('labor', 'part', 'material')),
  name text not null,
  description text not null default '',
  qty numeric(8, 2) not null,
  unit text not null,
  unit_cost_cents int not null,
  unit_price_cents int not null,
  taxable boolean not null default true
);

create table visits (
  id text primary key,
  job_id text not null references jobs (id),
  technician_id text not null references staff (id),
  service_date date not null,
  start_minute int not null,
  end_minute int not null,
  status text not null,
  arrival_window_note text not null default ''
);

create table checklist_items (
  id text primary key,
  visit_id text not null references visits (id),
  label text not null,
  done boolean not null default false,
  sort int not null default 0
);

create table photos (
  id text primary key,
  job_id text not null references jobs (id),
  visit_id text references visits (id),
  kind text not null check (kind in ('before', 'after', 'other')),
  caption text not null,
  tone text not null,
  taken_at timestamptz not null
);

create table signatures (
  id text primary key,
  visit_id text not null references visits (id),
  signed_name text not null,
  signed_at timestamptz not null,
  data_url text not null
);

create table invoices (
  id text primary key,
  job_id text not null references jobs (id),
  brand_id text not null references brands (id),
  estimate_id text references estimates (id),
  number text not null,
  status text not null check (status in ('draft', 'open', 'partial', 'paid', 'void')),
  issued_on date not null,
  due_on date not null,
  tax_rate numeric(7, 5) not null,
  share_token text not null unique,
  pay_token text not null unique,
  customer_note text not null default '',
  unique (brand_id, number)
);

create table invoice_lines (
  id text primary key,
  invoice_id text not null references invoices (id),
  kind text not null check (kind in ('labor', 'part', 'material')),
  name text not null,
  description text not null default '',
  qty numeric(8, 2) not null,
  unit text not null,
  unit_cost_cents int not null,
  unit_price_cents int not null,
  taxable boolean not null default true
);

create table payments (
  id text primary key,
  invoice_id text not null references invoices (id),
  amount_cents int not null,
  method text not null check (method in ('card', 'cash', 'check', 'ach')),
  status text not null check (status in ('succeeded', 'failed')),
  paid_on date not null,
  note text not null default '',
  stripe_checkout_session_id text
);

create table reminder_rules (
  id text primary key,
  invoice_id text not null references invoices (id),
  label text not null,
  offset_days int not null,
  channel text not null check (channel in ('sms', 'email')),
  enabled boolean not null default true
);

-- RLS sketch for Supabase. Enable on every table above.
-- alter table jobs enable row level security;
-- create policy jobs_tenant on jobs
--   for all
--   using (organization_id = (auth.jwt() ->> 'organization_id'))
--   with check (organization_id = (auth.jwt() ->> 'organization_id'));
-- Customer share links are the exception: a public read by share_token,
-- selecting only sell columns (never unit_cost_cents).
