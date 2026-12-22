-- 02_tables.sql
-- Core table definitions with Primary Keys, Foreign Keys (ON DELETE), NOT NULL, and DEFAULTs.

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  parent_id uuid references public.categories (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  category_id uuid references public.categories (id) on delete set null,
  title text not null,
  price integer not null,
  category text not null,
  condition text not null,
  meetup_spot text not null,
  description text not null default '',
  seller_name text not null,
  seller_dept text not null default 'UMT Student',
  contact text not null,
  image_url text not null default '',
  images text[] not null default '{}',
  is_sold boolean not null default false,
  status text not null default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete cascade not null,
  product_id uuid references public.products (id) on delete cascade not null,
  created_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete cascade not null,
  sender_id uuid references auth.users (id) on delete cascade not null,
  recipient_id uuid references auth.users (id) on delete cascade,
  sender_email text not null,
  sender_name text not null default '',
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.products (id) on delete cascade not null,
  reporter_id uuid references auth.users (id) on delete cascade not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create table if not exists audit.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users (id) on delete set null,
  product_ref text not null default '',
  action audit.action_type not null,
  details text not null default '',
  created_at timestamptz not null default now()
);
