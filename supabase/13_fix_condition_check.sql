-- 13. Update condition check constraint to match Campus Mart conditions
-- Run this in Supabase Dashboard -> SQL Editor.

alter table public.products
  drop constraint if exists products_condition_check;

alter table public.products
  add constraint products_condition_check
  check (condition in ('Box Packed', 'Like New', 'Good', 'Fair'));
