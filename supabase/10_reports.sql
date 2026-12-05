-- 10. Product Reports table for moderation
-- Run this in Supabase Dashboard -> SQL Editor.

do $$
declare
  prod_id_type text;
begin
  select data_type into prod_id_type
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'products'
    and column_name = 'id';

  if prod_id_type is null then
    prod_id_type := 'uuid';
  end if;

  execute format(
    'create table if not exists public.reports (
      id uuid primary key default gen_random_uuid(),
      product_id %s references public.products (id) on delete cascade not null,
      reporter_id uuid references auth.users (id) on delete cascade not null,
      reason text not null,
      created_at timestamptz not null default now()
    )',
    prod_id_type
  );
end $$;

alter table public.reports enable row level security;

drop policy if exists "UMT students can report products" on public.reports;
create policy "UMT students can report products"
  on public.reports for insert
  to authenticated
  with check (
    auth.uid() = reporter_id
    and coalesce(auth.jwt() ->> 'email', '') ilike '%@umt.edu.pk'
  );

drop policy if exists "Reporters can view their own reports" on public.reports;
create policy "Reporters can view their own reports"
  on public.reports for select
  to authenticated
  using (auth.uid() = reporter_id);
