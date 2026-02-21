# Local Business Directory Template

A white-label, SEO-optimized local business directory. One codebase, unlimited niche sites. Change the config, swap the data, deploy.

## Quick Start

### Prerequisites

You need accounts on:
- [Supabase](https://supabase.com) (free tier)
- [Vercel](https://vercel.com) (free tier)
- [Resend](https://resend.com) (free tier — for lead email notifications)
- [Google Cloud Console](https://console.cloud.google.com) (for Maps Embed API — free)

### Step 1: Clone and Install

```bash
git clone <your-repo-url>
cd directory-template
npm install
```

### Step 2: Set Up Supabase

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase/migrations/001_initial_schema.sql`
3. Go to **Project Settings > API** and copy your URL and keys

### Step 3: Configure Environment

```bash
cp .env.local.example .env.local
```

Open `.env.local` and fill in all values. Each variable is documented in the file.

### Step 4: Run Locally

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000). You should see the homepage with default content.

### Step 5: Seed Sample Data (Optional)

```bash
cd scripts
pip install -r requirements.txt
python seed.py
```

This adds 2 categories, 3 cities, and 5 sample businesses so you can see the site working.

### Step 6: Scrape Real Data

```bash
python scraper.py --query "botox clinics" --city "Miami, FL" --limit 50
```

The scraper will show the estimated API cost and ask for confirmation before making any calls. Output goes to `businesses.csv`.

### Step 7: Import Data

1. Go to `/admin-login` and enter your admin password
2. Navigate to **Categories** — add your categories
3. Navigate to **Cities** — add your target cities
4. Navigate to **Import** — upload your CSV file
5. Map the columns and import

### Step 8: Configure Your Site

Go to `/admin/config` and set:
- Site name, tagline, and logo
- Brand colors
- Hero headline and subheadline
- Google Analytics ID
- Contact email
- GoHighLevel webhook URL (if using)

### Step 9: Deploy to Vercel

```bash
npx vercel --prod
```

Or connect your GitHub repo to Vercel for auto-deploy.

### Step 10: Launch Checklist

- [ ] Add your custom domain in Vercel
- [ ] Submit sitemap.xml to Google Search Console
- [ ] Verify Google Analytics is tracking
- [ ] Test the lead form on a business listing page
- [ ] Test the site on mobile (check click-to-call, map, forms)
- [ ] Review all page titles and descriptions in the admin

---

## Repeating for a New Niche

1. Create a new Supabase project
2. Run the migration SQL
3. Clone the repo (or deploy from the same repo with different env vars)
4. Update `.env.local` with new Supabase credentials
5. Run the scraper for your new niche
6. Import data via admin
7. Configure branding in admin
8. Deploy to Vercel with a new domain

---

## Project Structure

```
app/                    → Next.js pages and API routes
  [category]/           → Category pages
  [category]/[city]/    → Category+City "money pages"
  [category]/[city]/[slug]/ → Business listing pages
  city/[city]/          → City pages
  search/               → Search results
  admin/                → Admin dashboard (all pages)
  api/                  → API routes (lead, search, auth, revalidate)
components/             → Reusable UI components
lib/                    → Shared utilities (Supabase clients, config, SEO, email, webhook)
config/                 → Default site configuration
scripts/                → Python scraper and seed scripts
supabase/migrations/    → Database schema
```

## Tech Stack

- **Next.js 16** (App Router, TypeScript)
- **Tailwind CSS 4**
- **Supabase** (Postgres database)
- **Resend** (transactional email)
- **Vercel** (deployment)

## SEO Features

- Server-side rendered pages (ISR) — Googlebot sees full HTML
- JSON-LD structured data (LocalBusiness, BreadcrumbList, FAQPage, ItemList)
- Dynamic sitemap.xml with thin-content filtering
- Unique meta titles/descriptions on every page
- Internal linking web (related cities, categories, businesses)
- Dynamic year in titles (auto-updates)

## Cost

All services run on free tiers:
- Vercel: 100GB bandwidth/month
- Supabase: 500MB database
- Resend: 3,000 emails/month
- Google Maps Embed: unlimited
- Google Places API: $200/month free credit (scraper only)
