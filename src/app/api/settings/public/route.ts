// src/app/api/settings/route.ts
import { connection, NextResponse } from 'next/server'
import { DEFAULT_SITE_SETTINGS } from '@/lib/site-settings'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function GET() {
  await connection()
  const supabase = await createSupabaseServerClient()
  try {
    const { data, error } = await supabase
      .from('site_contact_details')
      .select(
        'contact_name, contact_email, contact_phone, contact_address, contact_whatsapp, logo_path, social_facebook, social_instagram, social_twitter, social_linkedin, social_youtube, social_tiktok'
      )
      .maybeSingle()
    if (error) throw error

    return NextResponse.json({
      contactName: data?.contact_name ?? DEFAULT_SITE_SETTINGS.contactName,
      contactEmail: data?.contact_email ?? DEFAULT_SITE_SETTINGS.contactEmail,
      contactPhone: data?.contact_phone ?? DEFAULT_SITE_SETTINGS.contactPhone,
      contactAddress: data?.contact_address ?? DEFAULT_SITE_SETTINGS.contactAddress,
      contactWhatsapp: data?.contact_whatsapp ?? DEFAULT_SITE_SETTINGS.contactWhatsapp,
      logoPath: data?.logo_path ?? '',
      socialFacebook: data?.social_facebook ?? '',
      socialInstagram: data?.social_instagram ?? '',
      socialTwitter: data?.social_twitter ?? '',
      socialLinkedin: data?.social_linkedin ?? '',
      socialYoutube: data?.social_youtube ?? '',
      socialTiktok: data?.social_tiktok ?? '',
    })
  } catch (error) {
    console.error('Failed to load public contact settings:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}