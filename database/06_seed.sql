-- 06_seed.sql
-- Sample hierarchical category seed data for testing only.

insert into public.categories (name, parent_id)
values
  ('Electronics', null),
  ('Books & Notes', null),
  ('Fashion', null),
  ('Furniture', null),
  ('Sports', null),
  ('Accessories', null),
  ('Other', null)
on conflict (name) do nothing;

-- Optional sub-categories linked via parent_id to demonstrate SELF JOIN & RECURSIVE CTE
insert into public.categories (name, parent_id)
select 'Audio & Headphones', id from public.categories where name = 'Electronics'
on conflict (name) do nothing;

insert into public.categories (name, parent_id)
select 'Calculators & Lab Gear', id from public.categories where name = 'Other'
on conflict (name) do nothing;
