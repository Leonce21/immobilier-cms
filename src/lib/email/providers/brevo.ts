import type { EmailPayload, EmailProvider, EmailSendResult, EmailSettingsSnapshot } from '../types'

function parseSender(emailFrom: string | null): { name?: string; email: string } {
  if (!emailFrom) return { email: '' }
  const match = emailFrom.match(/^(.*?)\s*<\s*([^>]+)\s*>$/)
  if (!match) return { email: emailFrom.trim() }
  return { name: match[1].replace(/^"|"$/g, '').trim() || undefined, email: match[2].trim() }
}

export const brevoEmailProvider: EmailProvider = {
  id: 'brevo',
  isConfigured(snapshot) { return !!snapshot.brevoApiKey && !!snapshot.emailFrom },
  async send(payload: EmailPayload, snapshot: EmailSettingsSnapshot): Promise<EmailSendResult> {
    try {
      const response = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': snapshot.brevoApiKey ?? '', 'Content-Type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({
          sender: parseSender(snapshot.emailFrom),
          to: [{ email: payload.to }],
          subject: payload.subject,
          htmlContent: payload.html,
          textContent: payload.text,
          replyTo: payload.replyTo ? { email: payload.replyTo } : undefined,
        }),
        signal: AbortSignal.timeout(12_000),
      })
      if (!response.ok) {
        const detail = await response.text().catch(() => '')
        return { ok: false, provider: 'brevo', error: `HTTP ${response.status} ${detail.slice(0, 200)}` }
      }
      return { ok: true, provider: 'brevo' }
    } catch (error) {
      return { ok: false, provider: 'brevo', error: error instanceof Error ? error.message : 'Erreur inconnue' }
    }
  },
}