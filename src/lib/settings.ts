import 'server-only'

import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import type { Database, SiteSettingsRow } from '@/types/database'
import { DEFAULT_SITE_SETTINGS } from '@/lib/site-settings'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export type SiteSettingsInsert = Omit<SiteSettingsRow, 'updated_at'>

export const DEFAULT_SETTINGS_ROW: SiteSettingsInsert = {
  id: true,
  contact_name: DEFAULT_SITE_SETTINGS.contactName,
  contact_email: DEFAULT_SITE_SETTINGS.contactEmail,
  contact_phone: DEFAULT_SITE_SETTINGS.contactPhone,
  contact_address: DEFAULT_SITE_SETTINGS.contactAddress,
  contact_whatsapp: DEFAULT_SITE_SETTINGS.contactWhatsapp,
  notification_email: '',
  notification_phone: '',
  email_notifications_enabled: false,
  sms_notifications_enabled: false,
  resend_from: '',
  resend_api_key_ciphertext: null,
  relaykola_api_key_ciphertext: null,
  brevo_api_key_ciphertext: null,
  email_provider: 'resend',
  social_facebook: '',
  social_instagram: '',
  social_twitter: '',
  social_linkedin: '',
  social_youtube: '',
  social_tiktok: '',
}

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

export async function getNotificationSettings() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secretKey = process.env.SUPABASE_SECRET_KEY
  if (!url || !secretKey) {
    throw new Error(
      'NEXT_PUBLIC_SUPABASE_URL and server-only SUPABASE_SECRET_KEY must be configured for notifications.'
    )
  }

  const supabase = createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', true)
    .maybeSingle()
  if (error) throw error
  return data ?? DEFAULT_SETTINGS_ROW
}

function getEncryptionKey() {
  const encoded = process.env.SETTINGS_ENCRYPTION_KEY
  if (!encoded) {
    throw new Error(
      'SETTINGS_ENCRYPTION_KEY must be configured before saving provider credentials.'
    )
  }
  const key = Buffer.from(encoded, 'base64')
  if (key.length !== 32) {
    throw new Error('SETTINGS_ENCRYPTION_KEY must be a base64-encoded 32-byte key.')
  }
  return key
}

export function encryptSettingSecret(secret: string) {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', getEncryptionKey(), iv)
  const ciphertext = Buffer.concat([
    cipher.update(secret, 'utf8'),
    cipher.final(),
  ])
  return `v1:${iv.toString('base64')}:${cipher.getAuthTag().toString('base64')}:${ciphertext.toString('base64')}`
}

export function decryptSettingSecret(encrypted: string) {
  const [version, iv, authTag, ciphertext] = encrypted.split(':')
  if (version !== 'v1' || !iv || !authTag || !ciphertext) {
    throw new Error('Stored provider credential has an unsupported format.')
  }
  const decipher = createDecipheriv(
    'aes-256-gcm',
    getEncryptionKey(),
    Buffer.from(iv, 'base64')
  )
  decipher.setAuthTag(Buffer.from(authTag, 'base64'))
  return Buffer.concat([
    decipher.update(Buffer.from(ciphertext, 'base64')),
    decipher.final(),
  ]).toString('utf8')
}
