import type { EmailPayload, EmailProvider, EmailSendResult, EmailSettingsSnapshot } from '../types'

const TIMEOUT_MS = 12_000

export const supabaseEmailProvider: EmailProvider = {
  id: 'supabase',
  isConfigured() {
    return !!process.env.SUPABASE_EMAIL_FUNCTION_SECRET && !!process.env.NEXT_PUBLIC_SUPABASE_URL
  },
  async send(payload: EmailPayload, snapshot: EmailSettingsSnapshot): Promise<EmailSendResult> {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-call-secret': process.env.SUPABASE_EMAIL_FUNCTION_SECRET ?? '',
          },
          body: JSON.stringify({ ...payload, from: snapshot.emailFrom ?? undefined }),
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }
      )
      if (!response.ok) {
        const detail = await response.text().catch(() => '')
        return { ok: false, provider: 'supabase', error: `HTTP ${response.status} ${detail.slice(0, 200)}` }
      }
      return { ok: true, provider: 'supabase' }
    } catch (error) {
      return { ok: false, provider: 'supabase', error: error instanceof Error ? error.message : 'Erreur inconnue' }
    }
  },
}