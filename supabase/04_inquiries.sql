-- 04. Buyer Inquiries table & RLS policies
-- Matches whether public.products.id is uuid or bigint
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
    'create table if not exists public.inquiries (
      id uuid primary key default gen_random_uuid(),
      product_id %s references public.products (id) on delete cascade not null,
      sender_id uuid references auth.users (id) on delete cascade not null,
      sender_email text not null,
      message text not null,
      created_at timestamptz not null default now()
    )',
    prod_id_type
  );
end $$;

alter table public.inquiries enable row level security;

drop policy if exists "Authenticated users can send inquiries" on public.inquiries;
create policy "Authenticated users can send inquiries"
  on public.inquiries for insert
  to authenticated
  with check (auth.uid() = sender_id);

drop policy if exists "Senders and sellers can view inquiries" on public.inquiries;
create policy "Senders and sellers can view inquiries"
  on public.inquiries for select
  to authenticated
  using (
    auth.uid() = sender_id
    or exists (
      select 1 from public.products p
      where p.id = inquiries.product_id and p.user_id = auth.uid()
    )
  );
