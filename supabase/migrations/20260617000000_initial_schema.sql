create extension if not exists pgcrypto;

do $$
begin
  if exists (select 1 from storage.buckets where id = 'property-media') then
    raise exception 'The property-media bucket already exists; inspect its contents and policies before applying this migration.';
  end if;
end;
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'ADMIN';
$$;

create table public.properties (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique,
  description text not null default '' check (char_length(description) <= 10000),
  price integer not null check (price >= 0),
  deposit integer check (deposit is null or deposit >= 0),
  type text not null check (type in ('APPARTMENT', 'HOUSE', 'ROOM', 'LAND', 'COMMERCIAL', 'STUDIO')),
  category text not null check (category in ('RENT_UNFURNISHED', 'RENT_FURNISHED', 'FOR_SALE', 'NO_COMMISSION')),
  city text not null check (city in ('Yaoundé', 'Douala')),
  neighborhood text not null default '' check (char_length(neighborhood) <= 200),
  address text not null default '' check (char_length(address) <= 300),
  bedrooms integer not null default 0 check (bedrooms >= 0),
  bathrooms integer not null default 0 check (bathrooms >= 0),
  surface integer not null default 0 check (surface >= 0),
  status text not null default 'AVAILABLE' check (status in ('AVAILABLE', 'RENTED', 'SOLD')),
  featured boolean not null default false,
  images text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.news (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique,
  excerpt text not null default '' check (char_length(excerpt) <= 500),
  content text not null default '' check (char_length(content) <= 50000),
  image_path text not null default '',
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.property_requests (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.properties(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) <= 254),
  phone text not null check (char_length(phone) between 5 and 30),
  message text not null check (char_length(message) between 1 and 5000),
  status text not null default 'PENDING' check (status in ('PENDING', 'CONTACTED', 'CLOSED')),
  created_at timestamptz not null default now()
);

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 100),
  email text not null check (char_length(email) <= 254),
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 1 and 5000),
  created_at timestamptz not null default now()
);

create index properties_public_listing_idx
  on public.properties (created_at desc)
  where status = 'AVAILABLE';
create index properties_featured_idx
  on public.properties (created_at desc)
  where featured and status = 'AVAILABLE';
create index properties_filters_idx on public.properties (city, category, type, price);
create index news_published_idx on public.news (created_at desc) where published;
create index property_requests_created_idx on public.property_requests (created_at desc);
create index property_requests_property_id_idx on public.property_requests (property_id);
create index contact_messages_created_idx on public.contact_messages (created_at desc);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger properties_set_updated_at
before update on public.properties
for each row execute function public.set_updated_at();

create trigger news_set_updated_at
before update on public.news
for each row execute function public.set_updated_at();

alter table public.properties enable row level security;
alter table public.news enable row level security;
alter table public.property_requests enable row level security;
alter table public.contact_messages enable row level security;

create policy "Public can read available properties"
  on public.properties for select to anon, authenticated
  using (status = 'AVAILABLE' or (select public.is_admin()));
create policy "Admins can insert properties"
  on public.properties for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update properties"
  on public.properties for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete properties"
  on public.properties for delete to authenticated
  using ((select public.is_admin()));

create policy "Public can read published news"
  on public.news for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy "Admins can insert news"
  on public.news for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update news"
  on public.news for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete news"
  on public.news for delete to authenticated
  using ((select public.is_admin()));

create policy "Public can submit property requests"
  on public.property_requests for insert to anon, authenticated
  with check (
    status = 'PENDING'
    and (
      property_id is null
      or exists (
        select 1 from public.properties p
        where p.id = property_id and p.status = 'AVAILABLE'
      )
    )
  );
create policy "Admins can read property requests"
  on public.property_requests for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can update property requests"
  on public.property_requests for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
create policy "Admins can delete property requests"
  on public.property_requests for delete to authenticated
  using ((select public.is_admin()));

create policy "Public can submit contact messages"
  on public.contact_messages for insert to anon, authenticated
  with check (true);
create policy "Admins can read contact messages"
  on public.contact_messages for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can delete contact messages"
  on public.contact_messages for delete to authenticated
  using ((select public.is_admin()));

grant select on public.properties, public.news to anon, authenticated;
grant insert, update, delete on public.properties, public.news to authenticated;
grant insert on public.property_requests, public.contact_messages to anon, authenticated;
grant select, update, delete on public.property_requests to authenticated;
grant select, delete on public.contact_messages to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'property-media',
  'property-media',
  true,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']
);

create policy "Public can read property media"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'property-media');
create policy "Admins can upload property media"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'property-media' and (select public.is_admin()));
create policy "Admins can update property media"
  on storage.objects for update to authenticated
  using (bucket_id = 'property-media' and (select public.is_admin()))
  with check (bucket_id = 'property-media' and (select public.is_admin()));
create policy "Admins can delete property media"
  on storage.objects for delete to authenticated
  using (bucket_id = 'property-media' and (select public.is_admin()));

grant execute on function public.is_admin() to anon, authenticated;
