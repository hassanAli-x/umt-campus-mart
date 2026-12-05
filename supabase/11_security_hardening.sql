-- 11. Pre-launch Security Hardening for Campus Mart (UMT)
-- Run this in Supabase Dashboard -> SQL Editor.

-- 1. Restrict public.products SELECT to signed-in @umt.edu.pk students
-- (Prevents anonymous scraping of student phone numbers and emails)
drop policy if exists "Products are publicly readable" on public.products;
create policy "UMT students can view products"
  on public.products for select
  to authenticated
  using (public.is_umt_student());

-- 2. Add input length & safety constraints on public.products
do $$
begin
  alter table public.products
    add constraint products_title_len check (char_length(trim(title)) between 2 and 120);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products
    add constraint products_desc_len check (char_length(description) <= 2000);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products
    add constraint products_images_max check (images is null or coalesce(array_length(images, 1), 0) <= 4);
exception when duplicate_object then null;
end $$;

do $$
begin
  alter table public.products
    add constraint products_no_base64_image check (image_url is null or image_url not like 'data:%');
exception when duplicate_object then null;
end $$;

-- 3. Tighten inquiries INSERT policy (prevent email spoofing & empty/huge spam)
drop policy if exists "UMT students can send chat messages" on public.inquiries;
create policy "UMT students can send chat messages"
  on public.inquiries for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and public.is_umt_student()
    and sender_email = coalesce(auth.jwt() ->> 'email', '')
    and char_length(trim(message)) between 1 and 1000
  );

-- 4. Prevent duplicate report spam on the same listing
do $$
begin
  alter table public.reports
    add constraint reports_unique_per_user unique (product_id, reporter_id);
exception when duplicate_object then null;
end $$;

-- 5. Harden product-images storage bucket (2 MB max, images only, owner-folder only)
update storage.buckets
set
  file_size_limit = 2097152,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
where id = 'product-images';

drop policy if exists "UMT students can upload product images" on storage.objects;
drop policy if exists "Authenticated users can upload product images" on storage.objects;
create policy "UMT students can upload to their own folder"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and public.is_umt_student()
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "UMT owners can delete their own images" on storage.objects;
create policy "UMT owners can delete their own images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and public.is_umt_student()
    and (storage.foldername(name))[1] = auth.uid()::text
  );
