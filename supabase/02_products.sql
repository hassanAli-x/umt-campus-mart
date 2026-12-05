-- 02. Products table & RLS policies
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  title text not null,
  price integer not null check (price > 0),
  category text not null,
  condition text not null,
  meetup_spot text not null,
  description text default '',
  seller_name text not null,
  seller_dept text default 'UMT Student',
  contact text not null,
  image_url text default '',
  created_at timestamptz not null default now()
);

alter table public.products add column if not exists user_id uuid references auth.users (id) on delete cascade;
alter table public.products add column if not exists title text;
alter table public.products add column if not exists price integer;
alter table public.products add column if not exists category text;
alter table public.products add column if not exists condition text;
alter table public.products add column if not exists meetup_spot text;
alter table public.products add column if not exists description text default '';
alter table public.products add column if not exists seller_name text;
alter table public.products add column if not exists seller_dept text default 'UMT Student';
alter table public.products add column if not exists contact text;
alter table public.products add column if not exists image_url text default '';
alter table public.products add column if not exists created_at timestamptz not null default now();

alter table public.products enable row level security;

drop policy if exists "Products are publicly readable" on public.products;
create policy "Products are publicly readable"
  on public.products for select
  using (true);

drop policy if exists "Authenticated users can create products" on public.products;
create policy "Authenticated users can create products"
  on public.products for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Owners can update their products" on public.products;
create policy "Owners can update their products"
  on public.products for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Owners can delete their products" on public.products;
create policy "Owners can delete their products"
  on public.products for delete
  to authenticated
  using (auth.uid() = user_id);
