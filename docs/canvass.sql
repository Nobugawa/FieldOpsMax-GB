-- Design only. Not applied. Canvass rows and ink documents for a later migration.
-- Tenant scope matches organizations / tenant_settings in docs/schema/phase1.sql
-- and docs/terminology.sql. Real prospect rows must not be seeded in git.

create table canvass_imports (
  id uuid primary key,
  organization_id uuid not null,
  imported_at timestamptz not null default now(),
  source_name text,
  row_counts jsonb not null default '{}'::jsonb
);

create table canvass_plazas (
  id uuid primary key,
  organization_id uuid not null,
  mall_id text not null,
  name text not null,
  address text,
  town text,
  owner_name text,
  manager_name text,
  loop_code text,
  stop_number int,
  new_fit text,
  ask_for text,
  leave_behind text,
  intel_to_capture text,
  lat double precision,
  lng double precision,
  notes text,
  custom_fields jsonb not null default '{}'::jsonb
);

create table canvass_businesses (
  id uuid primary key,
  organization_id uuid not null,
  biz_id text not null,
  name text not null,
  category text,
  mall_id text,
  address text,
  town text,
  phone text,
  website text,
  loop_code text,
  stop_number int,
  priority text,
  new_fit text,
  target_type text,
  ask_for text,
  leave_behind text,
  pitch_angle text,
  intel_to_capture text,
  lat double precision,
  lng double precision,
  stage text not null default 'prospect',
  follow_up date,
  lead_at timestamptz,
  customer_id uuid,
  notes text,
  custom_fields jsonb not null default '{}'::jsonb
);

create table canvass_loops (
  id uuid primary key,
  organization_id uuid not null,
  loop_code text not null,
  title text,
  drive_summary text,
  legs jsonb not null default '[]'::jsonb
);

create table canvass_visits (
  id uuid primary key,
  organization_id uuid not null,
  business_id uuid not null references canvass_businesses (id),
  visited_at timestamptz not null,
  outcome text not null,
  spoke_with text,
  role text,
  leave_behinds jsonb not null default '[]'::jsonb,
  fm_company text,
  platform text,
  pm_company text,
  notes text,
  follow_up date,
  photo_attachment_id uuid,
  handwriting_document_id uuid
);

create table canvass_visit_changes (
  id uuid primary key,
  visit_id uuid not null references canvass_visits (id),
  changed_at timestamptz not null default now(),
  actor_id uuid,
  detail text not null
);

create table canvass_referrals (
  id uuid primary key,
  organization_id uuid not null,
  biz_id text,
  name text not null,
  kind text,
  town text,
  address text,
  loop_code text,
  stop_number text,
  ask_for text,
  leave_behind text,
  what_to_ask text,
  custom_fields jsonb not null default '{}'::jsonb
);

create table canvass_bids (
  id uuid primary key,
  organization_id uuid not null,
  entity text not null,
  kind text,
  county text,
  purchasing_page text,
  link_check text,
  notes text,
  custom_fields jsonb not null default '{}'::jsonb
);

create table ink_documents (
  id uuid primary key,
  organization_id uuid not null,
  subject_type text not null,
  subject_id uuid,
  strokes jsonb not null,
  rendered_attachment_id uuid,
  ocr_status text not null default 'none',
  ocr_text text,
  ocr_engine text,
  version int not null default 1,
  created_at timestamptz not null default now()
);

create table ink_document_changes (
  id uuid primary key,
  document_id uuid not null references ink_documents (id),
  version int not null,
  changed_at timestamptz not null default now(),
  actor_id uuid,
  strokes jsonb not null
);

create table photo_annotations (
  id uuid primary key,
  organization_id uuid not null,
  source_attachment_id uuid not null,
  layers jsonb not null,
  rendered_attachment_id uuid,
  version int not null default 1,
  created_at timestamptz not null default now()
);

create table photo_annotation_changes (
  id uuid primary key,
  annotation_id uuid not null references photo_annotations (id),
  version int not null,
  changed_at timestamptz not null default now(),
  actor_id uuid,
  layers jsonb not null
);
