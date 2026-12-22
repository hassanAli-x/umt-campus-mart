-- 03_rules.sql
-- Named UNIQUE & CHECK constraints, non-PK/UNIQUE indexes, RLS policies, and Storage rules.

-- 1. Named UNIQUE & CHECK constraints (safe if already present)
do $$
begin
  alter table public.categories add constraint uq_categories_name unique (name);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.saved_items add constraint uq_saved_items_user_product unique (user_id, product_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.reports add constraint uq_reports_product_reporter unique (product_id, reporter_id);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint chk_products_price_positive check (price > 0);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint chk_products_condition check (condition in ('Box Packed', 'Like New', 'Good', 'Fair'));
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint chk_products_status check (status in ('pending', 'approved', 'rejected'));
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint chk_products_title_len check (char_length(trim(title)) between 2 and 120);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint chk_products_desc_len check (char_length(description) <= 2000);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint chk_products_images_max check (coalesce(array_length(images, 1), 0) <= 4);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products add constraint chk_products_no_base64 check (image_url not like 'data:%');
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.inquiries add constraint chk_inquiries_message_len check (char_length(trim(message)) between 1 and 1000);
exception when duplicate_object then null;
end $$;

-- 2. Performance indexes (non-PK/UNIQUE columns only)
create index if not exists idx_products_status_active_created
  on public.products (status, is_sold, created_at desc);

create index if not exists idx_inquiries_sender
  on public.inquiries (sender_id, created_at asc);

create index if not exists idx_inquiries_recipient
  on public.inquiries (recipient_id, created_at asc);

-- 3. Security helper functions
create or replace function public.is_umt_student()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') ilike '%@umt.edu.pk';
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'f2023266012@umt.edu.pk';
$$;

-- 4. Row Level Security
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.saved_items enable row level security;
alter table public.inquiries enable row level security;
alter table public.reports enable row level security;
alter table audit.activity_logs enable row level security;

drop policy if exists "Categories are publicly readable" on public.categories;
create policy "Categories are publicly readable"
  on public.categories for select
  using (true);

drop policy if exists "UMT students view approved or own products; admin views all" on public.products;
create policy "UMT students view approved or own products; admin views all"
  on public.products for select
  to authenticated
  using (
    public.is_umt_student()
    and (status = 'approved' or auth.uid() = user_id or public.is_admin())
  );

drop policy if exists "UMT students create pending products" on public.products;
create policy "UMT students create pending products"
  on public.products for insert
  to authenticated
  with check (
    auth.uid() = user_id
    and public.is_umt_student()
    and (status = 'pending' or public.is_admin())
  );

drop policy if exists "Owners or admin can update products" on public.products;
create policy "Owners or admin can update products"
  on public.products for update
  to authenticated
  using (public.is_umt_student() and (auth.uid() = user_id or public.is_admin()))
  with check (public.is_umt_student() and (auth.uid() = user_id or public.is_admin()));

drop policy if exists "Owners or admin can delete products" on public.products;
create policy "Owners or admin can delete products"
  on public.products for delete
  to authenticated
  using (public.is_umt_student() and (auth.uid() = user_id or public.is_admin()));

drop policy if exists "Users view own saved items" on public.saved_items;
create policy "Users view own saved items"
  on public.saved_items for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "UMT students save items" on public.saved_items;
create policy "UMT students save items"
  on public.saved_items for insert
  to authenticated
  with check (auth.uid() = user_id and public.is_umt_student());

drop policy if exists "Users unsave items" on public.saved_items;
create policy "Users unsave items"
  on public.saved_items for delete
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Participants view chat messages" on public.inquiries;
create policy "Participants view chat messages"
  on public.inquiries for select
  to authenticated
  using (
    auth.uid() = sender_id
    or auth.uid() = recipient_id
    or exists (
      select 1 from public.products p
      where p.id = inquiries.product_id and p.user_id = auth.uid()
    )
  );

drop policy if exists "UMT students send chat messages" on public.inquiries;
create policy "UMT students send chat messages"
  on public.inquiries for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and public.is_umt_student()
    and sender_email = coalesce(auth.jwt() ->> 'email', '')
  );

drop policy if exists "UMT students submit reports" on public.reports;
create policy "UMT students submit reports"
  on public.reports for insert
  to authenticated
  with check (auth.uid() = reporter_id and public.is_umt_student());

drop policy if exists "Reporters or admin view reports" on public.reports;
create policy "Reporters or admin view reports"
  on public.reports for select
  to authenticated
  using (auth.uid() = reporter_id or public.is_admin());

drop policy if exists "Admin views audit logs" on audit.activity_logs;
create policy "Admin views audit logs"
  on audit.activity_logs for select
  to authenticated
  using (public.is_admin());

-- 5. Storage bucket & Realtime
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
set file_size_limit = 2097152,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "Public read access for product images" on storage.objects;
create policy "Public read access for product images"
  on storage.objects for select
  using (bucket_id = 'product-images');

drop policy if exists "UMT students upload to own folder" on storage.objects;
create policy "UMT students upload to own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and public.is_umt_student()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "UMT owners delete own images" on storage.objects;
create policy "UMT owners delete own images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and public.is_umt_student()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

do $$
begin
  alter publication supabase_realtime add table public.inquiries;
exception
  when duplicate_object then null;
end $$;
