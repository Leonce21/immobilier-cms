import 'server-only'

import { decryptSettingSecret, getSiteSettings } from '@/lib/settings'
import type {
  EmailPayload,
  EmailProviderId,
  EmailSendResult,
  EmailSettingsSnapshot,
} from './types'
import { supabaseEmailProvider } from './providers/supabase'
import { resendEmailProvider } from './providers/resend'
import { brevoEmailProvider } from './providers/brevo'

const PROVIDERS = {
  supabase: supabaseEmailProvider,
  resend: resendEmailProvider,
  brevo: brevoEmailProvider,
} as const

async function buildSnapshot(): Promise<EmailSettingsSnapshot> {
  const settings = await getSiteSettings()
  return {
    activeEmailProvider: (settings.email_provider as EmailProviderId) ?? 'resend',
    // resend_from sert d'expéditeur unique pour TOUS les fournisseurs.
    emailFrom: settings.resend_from || null,
    resendApiKey: settings.resend_api_key_ciphertext
      ? decryptSettingSecret(settings.resend_api_key_ciphertext)
      : null,
    brevoApiKey: settings.brevo_api_key_ciphertext
      ? decryptSettingSecret(settings.brevo_api_key_ciphertext)
      : null,
  }
}

/**
 * Envoie via le fournisseur ACTIF choisi dans Admin → Paramètres.
 * Pas de bascule automatique : en cas d'échec, l'admin commute manuellement.
 */
export async function sendEmail(payload: EmailPayload): Promise<EmailSendResult> {
  const snapshot = await buildSnapshot()
  const provider = PROVIDERS[snapshot.activeEmailProvider] ?? PROVIDERS.resend

  if (!provider.isConfigured(snapshot)) {
    console.error(`[email] Fournisseur actif « ${provider.id} » sélectionné mais non configuré.`)
    return {
      ok: false,
      provider: provider.id,
      error: `Fournisseur « ${provider.id} » non configuré`,
    }
  }

  const result = await provider.send(payload, snapshot)
  if (!result.ok) {
    console.error(`[email] Échec du fournisseur « ${provider.id} » : ${result.error}`)
  }
  return result
}