# Campus Mart — UMT Student Marketplace

A peer-to-peer marketplace built exclusively for **University of Management and Technology (UMT), Lahore** students to buy, sell, and trade textbooks, electronics, furniture, and campus essentials safely.

**Live Demo:** [umt-campus-mart.vercel.app](https://umt-campus-mart.vercel.app)

---

## Features

- **UMT-Only Access (`@umt.edu.pk`)** — Enforced on both the React frontend and Supabase Row Level Security (RLS) policies, with sign-up, sign-in, and password reset flows.
- **Browse, Search & Filter** — Search listings by keyword and filter by category, price range, condition (`Box Packed`, `Like New`, `Good`, `Fair`), and UMT meetup spots (`UMT Library`, `Main Building`, `Main Building Cafe Shop`, `SDT`, `SEN Building`, `CB1 Building`, `CB2`, `Masjid`, `Main Gate`).
- **Multi-Photo Upload & Camera Capture** — Upload up to 4 images via drag-and-drop, file picker, or live device camera, compressed in-browser and stored in Supabase Storage.
- **Real-Time Buyer & Seller Chat** — Two-way messaging powered by Supabase Realtime (`inquiries`), plus one-tap WhatsApp and contact copy options.
- **Seller Management & Safety** — Edit listings, mark items as **Sold** (tracked in the student profile), share direct listing links (`?item=<id>`), save items to a wishlist, and report suspicious ads.
- **Responsive Design** — Desktop sidebar filters and mobile-first layout with a fixed bottom navigation bar.

---

## Tech Stack

- **Frontend:** React 19, Vite 8, CSS3
- **Backend & Database:** Supabase (PostgreSQL, Row Level Security, Auth, Realtime, Storage)
- **Email SMTP:** Brevo Custom SMTP for Supabase Auth
- **Deployment:** Vercel

---

## Local Setup

1. **Clone the repository**
   ```bash
   git clone https://github.com/hassanAli-x/umt-campus-mart.git
   cd umt-campus-mart
   npm install
   ```

2. **Configure environment variables**
   Create a `.env` file in the project root:
   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
   ```

3. **Set up Supabase**
   Run the SQL scripts in `supabase/` in order (`01_categories.sql` through `13_fix_condition_check.sql`) inside your **Supabase Dashboard → SQL Editor**.

4. **Run the development server**
   ```bash
   npm run dev
   ```

---

## About Me

**Hassan Ali**
Student & Developer at the University of Management and Technology (UMT), Lahore.
Building practical web applications for campus communities.

- **GitHub:** [github.com/hassanAli-x](https://github.com/hassanAli-x)
- **Portfolio:** [hassan-ali-portfolio-x.vercel.app](https://hassan-ali-portfolio-x.vercel.app/)
