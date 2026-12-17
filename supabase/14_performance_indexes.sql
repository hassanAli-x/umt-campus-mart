-- 14. Performance indexes for scaling to 1,000+ UMT users
-- Run this in Supabase Dashboard -> SQL Editor.

create index if not exists idx_products_active_created
  on public.products (is_sold, created_at desc);

create index if not exists idx_products_category
  on public.products (category);

create index if not exists idx_products_user_id
  on public.products (user_id);

create index if not exists idx_inquiries_sender
  on public.inquiries (sender_id, created_at asc);

create index if not exists idx_inquiries_recipient
  on public.inquiries (recipient_id, created_at asc);

create index if not exists idx_saved_items_user
  on public.saved_items (user_id);
