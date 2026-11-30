import type { EmailPayload, EmailProvider, EmailSendResult, EmailSettingsSnapshot } from '../types'

export const resendEmailProvider: EmailProvider = {
  id: 'resend',
  isConfigured(snapshot) { return !!snapshot.resendApiKey && !!snapshot.emailFrom },
  async send(payload: EmailPayload, snapshot: EmailSettingsSnapshot): Promise<EmailSendResult> {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${snapshot.resendApiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ from: snapshot.emailFrom, to: [payload.to], subject: payload.subject, html: payload.html, reply_to: payload.replyTo }),
        signal: AbortSignal.timeout(12_000),
      })
      if (!response.ok) {
        const detail = await response.text().catch(() => '')
        return { ok: false, provider: 'resend', error: `HTTP ${response.status} ${detail.slice(0, 200)}` }
      }
      return { ok: true, provider: 'resend' }
    } catch (error) {
      return { ok: false, provider: 'resend', error: error instanceof Error ? error.message : 'Erreur inconnue' }
    }
  },
}