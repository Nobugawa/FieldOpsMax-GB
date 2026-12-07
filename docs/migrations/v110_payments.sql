-- Not applied. Minimal invoices and payments for Stripe test checkout.
-- Webhook writes use the service role. Members can read payments and cannot insert them.

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id),
  customer_id uuid references public.customers (id),
  brand_id uuid,
  brand_code text,
  number text not null,
  status text not null default 'draft'
    check (status in ('draft', 'sent', 'paid', 'void')),
  total_cents integer not null check (total_cents >= 0),
  currency text not null default 'usd',
  due_on date,
  line_items jsonb not null default '[]'::jsonb,
  custom_fields jsonb not null default '{}'::jsonb,
  external_id text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  updated_by uuid,
  deleted_at timestamptz
);

create unique index if not exists invoices_external
  on public.invoices (tenant_id, external_id)
  where external_id is not null and deleted_at is null;

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id),
  invoice_id uuid not null references public.invoices (id),
  brand_id uuid,
  brand_code text,
  processor text not null check (processor in ('stripe', 'square')),
  processor_ref text,
  event_id text,
  amount_cents integer not null check (amount_cents >= 0),
  status text not null,
  raw_event jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create unique index if not exists payments_event
  on public.payments (event_id)
  where event_id is not null;

alter table public.invoices enable row level security;
alter table public.payments enable row level security;

revoke all on public.invoices from anon, authenticated;
revoke all on public.payments from anon, authenticated;
grant select, insert, update on public.invoices to authenticated;
grant select on public.payments to authenticated;

drop policy if exists invoices_sel on public.invoices;
create policy invoices_sel on public.invoices
  for select to authenticated
  using (
    deleted_at is null
    and tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales','viewer']))
  );

drop policy if exists invoices_ins on public.invoices;
create policy invoices_ins on public.invoices
  for insert to authenticated
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales'])));

drop policy if exists invoices_upd on public.invoices;
create policy invoices_upd on public.invoices
  for update to authenticated
  using (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales'])))
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales'])));

drop policy if exists payments_sel on public.payments;
create policy payments_sel on public.payments
  for select to authenticated
  using (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales','viewer'])));

drop trigger if exists trg_invoices_touch on public.invoices;
create trigger trg_invoices_touch
  before update on public.invoices
  for each row execute function private.touch_row();

drop trigger if exists trg_invoices_log on public.invoices;
create trigger trg_invoices_log
  after insert or update or delete on public.invoices
  for each row execute function private.log_record_change();

drop trigger if exists trg_payments_log on public.payments;
create trigger trg_payments_log
  after insert or update or delete on public.payments
  for each row execute function private.log_record_change();
