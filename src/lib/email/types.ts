export type EmailProviderId = 'supabase' | 'resend' | 'brevo'

export interface EmailPayload {
  to: string
  subject: string
  html: string
  text?: string
  replyTo?: string
}

export interface EmailSettingsSnapshot {
  activeEmailProvider: EmailProviderId
  emailFrom: string | null
  resendApiKey: string | null
  brevoApiKey: string | null
}

export type EmailSendResult = {
  ok: boolean
  provider: EmailProviderId | null
  error?: string
}

export interface EmailProvider {
  id: EmailProviderId
  isConfigured(snapshot: EmailSettingsSnapshot): boolean
  send(payload: EmailPayload, snapshot: EmailSettingsSnapshot): Promise<EmailSendResult>
}