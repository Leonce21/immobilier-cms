-- =============================================================================
-- 20261202000000_notifications_and_branding.sql
--  * Admin-managed logo
--  * E-mail / WhatsApp notification toggles + WhatsApp number
--  * SMS (Relay Kola) removed entirely
--  * Provider credentials now live in env vars (SMTP_*), NOT in the database
--
-- BEFORE APPLYING: delete the two conflicting files
--   supabase/migrations/20261201_settings_brand_whatsapp.sql
--   supabase/migrations/20261201_settings_logo_whatsapp.sql
-- (same version "20261201" twice = duplicate key in schema_migrations, and the
--  second one runs ALTER TABLE on a VIEW, which fails).
-- This file is idempotent, so it is safe even if one of them was applied.
-- =============================================================================

insert into public.site_settings (id) values (true) on conflict (id) do nothing;

-- notification_phone -> notification_whatsapp (the number that receives contact messages)
do $$
begin
  if exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'site_settings' and column_name = 'notification_phone')
     and not exists (
       select 1 from information_schema.columns
       where table_schema = 'public' and table_name = 'site_settings' and column_name = 'notification_whatsapp')
  then
    alter table public.site_settings rename column notification_phone to notification_whatsapp;
  end if;
end $$;

alter table public.site_settings
  add column if not exists notification_whatsapp text not null default '',
  add column if not exists whatsapp_notifications_enabled boolean not null default false,
  add column if not exists logo_path text not null default '';

-- normalise a nullable logo_path created by an earlier draft migration
update public.site_settings set logo_path = '' where logo_path is null;
alter table public.site_settings
  alter column logo_path set default '',
  alter column logo_path set not null;

alter table public.site_settings drop constraint if exists site_settings_logo_path_len;
alter table public.site_settings
  add constraint site_settings_logo_path_len check (char_length(logo_path) <= 120);
alter table public.site_settings drop constraint if exists site_settings_notification_whatsapp_len;
alter table public.site_settings
  add constraint site_settings_notification_whatsapp_len check (char_length(notification_whatsapp) <= 40);

-- Remove SMS + DB-stored provider secrets
alter table public.site_settings
  drop column if exists sms_notifications_enabled,
  drop column if exists relaykola_api_key_ciphertext,
  drop column if exists resend_api_key_ciphertext,
  drop column if exists brevo_api_key_ciphertext,
  drop column if exists resend_from,
  drop column if exists email_provider,
  drop column if exists logo_url;

-- Public view: new column appended at the END (required by CREATE OR REPLACE VIEW)
create or replace view public.site_contact_details as
select contact_name, contact_email, contact_phone, contact_address, contact_whatsapp,
       social_facebook, social_instagram, social_twitter, social_linkedin,
       social_youtube, social_tiktok,
       logo_path
from public.site_settings;

grant select on public.site_contact_details to anon, authenticated;