-- 05_logic.sql
-- Scalar PL/pgSQL function, Table-valued PL/pgSQL function (RETURNS TABLE),
-- Multi-step RPC actions (called via supabase.rpc()), and Triggers.

-- 1. Scalar PL/pgSQL function: estimate student savings vs. retail price
drop function if exists public.fn_calculate_campus_savings(integer, text);
create or replace function public.fn_calculate_campus_savings(
  p_price numeric,
  p_condition text
)
returns integer
language plpgsql
immutable
as $$
declare
  v_discount_pct numeric;
begin
  if p_price is null or p_price <= 0 then
    return 0;
  end if;

  if p_condition = 'Box Packed' then
    v_discount_pct := 0.10;
  elsif p_condition = 'Like New' then
    v_discount_pct := 0.25;
  elsif p_condition = 'Good' then
    v_discount_pct := 0.40;
  else
    v_discount_pct := 0.55;
  end if;

  return round((p_price / (1 - v_discount_pct)) - p_price)::integer;
end;
$$;

-- 2. Table-valued PL/pgSQL function (RETURNS TABLE)
create or replace function public.fn_get_category_report(
  p_min_listings integer default 0
)
returns table (
  category_name text,
  parent_category text,
  active_count integer,
  sold_count integer,
  avg_price integer,
  total_saves integer,
  est_student_savings integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  return query
  select
    c.name as category_name,
    coalesce(parent_c.name, 'Top Level') as parent_category,
    count(distinct p.id) filter (where p.status = 'approved' and coalesce(p.is_sold, false) = false)::integer as active_count,
    count(distinct p.id) filter (where p.status = 'approved' and coalesce(p.is_sold, false) = true)::integer as sold_count,
    coalesce(round(avg(p.price) filter (where p.status = 'approved'))::integer, 0) as avg_price,
    count(distinct s.id)::integer as total_saves,
    coalesce(
      sum(public.fn_calculate_campus_savings(p.price, p.condition))
        filter (where p.status = 'approved' and coalesce(p.is_sold, false) = false),
      0
    )::integer as est_student_savings
  from public.categories c
  left join public.categories parent_c on parent_c.id = c.parent_id
  left join public.products p on lower(trim(p.category)) = lower(trim(c.name))
  left join public.saved_items s on s.product_id = p.id
  group by c.name, parent_c.name
  having count(distinct p.id) filter (where p.status = 'approved') >= coalesce(p_min_listings, 0)
  order by active_count desc, c.name asc;
end;
$$;

-- 3. Multi-step RPC action #1: toggle sold status + write audit log
create or replace function public.rpc_mark_product_sold(
  p_product_id text,
  p_is_sold boolean
)
returns public.products
language plpgsql
security definer
set search_path = public, audit
as $$
declare
  v_user_id uuid := auth.uid();
  v_updated public.products;
begin
  if v_user_id is null or not public.is_umt_student() then
    raise exception 'Only signed-in UMT students can update listings';
  end if;

  update public.products
  set is_sold = coalesce(p_is_sold, true)
  where id::text = p_product_id
    and (user_id = v_user_id or public.is_admin())
  returning * into v_updated;

  if v_updated.id is null then
    raise exception 'Listing not found or permission denied';
  end if;

  insert into audit.activity_logs (actor_id, product_ref, action, details)
  values (
    v_user_id,
    v_updated.id::text,
    case when v_updated.is_sold then 'LISTING_MARKED_SOLD'::audit.action_type else 'LISTING_RELISTED'::audit.action_type end,
    format('Title: %s | Price: Rs. %s', v_updated.title, v_updated.price)
  );

  return v_updated;
end;
$$;

-- 4. Multi-step RPC action #2: admin approval/rejection + write audit log
create or replace function public.rpc_admin_review_product(
  p_product_id text,
  p_status text
)
returns public.products
language plpgsql
security definer
set search_path = public, audit
as $$
declare
  v_user_id uuid := auth.uid();
  v_updated public.products;
begin
  if not public.is_admin() then
    raise exception 'Only the Campus Mart admin can approve or reject listings';
  end if;

  if p_status not in ('approved', 'rejected', 'pending') then
    raise exception 'Invalid status value';
  end if;

  update public.products
  set status = p_status
  where id::text = p_product_id
  returning * into v_updated;

  if v_updated.id is null then
    raise exception 'Listing not found';
  end if;

  insert into audit.activity_logs (actor_id, product_ref, action, details)
  values (
    v_user_id,
    v_updated.id::text,
    case when p_status = 'approved' then 'LISTING_APPROVED'::audit.action_type else 'LISTING_REJECTED'::audit.action_type end,
    format('Admin set status=%s for "%s"', p_status, v_updated.title)
  );

  return v_updated;
end;
$$;

-- 5. Trigger: prevent non-admins from modifying status directly
create or replace function public.guard_product_status()
returns trigger
language plpgsql
as $$
begin
  if not public.is_admin() then
    new.status := old.status;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_product_status on public.products;
create trigger trg_guard_product_status
  before update on public.products
  for each row
  execute function public.guard_product_status();

grant execute on function public.fn_calculate_campus_savings(numeric, text) to authenticated;
grant execute on function public.fn_get_category_report(integer) to authenticated;
grant execute on function public.rpc_mark_product_sold(text, boolean) to authenticated;
grant execute on function public.rpc_admin_review_product(text, text) to authenticated;
