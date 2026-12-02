// src/lib/email.ts
// Single e-mail module (replaces BOTH the old src/lib/email.ts and src/lib/email/ folder).
// Brevo SMTP relay, configured only through environment variables.
import 'server-only'

import nodemailer, { type Transporter } from 'nodemailer'

export interface SendEmailArgs {
  to: string
  subject: string
  html: string
  text?: string
  replyTo?: string
}

export interface SendEmailResult {
  ok: boolean
  error?: string
}

const TIMEOUT_MS = 12_000

interface SmtpConfig {
  host: string
  port: number
  user: string
  pass: string
  from: string
}

let cached: { key: string; transporter: Transporter } | null = null

function readConfig(): SmtpConfig | null {
  const host = process.env.SMTP_HOST?.trim()
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS
  const from = process.env.EMAIL_FROM?.trim()
  const port = Number(process.env.SMTP_PORT ?? '587')
  if (!host || !user || !pass || !from || !Number.isInteger(port)) return null
  return { host, port, user, pass, from }
}

export function isEmailConfigured(): boolean {
  return readConfig() !== null
}

function getTransporter(config: SmtpConfig): Transporter {
  const key = `${config.host}:${config.port}:${config.user}`
  if (cached?.key === key) return cached.transporter

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465, // 587 = STARTTLS, handled by requireTLS
    requireTLS: config.port !== 465,
    auth: { user: config.user, pass: config.pass },
    pool: true,
    maxConnections: 3,
    connectionTimeout: TIMEOUT_MS,
    greetingTimeout: TIMEOUT_MS,
    socketTimeout: TIMEOUT_MS,
  })
  cached = { key, transporter }
  return transporter
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  replyTo,
}: SendEmailArgs): Promise<SendEmailResult> {
  const config = readConfig()
  if (!config) {
    const error =
      'E-mail non configuré : renseignez SMTP_HOST, SMTP_USER, SMTP_PASS et EMAIL_FROM dans .env.'
    console.error(`[email] ${error}`)
    return { ok: false, error }
  }

  const plain = text ?? html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()

  try {
    await getTransporter(config).sendMail({
      from: config.from,
      to,
      subject,
      html,
      text: plain,
      replyTo: replyTo || undefined,
    })
    return { ok: true }
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur SMTP inconnue'
    console.error('[email] Échec de l’envoi SMTP :', message)
    return { ok: false, error: message }
  }
}