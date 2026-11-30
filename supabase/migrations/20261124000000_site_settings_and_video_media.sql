create table public.site_settings (
  id boolean primary key default true check (id),
  contact_name text not null default 'Immobilier.cm' check (char_length(contact_name) <= 120),
  contact_email text not null default 'contact@immobilier.cm' check (char_length(contact_email) <= 254),
  contact_phone text not null default '+237 6 99 00 00 00' check (char_length(contact_phone) <= 40),
  contact_address text not null default 'Boulevard de la Liberté, Douala' check (char_length(contact_address) <= 300),
  contact_whatsapp text not null default '' check (char_length(contact_whatsapp) <= 40),
  notification_email text not null default '' check (char_length(notification_email) <= 254),
  notification_phone text not null default '' check (char_length(notification_phone) <= 40),
  email_notifications_enabled boolean not null default false,
  sms_notifications_enabled boolean not null default false,
  resend_from text not null default '' check (char_length(resend_from) <= 254),
  resend_api_key_ciphertext text,
  relaykola_api_key_ciphertext text,
  updated_at timestamptz not null default now()
);

create trigger site_settings_set_updated_at
before update on public.site_settings
for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

create policy "Admins can read site settings"
  on public.site_settings for select to authenticated
  using ((select public.is_admin()));
create policy "Admins can insert site settings"
  on public.site_settings for insert to authenticated
  with check ((select public.is_admin()));
create policy "Admins can update site settings"
  on public.site_settings for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));
grant select, insert, update on public.site_settings to authenticated;

create view public.site_contact_details as
select contact_name, contact_email, contact_phone, contact_address, contact_whatsapp
from public.site_settings;

grant select on public.site_contact_details to anon, authenticated;

update storage.buckets
set file_size_limit = 52428800,
    allowed_mime_types = array[
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/avif',
      'video/mp4',
      'video/webm'
    ]
where id = 'property-media';
