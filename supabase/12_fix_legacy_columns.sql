-- 12. Drop NOT NULL constraints on any legacy columns in public.products
-- Run this in Supabase Dashboard -> SQL Editor.

do $$
declare
  col record;
begin
  for col in
    select column_name
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'products'
      and is_nullable = 'NO'
      and column_name not in ('id', 'created_at')
  loop
    execute format(
      'alter table public.products alter column %I drop not null',
      col.column_name
    );
  end loop;
end $$;
