-- 06. Restrict Campus Mart actions to verified @umt.edu.pk emails
-- Run this in Supabase Dashboard -> SQL Editor.

create or replace function public.is_umt_student()
returns boolean
language sql
stable
as $$
  select coalesce(auth.jwt() ->> 'email', '') ilike '%@umt.edu.pk';
$$;

-- Products: only @umt.edu.pk users can create, update, or delete
drop policy if exists "Authenticated users can create products" on public.products;
create policy "UMT students can create products"
  on public.products for insert
  to authenticated
  with check (auth.uid() = user_id and public.is_umt_student());

drop policy if exists "Owners can update their products" on public.products;
create policy "UMT owners can update their products"
  on public.products for update
  to authenticated
  using (auth.uid() = user_id and public.is_umt_student())
  with check (auth.uid() = user_id and public.is_umt_student());

drop policy if exists "Owners can delete their products" on public.products;
create policy "UMT owners can delete their products"
  on public.products for delete
  to authenticated
  using (auth.uid() = user_id and public.is_umt_student());

-- Saved Items: only @umt.edu.pk users
drop policy if exists "Users can save items" on public.saved_items;
create policy "UMT students can save items"
  on public.saved_items for insert
  to authenticated
  with check (auth.uid() = user_id and public.is_umt_student());

-- Inquiries: only @umt.edu.pk users
drop policy if exists "Authenticated users can send inquiries" on public.inquiries;
create policy "UMT students can send inquiries"
  on public.inquiries for insert
  to authenticated
  with check (auth.uid() = sender_id and public.is_umt_student());

-- Storage: only @umt.edu.pk users can upload product images
drop policy if exists "Authenticated users can upload product images" on storage.objects;
create policy "UMT students can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_umt_student());
