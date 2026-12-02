// src/lib/settings.ts
import 'server-only'

import type { SiteSettingsRow } from '@/types/database'
import { DEFAULT_SITE_SETTINGS } from '@/lib/site-settings'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export type SiteSettingsInsert = Omit<SiteSettingsRow, 'updated_at'>

export const DEFAULT_SETTINGS_ROW: SiteSettingsInsert = {
  id: true,
  contact_name: DEFAULT_SITE_SETTINGS.contactName,
  contact_email: DEFAULT_SITE_SETTINGS.contactEmail,
  contact_phone: DEFAULT_SITE_SETTINGS.contactPhone,
  contact_address: DEFAULT_SITE_SETTINGS.contactAddress,
  contact_whatsapp: DEFAULT_SITE_SETTINGS.contactWhatsapp,
  logo_path: '',
  notification_email: '',
  notification_whatsapp: '',
  email_notifications_enabled: false,
  whatsapp_notifications_enabled: false,
  social_facebook: '',
  social_instagram: '',
  social_twitter: '',
  social_linkedin: '',
  social_youtube: '',
  social_tiktok: '',
}

/** Admin-only read (goes through RLS with the admin's session). */
export async function getSiteSettings() {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', true)
    .maybeSingle()
  if (error) throw error
  return data ?? DEFAULT_SETTINGS_ROW
}

export async function saveSiteSettings(settings: SiteSettingsInsert) {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase
    .from('site_settings')
    .upsert(settings, { onConflict: 'id' })
    .select('*')
    .single()
  if (error) throw error
  return data
}

/** Server-side read for anonymous flows (contact form, new requests): service role. */
export async function getNotificationSettings() {
  const supabase = createSupabaseAdminClient()
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', true)
    .maybeSingle()
  if (error) throw error
  return data ?? DEFAULT_SETTINGS_ROW
}