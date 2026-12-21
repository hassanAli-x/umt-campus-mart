-- 15. Admin Approval Layer (admin: f2023266012@umt.edu.pk)
-- Run this in Supabase Dashboard -> SQL Editor.

-- 1. Add status column (existing ads stay 'approved'; new ads default to 'pending')
alter table public.products
  add column if not exists status text not null default 'approved';

drop trigger if exists trg_guard_product_status on public.products;

alter table public.products
  alter column status set default 'pending';

alter table public.products
  drop constraint if exists products_status_check;

update public.products
  set status = 'approved'
  where status is null or status not in ('pending', 'approved', 'rejected');

alter table public.products
  add constraint products_status_check
  check (status in ('pending', 'approved', 'rejected'));

create index if not exists idx_products_status_active_created
  on public.products (status, is_sold, created_at desc);

-- 2. Admin helper function
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'f2023266012@umt.edu.pk';
$$;

-- 3. Prevent non-admins from self-approving via UPDATE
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

-- 4. Update products RLS policies
drop policy if exists "UMT students can view products" on public.products;
drop policy if exists "UMT students view approved or own products; admin views all" on public.products;
create policy "UMT students view approved or own products; admin views all"
  on public.products for select
  to authenticated
  using (
    public.is_umt_student()
    and (
      status = 'approved'
      or auth.uid() = user_id
      or public.is_admin()
    )
  );

drop policy if exists "UMT students can create products" on public.products;
drop policy if exists "UMT students create pending products" on public.products;
create policy "UMT students create pending products"
  on public.products for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and public.is_umt_student()
    and (status = 'pending' or public.is_admin())
  );

drop policy if exists "UMT owners can update their products" on public.products;
drop policy if exists "Owners or admin can update products" on public.products;
create policy "Owners or admin can update products"
  on public.products for update
  to authenticated
  using (
    public.is_umt_student()
    and (auth.uid() = user_id or public.is_admin())
  )
  with check (
    public.is_umt_student()
    and (auth.uid() = user_id or public.is_admin())
  );

drop policy if exists "UMT owners can delete their products" on public.products;
drop policy if exists "Owners or admin can delete products" on public.products;
create policy "Owners or admin can delete products"
  on public.products for delete
  to authenticated
  using (
    public.is_umt_student()
    and (auth.uid() = user_id or public.is_admin())
  );

-- 5. Allow admin to view all reported listings
drop policy if exists "Reporters can view their own reports" on public.reports;
drop policy if exists "Reporters or admin can view reports" on public.reports;
create policy "Reporters or admin can view reports"
  on public.reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());
