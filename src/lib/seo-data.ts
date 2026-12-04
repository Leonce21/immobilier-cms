import 'server-only'

import { cacheLife } from 'next/cache'
import { createSupabasePublicClient } from '@/lib/supabase/public'
import { DEFAULT_SITE_SETTINGS, type PublicSiteSettings } from '@/lib/site-settings'
import { isPubliclyVisible, type PropertyStatus } from '@/lib/property-status'
import type { NewsRow, PropertyRow } from '@/types/database'

const SLUG = /^[a-z0-9-]{1,240}$/

export async function getAgencyProfile(): Promise<PublicSiteSettings> {
  'use cache'
  cacheLife('minutes')

  try {
    const { data } = await createSupabasePublicClient()
      .from('site_contact_details')
      .select('*')
      .maybeSingle()
    if (!data) return DEFAULT_SITE_SETTINGS
    return {
      contactName: data.contact_name || DEFAULT_SITE_SETTINGS.contactName,
      contactEmail: data.contact_email,
      contactPhone: data.contact_phone,
      contactAddress: data.contact_address,
      contactWhatsapp: data.contact_whatsapp,
      logoPath: data.logo_path ?? '',
      socialFacebook: data.social_facebook,
      socialInstagram: data.social_instagram,
      socialTwitter: data.social_twitter,
      socialLinkedin: data.social_linkedin,
      socialYoutube: data.social_youtube,
      socialTiktok: data.social_tiktok,
    }
  } catch {
    return DEFAULT_SITE_SETTINGS
  }
}

export async function getPropertyBySlug(slug: string): Promise<PropertyRow | null> {
  'use cache'
  cacheLife('minutes')

  if (!SLUG.test(slug)) return null
  try {
    const { data } = await createSupabasePublicClient()
      .from('properties')
      .select('*')
      .eq('slug', slug)
      .maybeSingle()
    if (!data || !isPubliclyVisible(data.status as PropertyStatus)) return null
    return data
  } catch {
    return null
  }
}

export async function getNewsBySlug(slug: string): Promise<NewsRow | null> {
  'use cache'
  cacheLife('minutes')

  if (!SLUG.test(slug)) return null
  try {
    const { data } = await createSupabasePublicClient()
      .from('news')
      .select('*')
      .eq('slug', slug)
      .eq('published', true)
      .maybeSingle()
    return data ?? null
  } catch {
    return null
  }
}