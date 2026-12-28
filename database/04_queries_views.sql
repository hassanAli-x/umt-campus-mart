-- 04_queries_views.sql
-- Joins (INNER, LEFT, SELF, FULL OUTER), GROUP BY + HAVING, COALESCE,
-- Correlated Subquery (EXISTS), Regular CTE, Recursive CTE, and Views.

do $$
declare
  cat_id_type text;
begin
  select data_type into cat_id_type
  from information_schema.columns
  where table_schema = 'public'
    and table_name = 'categories'
    and column_name = 'id';

  execute format(
    'alter table public.categories add column if not exists parent_id %s references public.categories (id) on delete set null',
    coalesce(cat_id_type, 'uuid')
  );
end $$;

-- 1. Recursive CTE + SELF JOIN + LEFT JOIN + COALESCE
create or replace view analytics.v_category_hierarchy as
with recursive cat_tree as (
  select
    c.id,
    c.name,
    c.parent_id,
    0 as depth,
    c.name::text as full_path
  from public.categories c
  where c.parent_id is null

  union all

  select
    child.id,
    child.name,
    child.parent_id,
    parent_tree.depth + 1 as depth,
    (parent_tree.full_path || ' -> ' || child.name) as full_path
  from public.categories child
  inner join cat_tree parent_tree on child.parent_id = parent_tree.id
)
select
  ct.id,
  ct.name as category_name,
  coalesce(parent_cat.name, 'Top Level') as parent_name,
  ct.depth,
  ct.full_path,
  count(p.id) filter (where p.status = 'approved' and coalesce(p.is_sold, false) = false)::integer as active_listings
from cat_tree ct
left join public.categories parent_cat on parent_cat.id = ct.parent_id
left join public.products p on lower(trim(p.category)) = lower(trim(ct.name))
group by ct.id, ct.name, parent_cat.name, ct.depth, ct.full_path;

-- 2. Regular CTE + INNER JOIN + LEFT JOIN + GROUP BY + HAVING + COALESCE
create or replace view analytics.v_category_performance as
with approved_products as (
  select
    p.id,
    p.category,
    p.price,
    p.is_sold,
    p.meetup_spot
  from public.products p
  where p.status = 'approved'
)
select
  c.name as category_name,
  coalesce(parent_c.name, 'Root') as parent_category,
  count(distinct ap.id) filter (where coalesce(ap.is_sold, false) = false)::integer as active_count,
  count(distinct ap.id) filter (where coalesce(ap.is_sold, false) = true)::integer as sold_count,
  coalesce(round(avg(ap.price))::integer, 0) as avg_price,
  count(distinct s.id)::integer as total_wishlist_saves
from public.categories c
left join public.categories parent_c on parent_c.id = c.parent_id
inner join approved_products ap on lower(trim(ap.category)) = lower(trim(c.name))
left join public.saved_items s on s.product_id = ap.id
group by c.name, parent_c.name
having count(distinct ap.id) >= 1;

-- 3. FULL OUTER JOIN + Correlated Subquery (EXISTS) + COALESCE
create or replace view analytics.v_spot_activity as
with listings_by_spot as (
  select
    p.meetup_spot,
    count(*)::integer as active_listings,
    count(*) filter (
      where exists (
        select 1 from public.saved_items s where s.product_id = p.id
      )
    )::integer as wishlisted_listings
  from public.products p
  where p.status = 'approved' and coalesce(p.is_sold, false) = false
  group by p.meetup_spot
),
inquiries_by_spot as (
  select
    p.meetup_spot,
    count(i.id)::integer as inquiry_count
  from public.inquiries i
  inner join public.products p on p.id = i.product_id
  group by p.meetup_spot
)
select
  coalesce(l.meetup_spot, q.meetup_spot, 'Unspecified') as meetup_spot,
  coalesce(l.active_listings, 0) as active_listings,
  coalesce(l.wishlisted_listings, 0) as wishlisted_listings,
  coalesce(q.inquiry_count, 0) as inquiry_count
from listings_by_spot l
full outer join inquiries_by_spot q on l.meetup_spot = q.meetup_spot;

-- Public views exposed to PostgREST / Supabase JS for live UI
create or replace view public.v_category_analytics as
select * from analytics.v_category_hierarchy;

create or replace view public.v_listing_insights as
select * from analytics.v_spot_activity;

grant usage on schema analytics to authenticated, anon;
grant select on analytics.v_category_hierarchy, analytics.v_category_performance, analytics.v_spot_activity to authenticated, anon;
grant select on public.v_category_analytics, public.v_listing_insights to authenticated, anon;
