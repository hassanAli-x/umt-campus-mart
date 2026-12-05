-- 03. Saved Items (Wishlist) table & RLS policies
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
    'create table if not exists public.saved_items (
      id uuid primary key default gen_random_uuid(),
      user_id uuid references auth.users (id) on delete cascade not null,
      product_id %s references public.products (id) on delete cascade not null,
      created_at timestamptz not null default now(),
      unique (user_id, product_id)
    )',
    prod_id_type
  );
end $$;

alter table public.saved_items enable row level security;

drop policy if exists "Users can view their own saved items" on public.saved_items;
create policy "Users can view their own saved items"
  on public.saved_items for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can save items" on public.saved_items;
create policy "Users can save items"
  on public.saved_items for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can unsave items" on public.saved_items;
create policy "Users can unsave items"
  on public.saved_items for delete
  to authenticated
  using (auth.uid() = user_id);
