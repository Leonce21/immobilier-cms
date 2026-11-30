-- =============================================================================
-- 20261126000000_consolidated_upgrade.sql
-- 1) 42501 fix  2) property status workflow  3) settings: email provider + socials
-- 4) lookup tables (categories, types, cities, price ranges) + seeds
-- =============================================================================

-- 1) FIX 42501 ----------------------------------------------------------------
grant update on public.contact_messages to authenticated;

-- 2) PROPERTY STATUS WORKFLOW --------------------------------------------------
-- 2.1 widen allowed statuses (old column CHECK locked status to 3 values)
alter table public.properties drop constraint if exists properties_status_check;
alter table public.properties
  add constraint properties_status_check
  check (status in ('DRAFT', 'AVAILABLE', 'RESERVED', 'RENTED', 'SOLD', 'ARCHIVED'));

-- 2.2 free the type / category / city columns from hardcoded CHECKs (managed by lookup CRUD now)
alter table public.properties drop constraint if exists properties_type_check;
alter table public.properties drop constraint if exists properties_category_check;
alter table public.properties drop constraint if exists properties_city_check;

-- 2.3 status columns
alter table public.properties
  add column if not exists availability_date date,
  add column if not exists status_note text,
  add column if not exists status_updated_at timestamptz;

-- 2.4 visibility mirror (PUBLIC | HIDDEN | ARCHIVED), derived from status
do $$ begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'properties' and column_name = 'visibility'
  ) then
    alter table public.properties
      add column visibility text not null default 'PUBLIC'
      check (visibility in ('PUBLIC', 'HIDDEN', 'ARCHIVED'));
  end if;
end $$;

update public.properties
  set visibility = case
    when status = 'DRAFT' then 'HIDDEN'
    when status = 'ARCHIVED' then 'ARCHIVED'
    else 'PUBLIC'
  end;

-- 2.5 status history (audit trail)
create table if not exists public.property_status_history (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  from_status text,
  to_status text not null,
  note text,
  changed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.property_status_history enable row level security;
drop policy if exists "Admins can read status history" on public.property_status_history;
create policy "Admins can read status history"
  on public.property_status_history for select to authenticated
  using ((select public.is_admin()));
drop policy if exists "Admins can insert status history" on public.property_status_history;
create policy "Admins can insert status history"
  on public.property_status_history for insert to authenticated
  with check ((select public.is_admin()));
grant select, insert on public.property_status_history to authenticated;

-- 2.6 availability alerts ("Être alerté" on rented/sold biens)
create table if not exists public.availability_alerts (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  email text not null check (char_length(email) <= 160),
  notified_at timestamptz,
  created_at timestamptz not null default now(),
  constraint availability_alerts_property_email_unique unique (property_id, email)
);
create index if not exists availability_alerts_pending_idx
  on public.availability_alerts (property_id) where notified_at is null;
alter table public.availability_alerts enable row level security;
drop policy if exists "Public can subscribe to availability alerts" on public.availability_alerts;
create policy "Public can subscribe to availability alerts"
  on public.availability_alerts for insert to anon, authenticated with check (true);
drop policy if exists "Admins can manage availability alerts" on public.availability_alerts;
create policy "Admins can manage availability alerts"
  on public.availability_alerts for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
grant insert on public.availability_alerts to anon, authenticated;
grant select, update, delete on public.availability_alerts to authenticated;

-- 2.7 public reads: keep RESERVED / RENTED / SOLD reachable via direct link
--     (badge + alert CTA), hide DRAFT / ARCHIVED — admins see everything.
drop policy if exists "Public can read available properties" on public.properties;
create policy "Public can read listed properties"
  on public.properties for select to anon, authenticated
  using (status not in ('DRAFT', 'ARCHIVED') or (select public.is_admin()));

-- 3) SITE SETTINGS : email provider + social networks --------------------------
alter table public.site_settings
  add column if not exists email_provider text not null default 'resend'
    check (email_provider in ('supabase', 'resend', 'brevo')),
  add column if not exists brevo_api_key_ciphertext text,
  add column if not exists social_facebook  text not null default '' check (char_length(social_facebook)  <= 255),
  add column if not exists social_instagram text not null default '' check (char_length(social_instagram) <= 255),
  add column if not exists social_twitter   text not null default '' check (char_length(social_twitter)   <= 255),
  add column if not exists social_linkedin  text not null default '' check (char_length(social_linkedin)  <= 255),
  add column if not exists social_youtube   text not null default '' check (char_length(social_youtube)   <= 255),
  add column if not exists social_tiktok    text not null default '' check (char_length(social_tiktok)    <= 255);

alter table public.site_settings drop column if exists brevo_from;

create or replace view public.site_contact_details as
select contact_name, contact_email, contact_phone, contact_address, contact_whatsapp,
       social_facebook, social_instagram, social_twitter, social_linkedin, social_youtube, social_tiktok
from public.site_settings;
grant select on public.site_contact_details to anon, authenticated;

-- 4) LOOKUP TABLES (reset to canonical shape + seeds) ---------------------------
drop table if exists public.price_ranges cascade;
drop table if exists public.property_categories cascade;
drop table if exists public.property_types cascade;
drop table if exists public.cities cascade;

create table public.property_categories (
  id uuid primary key default gen_random_uuid(),
  value text not null unique check (char_length(value) between 1 and 80),
  label text not null check (char_length(label) between 1 and 80),
  description text,
  icon text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.property_types (
  id uuid primary key default gen_random_uuid(),
  value text not null unique check (char_length(value) between 1 and 80),
  label text not null check (char_length(label) between 1 and 80),
  description text,
  icon text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.cities (
  id uuid primary key default gen_random_uuid(),
  value text not null unique check (char_length(value) between 1 and 80),
  label text not null check (char_length(label) between 1 and 80),
  region text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.price_ranges (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 1 and 80),
  min_amount bigint not null default 0 check (min_amount >= 0),
  max_amount bigint check (max_amount is null or max_amount >= 0),
  currency text not null default 'XAF',
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger property_categories_set_updated_at
  before update on public.property_categories for each row execute function public.set_updated_at();
create trigger property_types_set_updated_at
  before update on public.property_types for each row execute function public.set_updated_at();
create trigger cities_set_updated_at
  before update on public.cities for each row execute function public.set_updated_at();
create trigger price_ranges_set_updated_at
  before update on public.price_ranges for each row execute function public.set_updated_at();

do $$
declare t text;
begin
  foreach t in array array['property_categories', 'property_types', 'cities', 'price_ranges'] loop
    execute format('grant select on public.%I to anon, authenticated', t);
    execute format('grant insert, update, delete on public.%I to authenticated', t);
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists %I on public.%I', t || '_select_public', t);
    execute format('create policy %I on public.%I for select to anon using (active = true)', t || '_select_public', t);
    execute format('drop policy if exists %I on public.%I', t || '_admin_all', t);
    execute format('create policy %I on public.%I for all to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t || '_admin_all', t);
  end loop;
end $$;

-- Seeds (values = codes already stored in your existing biens)
insert into public.property_types (value, label, sort_order) values
  ('APPARTMENT', 'Appartement', 1),
  ('HOUSE', 'Maison', 2),
  ('ROOM', 'Chambre', 3),
  ('LAND', 'Terrain', 4),
  ('COMMERCIAL', 'Local commercial', 5),
  ('STUDIO', 'Studio', 6)
on conflict (value) do nothing;

insert into public.property_categories (value, label, description, sort_order) values
  ('RENT_UNFURNISHED', 'Non meublé', 'Des maisons ou appartements à louer non meublés, avec des prix plus abordables.', 1),
  ('RENT_FURNISHED', 'Meublé', 'Des maisons ou appartements à louer avec tout l''équipement nécessaire pour s''installer rapidement.', 2),
  ('FOR_SALE', 'À vendre', 'Découvrez des biens d''exception à vendre : des propriétés clé en main à des prix attractifs.', 3),
  ('NO_COMMISSION', 'Sans commission', 'Louez directement auprès des propriétaires, sans intermédiaire et sans frais cachés.', 4)
on conflict (value) do nothing;

insert into public.cities (value, label, region, sort_order) values
  ('Yaoundé', 'Yaoundé', 'Centre', 1),
  ('Douala', 'Douala', 'Littoral', 2),
  ('Buea', 'Buea', 'Sud-Ouest', 3),
  ('Limbe', 'Limbe', 'Sud-Ouest', 4),
  ('Kribi', 'Kribi', 'Sud', 5),
  ('Bafoussam', 'Bafoussam', 'Ouest', 6),
  ('Bamenda', 'Bamenda', 'Nord-Ouest', 7),
  ('Garoua', 'Garoua', 'Nord', 8),
  ('Ngaoundéré', 'Ngaoundéré', 'Adamaoua', 9),
  ('Ebolowa', 'Ebolowa', 'Sud', 10)
on conflict (value) do nothing;

insert into public.price_ranges (label, min_amount, max_amount, sort_order) values
  ('Moins de 50 000 FCFA', 0, 50000, 1),
  ('50 000 – 100 000 FCFA', 50000, 100000, 2),
  ('100 000 – 250 000 FCFA', 100000, 250000, 3),
  ('250 000 – 500 000 FCFA', 250000, 500000, 4),
  ('500 000 – 1 000 000 FCFA', 500000, 1000000, 5),
  ('1 000 000 – 5 000 000 FCFA', 1000000, 5000000, 6),
  ('5 000 000 – 10 000 000 FCFA', 5000000, 10000000, 7),
  ('Plus de 10 000 000 FCFA', 10000000, null, 8);