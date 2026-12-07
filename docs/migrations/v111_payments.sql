-- Not applied. Apply after docs/migrations/v110_payments.sql.
-- Manual check and cash rows can be edited or voided. Stripe rows stay insert-only for the webhook.
-- There is no DELETE grant. Void sets voided_at.

alter table public.payments add column if not exists method text;
alter table public.payments add column if not exists check_number text;
alter table public.payments add column if not exists note text;
alter table public.payments add column if not exists paid_on date;
alter table public.payments add column if not exists voided_at timestamptz;
alter table public.payments add column if not exists edited_at timestamptz;

do $$
declare
  name text;
begin
  for name in
    select conname from pg_constraint
    where conrelid = 'public.payments'::regclass
      and contype = 'c'
      and pg_get_constraintdef(oid) ilike '%processor%'
  loop
    execute format('alter table public.payments drop constraint %I', name);
  end loop;
end $$;

alter table public.payments
  add constraint payments_processor_check
  check (processor in ('stripe', 'square', 'manual'));

grant insert, update on public.payments to authenticated;

drop policy if exists payments_ins on public.payments;
create policy payments_ins on public.payments
  for insert to authenticated
  with check (
    processor = 'manual'
    and tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales']))
  );

drop policy if exists payments_upd on public.payments;
create policy payments_upd on public.payments
  for update to authenticated
  using (
    processor = 'manual'
    and tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales']))
  )
  with check (
    processor = 'manual'
    and tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales']))
  );
