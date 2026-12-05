-- 07. Enable two-way Real-Time Chat on public.inquiries
-- Run this in Supabase Dashboard -> SQL Editor.

alter table public.inquiries
  add column if not exists recipient_id uuid references auth.users (id) on delete cascade;

alter table public.inquiries
  add column if not exists sender_name text default '';

drop policy if exists "Senders and sellers can view inquiries" on public.inquiries;
create policy "Participants can view their chat messages"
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

drop policy if exists "UMT students can send inquiries" on public.inquiries;
drop policy if exists "Authenticated users can send inquiries" on public.inquiries;
create policy "UMT students can send chat messages"
  on public.inquiries for insert
  to authenticated
  with check (
    auth.uid() = sender_id
    and coalesce(auth.jwt() ->> 'email', '') ilike '%@umt.edu.pk'
  );

-- Enable Supabase Realtime for inquiries
do $$
begin
  alter publication supabase_realtime add table public.inquiries;
exception
  when duplicate_object then null;
end $$;
