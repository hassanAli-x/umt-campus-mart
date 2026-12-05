-- UMT Campus Mart — Supabase Schema, RLS Policies & Storage
-- Run this script in your Supabase Dashboard -> SQL Editor.

-- 1. Categories table (safe if already created)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

insert into public.categories (name)
values
  ('Textbooks & Notes'),
  ('Electronics'),
  ('Dorm & Hostel'),
  ('Lab & Stationery'),
  ('Sports & Cycles'),
  ('Fashion & Accessories')
on conflict (name) do nothing;

alter table public.categories enable row level security;

drop policy if exists "Categories are publicly readable" on public.categories;
create policy "Categories are publicly readable"
  on public.categories for select
  using (true);

-- 2. Products table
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

-- 3. Saved Items (Wishlist) & 4. Buyer Inquiries
-- Automatically matches whether public.products.id is uuid or bigint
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

-- 5. Storage bucket for product photos
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for product images" on storage.objects;
create policy "Public read access for product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "Authenticated users can upload product images" on storage.objects;
create policy "Authenticated users can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images');
