-- ============================================
-- White-Label Local Business Directory Schema
-- ============================================

-- Enable UUID generation
create extension if not exists "uuid-ossp";

-- ============================================
-- Categories
-- ============================================
create table categories (
  id uuid primary key default uuid_generate_v4(),
  slug varchar not null unique,
  name varchar not null,
  description text,
  long_description text,
  icon varchar,
  meta_title varchar,
  meta_description varchar,
  display_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_categories_slug on categories(slug);
create index idx_categories_display_order on categories(display_order);

-- ============================================
-- Cities
-- ============================================
create table cities (
  id uuid primary key default uuid_generate_v4(),
  slug varchar not null unique,
  name varchar not null,
  state varchar not null,
  state_abbr varchar(2) not null,
  country varchar default 'US',
  lat decimal,
  lng decimal,
  population int,
  intro_copy text,
  neighborhoods jsonb default '[]',
  meta_title varchar,
  meta_description varchar,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_cities_slug on cities(slug);
create index idx_cities_state on cities(state_abbr);

-- ============================================
-- Businesses
-- ============================================
create table businesses (
  id uuid primary key default uuid_generate_v4(),
  slug varchar not null unique,
  name varchar not null,
  tagline varchar,
  category_id uuid not null references categories(id) on delete restrict,
  city_id uuid not null references cities(id) on delete restrict,
  address varchar,
  lat decimal,
  lng decimal,
  phone varchar,
  website varchar,
  owner_email varchar,
  hours jsonb,
  price_range int check (price_range between 1 and 4),
  description text,
  services jsonb default '[]',
  photos jsonb default '[]',
  rating decimal check (rating between 0 and 5),
  review_count int default 0,
  is_featured boolean default false,
  is_verified boolean default false,
  is_sponsored boolean default false,
  lead_notifications boolean default false,
  ghl_webhook_url varchar,
  last_verified_at timestamptz,
  meta_title varchar,
  meta_description varchar,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_businesses_slug on businesses(slug);
create index idx_businesses_category on businesses(category_id);
create index idx_businesses_city on businesses(city_id);
create index idx_businesses_category_city on businesses(category_id, city_id);
create index idx_businesses_featured on businesses(is_featured) where is_featured = true;
create index idx_businesses_sponsored on businesses(is_sponsored) where is_sponsored = true;
create index idx_businesses_rating on businesses(rating desc nulls last);

-- ============================================
-- Reviews
-- ============================================
create table reviews (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  author_name varchar not null,
  rating int not null check (rating between 1 and 5),
  body text,
  source varchar default 'manual',
  created_at timestamptz default now()
);

create index idx_reviews_business on reviews(business_id);

-- ============================================
-- Leads
-- ============================================
create table leads (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  name varchar not null,
  email varchar not null,
  phone varchar,
  message text,
  created_at timestamptz default now(),
  is_read boolean default false
);

create index idx_leads_business on leads(business_id);
create index idx_leads_created on leads(created_at desc);
create index idx_leads_unread on leads(is_read) where is_read = false;

-- ============================================
-- Claimed Listings
-- ============================================
create table claimed_listings (
  id uuid primary key default uuid_generate_v4(),
  business_id uuid not null references businesses(id) on delete cascade,
  owner_name varchar not null,
  owner_email varchar not null,
  owner_phone varchar,
  message text,
  status varchar default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz default now()
);

create index idx_claimed_listings_status on claimed_listings(status);

-- ============================================
-- Webhook Log
-- ============================================
create table webhook_log (
  id uuid primary key default uuid_generate_v4(),
  lead_id uuid not null references leads(id) on delete cascade,
  webhook_url varchar not null,
  status varchar not null check (status in ('success', 'failed')),
  error_message text,
  payload jsonb,
  attempted_at timestamptz default now()
);

create index idx_webhook_log_lead on webhook_log(lead_id);
create index idx_webhook_log_failed on webhook_log(status) where status = 'failed';

-- ============================================
-- Site Config (key-value store)
-- ============================================
create table site_config (
  key varchar primary key,
  value text not null,
  updated_at timestamptz default now()
);

-- Insert default config values
insert into site_config (key, value) values
  ('site_name', 'Local Directory'),
  ('tagline', 'Find the best local businesses near you'),
  ('logo_url', ''),
  ('favicon_url', ''),
  ('primary_color', '#1e293b'),
  ('accent_color', '#3b82f6'),
  ('background_color', '#ffffff'),
  ('text_color', '#0f172a'),
  ('hero_headline', 'Find the Best Local Businesses'),
  ('hero_subheadline', 'Browse trusted, verified businesses in your area'),
  ('hero_image_url', ''),
  ('ga_measurement_id', ''),
  ('contact_email', ''),
  ('footer_text', ''),
  ('primary_category', ''),
  ('trust_bar_text', ''),
  ('resend_from_email', ''),
  ('admin_notification_email', ''),
  ('ghl_webhook_url', '');

-- ============================================
-- Static Pages
-- ============================================
create table static_pages (
  id uuid primary key default uuid_generate_v4(),
  slug varchar not null unique,
  title varchar not null,
  content text not null default '',
  meta_title varchar,
  meta_description varchar,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_static_pages_slug on static_pages(slug);

-- Insert default static pages
insert into static_pages (slug, title, content) values
  ('about', 'About Us', 'Welcome to our directory. We help you find the best local businesses.'),
  ('contact', 'Contact Us', 'Get in touch with us.'),
  ('advertise', 'Advertise With Us', 'Promote your business on our directory.'),
  ('privacy', 'Privacy Policy', 'Your privacy matters to us.');

-- ============================================
-- Row Level Security
-- ============================================

-- Public read access for all public tables
alter table categories enable row level security;
alter table cities enable row level security;
alter table businesses enable row level security;
alter table reviews enable row level security;
alter table site_config enable row level security;
alter table static_pages enable row level security;
alter table leads enable row level security;
alter table claimed_listings enable row level security;
alter table webhook_log enable row level security;

-- Public SELECT policies
create policy "Public read categories" on categories for select using (true);
create policy "Public read cities" on cities for select using (true);
create policy "Public read businesses" on businesses for select using (true);
create policy "Public read reviews" on reviews for select using (true);
create policy "Public read site_config" on site_config for select using (true);
create policy "Public read static_pages" on static_pages for select using (true);

-- Leads: public can insert (form submissions), only service role can read
create policy "Public insert leads" on leads for insert with check (true);
create policy "Service role read leads" on leads for select using (false);

-- Claimed listings: public can insert, only service role can read
create policy "Public insert claimed_listings" on claimed_listings for insert with check (true);
create policy "Service role read claimed_listings" on claimed_listings for select using (false);

-- Webhook log: only service role
create policy "Service role webhook_log" on webhook_log for all using (false);

-- ============================================
-- Updated_at trigger function
-- ============================================
create or replace function update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at before update on businesses
  for each row execute function update_updated_at();

create trigger set_updated_at before update on categories
  for each row execute function update_updated_at();

create trigger set_updated_at before update on cities
  for each row execute function update_updated_at();

create trigger set_updated_at before update on static_pages
  for each row execute function update_updated_at();

create trigger set_updated_at before update on site_config
  for each row execute function update_updated_at();
