-- ============================================
-- Homepage FAQs (admin-editable per vertical)
-- ============================================
create table homepage_faqs (
  id uuid primary key default uuid_generate_v4(),
  question varchar not null,
  answer text not null,
  display_order int default 0,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index idx_homepage_faqs_order on homepage_faqs(display_order);

-- RLS: public read, service role write
alter table homepage_faqs enable row level security;
create policy "Public read homepage_faqs" on homepage_faqs for select using (true);

-- Add og_image_url to site config
insert into site_config (key, value) values ('og_image_url', '')
  on conflict (key) do nothing;

-- Updated_at trigger
create trigger set_updated_at before update on homepage_faqs
  for each row execute function update_updated_at();
