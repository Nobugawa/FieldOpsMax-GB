-- Not applied. Nullable customer fields for v1.0.10.
-- The app still saves the customer if these columns are missing, and keeps the values in custom_fields.

alter table public.customers add column if not exists website text;
alter table public.customers add column if not exists next_follow_up_on date;
