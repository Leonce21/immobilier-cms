// src/app/api/settings/route.ts
import { connection, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { isEmailConfigured } from '@/lib/email'
import {
  DEFAULT_SETTINGS_ROW,
  getSiteSettings,
  saveSiteSettings,
  type SiteSettingsInsert,
} from '@/lib/settings'
import { parseRequestBody, siteSettingsSchema } from '@/lib/validation'

export async function GET() {
  await connection()
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const s = await getSiteSettings()
    return NextResponse.json({
      contactName: s.contact_name,
      contactEmail: s.contact_email,
      contactPhone: s.contact_phone,
      contactAddress: s.contact_address,
      contactWhatsapp: s.contact_whatsapp,
      logoPath: s.logo_path ?? '',
      notificationEmail: s.notification_email,
      notificationWhatsapp: s.notification_whatsapp,
      emailNotificationsEnabled: s.email_notifications_enabled,
      whatsappNotificationsEnabled: s.whatsapp_notifications_enabled,
      socialFacebook: s.social_facebook,
      socialInstagram: s.social_instagram,
      socialTwitter: s.social_twitter,
      socialLinkedin: s.social_linkedin,
      socialYoutube: s.social_youtube,
      socialTiktok: s.social_tiktok,
      // Read-only info about the .env configuration (never the secrets).
      emailConfigured: isEmailConfigured(),
      smtpHost: process.env.SMTP_HOST ?? '',
      emailFrom: process.env.EMAIL_FROM ?? '',
    })
  } catch (error) {
    console.error('Failed to load site settings:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const body = await parseRequestBody(request, siteSettingsSchema)
    if (!body) {
      return NextResponse.json({ error: 'Les paramètres sont invalides' }, { status: 400 })
    }

    if (body.emailNotificationsEnabled && !isEmailConfigured()) {
      return NextResponse.json(
        {
          error:
            'Impossible d’activer les alertes e-mail : SMTP_HOST, SMTP_USER, SMTP_PASS et EMAIL_FROM doivent être définis dans .env (et sur Vercel).',
        },
        { status: 400 }
      )
    }

    const settings: SiteSettingsInsert = {
      ...DEFAULT_SETTINGS_ROW,
      contact_name: body.contactName,
      contact_email: body.contactEmail,
      contact_phone: body.contactPhone,
      contact_address: body.contactAddress,
      contact_whatsapp: body.contactWhatsapp,
      logo_path: body.logoPath,
      notification_email: body.notificationEmail,
      notification_whatsapp: body.notificationWhatsapp,
      email_notifications_enabled: body.emailNotificationsEnabled,
      whatsapp_notifications_enabled: body.whatsappNotificationsEnabled,
      social_facebook: body.socialFacebook,
      social_instagram: body.socialInstagram,
      social_twitter: body.socialTwitter,
      social_linkedin: body.socialLinkedin,
      social_youtube: body.socialYoutube,
      social_tiktok: body.socialTiktok,
    }
    await saveSiteSettings(settings)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Failed to save site settings:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}