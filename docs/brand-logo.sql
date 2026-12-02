-- Not applied. Run this before logo upload can save the path on the brand.
-- The file itself goes in the private field-media bucket at
-- {tenant_id}/brands/{brand_id}/logo.{ext}

alter table public.brands
  add column if not exists logo_path text;

comment on column public.brands.logo_path is
  'Storage path inside the field-media bucket. Null until an owner uploads a logo.';
