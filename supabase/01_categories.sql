-- 01. Categories table & seed data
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
