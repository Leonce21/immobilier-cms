// src/lib/whatsapp.ts
// Pure helpers (no server/client-only imports): usable from routes AND components.

/** Digits-only international number for wa.me, or null when it looks invalid. */
export function toWhatsappDigits(raw: string | null | undefined): string | null {
  if (!raw) return null
  let digits = raw.replace(/\D/g, '')
  if (digits.startsWith('00')) digits = digits.slice(2)
  // Local Cameroon mobile (9 digits starting with 6) -> add the country code.
  if (digits.length === 9 && digits.startsWith('6')) digits = `237${digits}`
  return digits.length >= 8 && digits.length <= 15 ? digits : null
}

export function buildWhatsappUrl(number: string, text: string): string | null {
  const digits = toWhatsappDigits(number)
  if (!digits) return null
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
}

export interface ContactForWhatsapp {
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
}

const MAX_MESSAGE_CHARS = 900 // keeps the wa.me URL comfortably short

export function formatContactForWhatsapp(contact: ContactForWhatsapp): string {
  const message =
    contact.message.length > MAX_MESSAGE_CHARS
      ? `${contact.message.slice(0, MAX_MESSAGE_CHARS - 1)}…`
      : contact.message
  return [
    '*Nouveau message de contact — Immobilier.cm*',
    '',
    `Nom : ${contact.name}`,
    `E-mail : ${contact.email}`,
    contact.phone ? `Téléphone : ${contact.phone}` : null,
    `Sujet : ${contact.subject}`,
    '',
    message,
  ]
    .filter((line): line is string => line !== null)
    .join('\n')
}