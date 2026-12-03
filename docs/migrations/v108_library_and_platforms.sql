-- Not applied. Reference library and work-order platforms for v1.0.8.
-- Uses private.touch_row, private.log_record_change, and private.user_tenant_ids_with_role.

create table if not exists public.library_documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id),
  title text not null,
  category text not null,
  audience text not null default 'owner_admin'
    check (audience in ('everyone', 'office', 'owner_admin')),
  description text,
  brand_id uuid,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  updated_by uuid,
  deleted_at timestamptz
);

create table if not exists public.library_document_versions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id),
  document_id uuid not null references public.library_documents (id),
  version_label text not null,
  file_name text not null,
  mime_type text,
  size_bytes bigint,
  storage_path text,
  inline_data bytea,
  notes text,
  uploaded_at timestamptz not null default now(),
  uploaded_by uuid default auth.uid(),
  is_current boolean not null default true,
  check (storage_path is not null or inline_data is not null)
);

create unique index if not exists library_document_versions_one_current
  on public.library_document_versions (document_id)
  where is_current;

create table if not exists public.wo_platforms (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants (id),
  name text not null,
  is_builtin boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid(),
  deleted_at timestamptz
);

create unique index if not exists wo_platforms_name
  on public.wo_platforms (tenant_id, lower(name))
  where deleted_at is null;

alter table public.library_documents enable row level security;
alter table public.library_document_versions enable row level security;
alter table public.wo_platforms enable row level security;

revoke all on public.library_documents from anon, authenticated;
revoke all on public.library_document_versions from anon, authenticated;
revoke all on public.wo_platforms from anon, authenticated;
grant select, insert, update on public.library_documents to authenticated;
grant select, insert, update on public.library_document_versions to authenticated;
grant select, insert, update on public.wo_platforms to authenticated;

drop policy if exists library_documents_sel on public.library_documents;
create policy library_documents_sel on public.library_documents
  for select to authenticated
  using (
    deleted_at is null
    and (
      (audience = 'everyone' and tenant_id in (select private.user_tenant_ids()))
      or (audience = 'office' and tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office'])))
      or (audience = 'owner_admin' and tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin'])))
    )
  );

drop policy if exists library_documents_ins on public.library_documents;
create policy library_documents_ins on public.library_documents
  for insert to authenticated
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin'])));

drop policy if exists library_documents_upd on public.library_documents;
create policy library_documents_upd on public.library_documents
  for update to authenticated
  using (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin'])))
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin'])));

drop policy if exists library_versions_sel on public.library_document_versions;
create policy library_versions_sel on public.library_document_versions
  for select to authenticated
  using (document_id in (select id from public.library_documents));

drop policy if exists library_versions_ins on public.library_document_versions;
create policy library_versions_ins on public.library_document_versions
  for insert to authenticated
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin'])));

drop policy if exists library_versions_upd on public.library_document_versions;
create policy library_versions_upd on public.library_document_versions
  for update to authenticated
  using (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin'])))
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin'])));

drop policy if exists wo_platforms_sel on public.wo_platforms;
create policy wo_platforms_sel on public.wo_platforms
  for select to authenticated
  using (deleted_at is null and tenant_id in (select private.user_tenant_ids()));

drop policy if exists wo_platforms_ins on public.wo_platforms;
create policy wo_platforms_ins on public.wo_platforms
  for insert to authenticated
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales'])));

drop policy if exists wo_platforms_upd on public.wo_platforms;
create policy wo_platforms_upd on public.wo_platforms
  for update to authenticated
  using (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales'])))
  with check (tenant_id in (select private.user_tenant_ids_with_role(array['owner','admin','office','sales'])));

drop trigger if exists trg_library_documents_touch on public.library_documents;
create trigger trg_library_documents_touch
  before update on public.library_documents
  for each row execute function private.touch_row();

drop trigger if exists trg_library_documents_log on public.library_documents;
create trigger trg_library_documents_log
  after insert or update or delete on public.library_documents
  for each row execute function private.log_record_change();

drop trigger if exists trg_library_versions_log on public.library_document_versions;
create trigger trg_library_versions_log
  after insert or update or delete on public.library_document_versions
  for each row execute function private.log_record_change();

drop trigger if exists trg_wo_platforms_log on public.wo_platforms;
create trigger trg_wo_platforms_log
  after insert or update or delete on public.wo_platforms
  for each row execute function private.log_record_change();

create or replace function public.get_library_file(version_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  payload bytea;
  aud text;
  ten uuid;
  role text;
begin
  select v.inline_data, d.audience, d.tenant_id
    into payload, aud, ten
  from public.library_document_versions v
  join public.library_documents d on d.id = v.document_id
  where v.id = version_id and d.deleted_at is null;
  if ten is null then
    return null;
  end if;
  select s.role into role
  from public.staff_members s
  where s.user_id = (select auth.uid())
    and s.tenant_id = ten
    and s.is_active
    and s.deleted_at is null;
  if role is null then
    raise exception 'not allowed';
  end if;
  if aud = 'owner_admin' and role not in ('owner', 'admin') then
    raise exception 'not allowed';
  end if;
  if aud = 'office' and role not in ('owner', 'admin', 'office') then
    raise exception 'not allowed';
  end if;
  if payload is null then
    return null;
  end if;
  return encode(payload, 'base64');
end $$;

revoke all on function public.get_library_file(uuid) from public;
grant execute on function public.get_library_file(uuid) to authenticated;

insert into public.wo_platforms (tenant_id, name, is_builtin, sort_order)
select t.id, p.name, true, p.ord
from public.tenants t
cross join (
  values
    ('ServiceChannel', 1),
    ('Corrigo', 2),
    ('FMX', 3),
    ('Verisae', 4),
    ('MaintainX', 5),
    ('UpKeep', 6),
    ('Fiix', 7),
    ('Limble', 8),
    ('eMaint', 9),
    ('None / Direct', 10),
    ('Unknown', 11)
) as p(name, ord)
where t.deleted_at is null
  and not exists (
    select 1 from public.wo_platforms w
    where w.tenant_id = t.id and lower(w.name) = lower(p.name)
  );
