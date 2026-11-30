import { connection, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import {
  DEFAULT_SETTINGS_ROW,
  encryptSettingSecret,
  getSiteSettings,
  saveSiteSettings,
  type SiteSettingsInsert,
} from '@/lib/settings'
import { parseRequestBody, siteSettingsSchema } from '@/lib/validation'

export async function GET() {
  await connection()
  const admin = await isAdmin()
  try {
    if (!admin) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const settings = await getSiteSettings()
    return NextResponse.json({
      contactName: settings.contact_name,
      contactEmail: settings.contact_email,
      contactPhone: settings.contact_phone,
      contactAddress: settings.contact_address,
      contactWhatsapp: settings.contact_whatsapp,
      notificationEmail: settings.notification_email,
      notificationPhone: settings.notification_phone,
      emailNotificationsEnabled: settings.email_notifications_enabled,
      smsNotificationsEnabled: settings.sms_notifications_enabled,
      // Expéditeur (From) partagé par tous les fournisseurs.
      resendFrom: settings.resend_from,
      resendApiKeyConfigured: !!settings.resend_api_key_ciphertext,
      brevoApiKeyConfigured: !!settings.brevo_api_key_ciphertext,
      relaykolaApiKeyConfigured: !!settings.relaykola_api_key_ciphertext,
      supabaseEmailConfigured: !!process.env.SUPABASE_EMAIL_FUNCTION_SECRET,
      emailProvider: settings.email_provider ?? 'resend',
      socialFacebook: settings.social_facebook,
      socialInstagram: settings.social_instagram,
      socialTwitter: settings.social_twitter,
      socialLinkedin: settings.social_linkedin,
      socialYoutube: settings.social_youtube,
      socialTiktok: settings.social_tiktok,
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

    const current = await getSiteSettings()

    const hasResendKey = body.clearResendApiKey
      ? false
      : !!body.resendApiKey || !!current.resend_api_key_ciphertext
    const hasBrevoKey = body.clearBrevoApiKey
      ? false
      : !!body.brevoApiKey || !!current.brevo_api_key_ciphertext
    const hasRelayKolaKey = body.clearRelaykolaApiKey
      ? false
      : !!body.relaykolaApiKey || !!current.relaykola_api_key_ciphertext

    // Fournisseur actif : on refuse d'activer les alertes e-mail si le
    // fournisseur choisi n'est pas utilisable (bascule manuelle).
    const emailProviderReady =
      (body.emailProvider === 'supabase' && !!process.env.SUPABASE_EMAIL_FUNCTION_SECRET) ||
      (body.emailProvider === 'resend' && hasResendKey) ||
      (body.emailProvider === 'brevo' && hasBrevoKey)

    if (body.emailNotificationsEnabled && (!emailProviderReady || !body.notificationEmail)) {
      return NextResponse.json(
        {
          error:
            'Pour activer les alertes e-mail, configurez le fournisseur sélectionné et l’adresse destinataire.',
        },
        { status: 400 }
      )
    }
    if (body.smsNotificationsEnabled && (!hasRelayKolaKey || !body.notificationPhone)) {
      return NextResponse.json(
        {
          error:
            'Pour activer les alertes SMS, configurez la clé API Relay Kola et le numéro destinataire.',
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
      notification_email: body.notificationEmail,
      notification_phone: body.notificationPhone,
      email_notifications_enabled: body.emailNotificationsEnabled,
      sms_notifications_enabled: body.smsNotificationsEnabled,
      resend_from: body.resendFrom,
      resend_api_key_ciphertext: body.clearResendApiKey
        ? null
        : body.resendApiKey
          ? encryptSettingSecret(body.resendApiKey)
          : current.resend_api_key_ciphertext,
      brevo_api_key_ciphertext: body.clearBrevoApiKey
        ? null
        : body.brevoApiKey
          ? encryptSettingSecret(body.brevoApiKey)
          : current.brevo_api_key_ciphertext,
      relaykola_api_key_ciphertext: body.clearRelaykolaApiKey
        ? null
        : body.relaykolaApiKey
          ? encryptSettingSecret(body.relaykolaApiKey)
          : current.relaykola_api_key_ciphertext,
      email_provider: body.emailProvider,
      social_facebook: body.socialFacebook ?? '',
      social_instagram: body.socialInstagram ?? '',
      social_twitter: body.socialTwitter ?? '',
      social_linkedin: body.socialLinkedin ?? '',
      social_youtube: body.socialYoutube ?? '',
      social_tiktok: body.socialTiktok ?? '',
    }
    const saved = await saveSiteSettings(settings)

    return NextResponse.json({
      success: true,
      emailProvider: saved.email_provider,
      resendApiKeyConfigured: !!saved.resend_api_key_ciphertext,
      brevoApiKeyConfigured: !!saved.brevo_api_key_ciphertext,
      relaykolaApiKeyConfigured: !!saved.relaykola_api_key_ciphertext,
    })
  } catch (error) {
    console.error('Failed to save site settings:', error)
    const encryptionError =
      error instanceof Error && error.message.startsWith('SETTINGS_ENCRYPTION_KEY')
    return NextResponse.json(
      { error: encryptionError ? error.message : 'Erreur serveur' },
      { status: 500 }
    )
  }
}