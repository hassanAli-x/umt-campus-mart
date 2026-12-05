-- 08. Add support for multiple product photos (images array)
-- Run this in Supabase Dashboard -> SQL Editor.

alter table public.products
  add column if not exists images text[] default '{}';
