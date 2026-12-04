// src/lib/request-notifications.ts
import 'server-only'
import { sendEmail } from '@/lib/email'
import { getNotificationSettings } from '@/lib/settings'
import {
  buildWhatsappUrl,
  formatContactForWhatsapp,
  type ContactForWhatsapp,
} from '@/lib/whatsapp'

interface NewRequestNotification {
  id: string
  name: string
  email: string
  phone: string
  message: string
  propertyTitle?: string | null
}

export function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

const shell = (title: string, inner: string, footer: string) => `
  <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#1d1d1f">
    <div style="padding:20px 24px;background:#0071e3;color:#fff;border-radius:16px 16px 0 0">
      <strong style="font-size:16px">${escapeHtml(title)}</strong>
    </div>
    <div style="padding:24px;border:1px solid #e5e5ea;border-top:none;border-radius:0 0 16px 16px">
      ${inner}
      <p style="margin-top:24px;font-size:12px;color:#6e6e73">${footer}</p>
    </div>
  </div>
`

const row = (label: string, value: string) =>
  `<tr><td style="padding:6px 12px;color:#6e6e73;font-size:13px;vertical-align:top">${escapeHtml(label)}</td><td style="padding:6px 12px;font-size:14px;font-weight:600">${escapeHtml(value).replace(/\r\n|\r|\n/g, '<br>')}</td></tr>`

function renderReplyTemplate(subject: string, body: string) {
  const safeBody = escapeHtml(body).replace(/\r\n|\r|\n/g, '<br>')
  return shell(
    'Immobilier.cm',
    `<h2 style="margin:0 0 12px;font-size:18px">${escapeHtml(subject)}</h2>
     <div style="font-size:14px;line-height:1.6">${safeBody}</div>`,
    'Réponse à votre message envoyé via Immobilier.cm. Ne répondez pas à cet e-mail système.'
  )
}

function renderNewRequestTemplate(request: NewRequestNotification) {
  return shell(
    'Nouvelle demande de bien',
    `<table style="border-collapse:collapse;width:100%">
       ${row('Bien', request.propertyTitle ?? 'Demande générale')}
       ${row('Nom', request.name)}
       ${row('E-mail', request.email)}
       ${row('Téléphone', request.phone)}
       ${row('Message', request.message || '—')}
     </table>`,
    `Référence : ${escapeHtml(request.id)} — traitez-la depuis votre espace admin.`
  )
}

function renderNewContactTemplate(contact: ContactForWhatsapp) {
  return shell(
    'Nouveau message de contact',
    `<table style="border-collapse:collapse;width:100%">
       ${row('Nom', contact.name)}
       ${row('E-mail', contact.email)}
       ${row('Téléphone', contact.phone ?? '—')}
       ${row('Sujet', contact.subject)}
       ${row('Message', contact.message)}
     </table>`,
    'Répondez directement à cet e-mail pour contacter le visiteur.'
  )
}

export async function sendAdminMessageReply(to: string, subject: string, body: string) {
  const result = await sendEmail({
    to,
    subject,
    html: renderReplyTemplate(subject, body),
  })
  return result.ok
}

/** New property request -> e-mail to the admin (if the e-mail toggle is ON). */
export async function sendNewRequestNotifications(request: NewRequestNotification) {
  let settings
  try {
    settings = await getNotificationSettings()
  } catch (error) {
    console.error('Unable to load settings for new-request notifications:', error)
    return
  }
  if (!settings.email_notifications_enabled || !settings.notification_email) return

  const result = await sendEmail({
    to: settings.notification_email,
    subject: `Nouvelle demande de ${request.name}${request.propertyTitle ? ` — ${request.propertyTitle}` : ''}`.replace(/[\r\n]+/g, ' ').slice(0, 200),
    html: renderNewRequestTemplate(request),
    replyTo: request.email,
  })
  if (!result.ok) {
    console.error('Failed to send new-request e-mail notification:', result.error)
  }
}

export async function sendNewContactNotifications(
  contact: ContactForWhatsapp
): Promise<{ whatsappUrl: string | null }> {
  let settings
  try {
    settings = await getNotificationSettings()
  } catch (error) {
    console.error('[contact-notify] Unable to load settings:', error)
    return { whatsappUrl: null }
  }

  console.info('[contact-notify] settings', {
    emailEnabled: settings.email_notifications_enabled,
    emailTo: settings.notification_email ? '(set)' : '(empty)',
    whatsappEnabled: settings.whatsapp_notifications_enabled,
    whatsappNumber: settings.notification_whatsapp || '(empty)',
  })

  if (settings.email_notifications_enabled && settings.notification_email) {
    try {
      const result = await sendEmail({
        to: settings.notification_email,
        subject: `Contact : ${contact.subject}`.replace(/[\r\n]+/g, ' ').slice(0, 200),
        html: renderNewContactTemplate(contact),
        replyTo: contact.email,
      })
      if (!result.ok) {
        console.error('[contact-notify] email failed:', result.error)
      } else {
        console.info('[contact-notify] email sent')
      }
    } catch (error) {
      console.error('[contact-notify] email exception:', error)
    }
  } else {
    console.info('[contact-notify] email channel skipped (disabled or no address)')
  }

  const whatsappUrl =
    settings.whatsapp_notifications_enabled && settings.notification_whatsapp
      ? buildWhatsappUrl(settings.notification_whatsapp, formatContactForWhatsapp(contact))
      : null

  console.info('[contact-notify] whatsappUrl', whatsappUrl ? whatsappUrl.slice(0, 80) + '…' : null)

  return { whatsappUrl }
}