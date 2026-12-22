# Campus Mart — Database Documentation (`CS431L · ADBMS Lab`)

**Live App:** [umt-campus-mart.vercel.app](https://umt-campus-mart.vercel.app)  
**Repository:** [github.com/hassanAli-x/umt-campus-mart](https://github.com/hassanAli-x/umt-campus-mart)

---

## 1. SQL Run Order

Run the files inside `/database/` in this exact order on a fresh Supabase PostgreSQL database (each file is also mirrored as a saved query in the Supabase SQL Editor):

1. `database/01_schema.sql` — Custom schemas (`audit`, `analytics`), `pgcrypto` extension, and `audit.action_type` ENUM.
2. `database/02_tables.sql` — `CREATE TABLE` definitions (`categories`, `products`, `saved_items`, `inquiries`, `reports`, `audit.activity_logs`) with PKs, FKs (`ON DELETE`), `NOT NULL`, and `DEFAULT`s.
3. `database/03_rules.sql` — Named `UNIQUE` & `CHECK` constraints, non-PK/UNIQUE indexes, RLS policies (`@umt.edu.pk` & admin rules), Storage bucket rules, and Realtime publication.
4. `database/04_queries_views.sql` — Views using Joins (`INNER`, `LEFT`, `SELF`, `FULL OUTER`), `GROUP BY + HAVING`, `COALESCE`, correlated subquery (`EXISTS`), regular CTE (`WITH`), and recursive CTE (`WITH RECURSIVE`).
5. `database/05_logic.sql` — Scalar PL/pgSQL function, table-valued PL/pgSQL function (`RETURNS TABLE`), multi-step `supabase.rpc()` actions with audit logging, and `BEFORE UPDATE` trigger.
6. `database/06_seed.sql` — Hierarchical category seed data (for testing only).

*(Note: If running `04_queries_views.sql` and `05_logic.sql` on an already-populated database, ensure `public.categories` has the `parent_id uuid references public.categories(id)` column from `02_tables.sql`.)*

---

## 2. Requirement Mapping

| Requirement | SQL File | Database Object | Live App Page / Button |
| :--- | :--- | :--- | :--- |
| Custom schemas, extension & ENUM | `database/01_schema.sql` | `audit`, `analytics`, `pgcrypto`, `audit.action_type` | Audit logs written on RPC actions |
| Core tables (PK, FK, `ON DELETE`, `NOT NULL`, `DEFAULT`) | `database/02_tables.sql` | `categories`, `products`, `saved_items`, `inquiries`, `reports`, `audit.activity_logs` | Marketplace, Wishlist, Chat, Profile, Admin |
| Named `CHECK` & `UNIQUE` constraints + RLS | `database/03_rules.sql` | `uq_saved_items_user_product`, `chk_products_price_positive`, `chk_products_condition`, `chk_products_status`, etc. | **Sell Item**, **Wishlist**, **Report this listing** |
| `WITH RECURSIVE`, `SELF JOIN`, `LEFT JOIN`, `COALESCE` | `database/04_queries_views.sql` | `analytics.v_category_hierarchy` / `public.v_category_analytics` | **Reports** navbar tab → *Category Hierarchy Tree* |
| `WITH` CTE, `INNER JOIN`, `GROUP BY`, `HAVING` | `database/04_queries_views.sql` | `analytics.v_category_performance` | **Reports** navbar tab → *With Listings Only (HAVING ≥ 1)* |
| `FULL OUTER JOIN`, Correlated Subquery (`EXISTS`) | `database/04_queries_views.sql` | `analytics.v_spot_activity` / `public.v_listing_insights` | **Reports** navbar tab → *UMT Meetup Spot Activity* |
| Scalar PL/pgSQL function | `database/05_logic.sql` | `public.fn_calculate_campus_savings(p_price, p_condition)` | **Reports** navbar tab → *Est. Student Savings* column |
| Table-valued PL/pgSQL function (`RETURNS TABLE`) | `database/05_logic.sql` | `public.fn_get_category_report(p_min_listings)` | **Reports** navbar tab → *Category Performance Report* (`supabase.rpc`) |
| Multi-step RPC action #1 (update + audit log) | `database/05_logic.sql` | `public.rpc_mark_product_sold(p_product_id, p_is_sold)` | Product Details → **Mark as Sold / Relist** (`supabase.rpc`) |
| Multi-step RPC action #2 (admin review + audit log) | `database/05_logic.sql` | `public.rpc_admin_review_product(p_product_id, p_status)` | **Admin** tab → **Approve / Reject** (`supabase.rpc`) |
| Sample hierarchical seed data | `database/06_seed.sql` | `public.categories` (`parent_id` hierarchy) | **Browse Categories** & **Reports** |
