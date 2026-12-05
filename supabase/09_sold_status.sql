-- 09. Add is_sold status column to public.products
-- Run this in Supabase Dashboard -> SQL Editor.

alter table public.products
  add column if not exists is_sold boolean not null default false;
