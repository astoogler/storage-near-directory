-- Optional field for SEO: "X years serving the {city} community"
alter table businesses
  add column if not exists years_in_business int check (years_in_business is null or (years_in_business >= 1 and years_in_business <= 100));

comment on column businesses.years_in_business is 'Optional. Used in About section copy: "With X years of experience serving the {city} community."';
