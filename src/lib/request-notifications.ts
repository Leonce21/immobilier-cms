import 'server-only'
import { sendEmail } from '@/lib/email'
import { decryptSettingSecret, getNotificationSettings } from '@/lib/settings'

interface NewRequestNotification {
  id: string
  name: string
  email: string
  phone: string
  message: string
}

function escapeHtml(value: string) {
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

function renderReplyTemplate(subject: string, body: string) {
  const safeBody = escapeHtml(body).replace(/\r\n|\r|\n/g, '<br>')
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#1d1d1f">
      <div style="padding:20px 24px;background:#0071e3;color:#fff;border-radius:16px 16px 0 0">
        <strong style="font-size:16px">Immobilier.cm</strong>
      </div>
      <div style="padding:24px;border:1px solid #e5e5ea;border-top:none;border-radius:0 0 16px 16px">
        <h2 style="margin:0 0 12px;font-size:18px">${escapeHtml(subject)}</h2>
        <div style="font-size:14px;line-height:1.6">${safeBody}</div>
        <p style="margin-top:24px;font-size:12px;color:#6e6e73">
          Réponse à votre message envoyé via Immobilier.cm. Ne répondez pas à cet e-mail système.
        </p>
      </div>
    </div>
  `
}

function renderNewRequestTemplate(request: NewRequestNotification) {
  const row = (label: string, value: string) =>
    `<tr><td style="padding:6px 12px;color:#6e6e73;font-size:13px">${escapeHtml(label)}</td><td style="padding:6px 12px;font-size:14px;font-weight:600">${escapeHtml(value)}</td></tr>`
  return `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;color:#1d1d1f">
      <div style="padding:20px 24px;background:#0071e3;color:#fff;border-radius:16px 16px 0 0">
        <strong style="font-size:16px">Nouvelle demande de bien</strong>
      </div>
      <div style="padding:24px;border:1px solid #e5e5ea;border-top:none;border-radius:0 0 16px 16px">
        <table style="border-collapse:collapse;width:100%">
          ${row('Nom', request.name)}
          ${row('E-mail', request.email)}
          ${row('Téléphone', request.phone)}
          ${row('Message', request.message || '—')}
        </table>
        <p style="margin-top:20px;font-size:12px;color:#6e6e73">
          Référence : ${escapeHtml(request.id)} — traitez-la depuis votre espace admin.
        </p>
      </div>
    </div>
  `
}

export async function sendAdminMessageReply(to: string, subject: string, body: string) {
  const result = await sendEmail({
    to,
    subject,
    html: renderReplyTemplate(subject, body),
  })
  return result.ok
}

async function sendRelayKolaSms(
  apiKey: string,
  to: string,
  request: NewRequestNotification
) {
  const response = await fetch('https://api.relaykola.com/api/messages', {
    method: 'POST',
    headers: {
      'X-API-Key': apiKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      to,
      message: `Nouvelle demande immobilier de ${request.name} (${request.phone}). Consultez votre espace admin.`,
      reference: `property-request-${request.id}`,
    }),
    signal: AbortSignal.timeout(10_000),
  })
  if (!response.ok) {
    throw new Error(`Relay Kola returned HTTP ${response.status}.`)
  }
}

export async function sendNewRequestNotifications(request: NewRequestNotification) {
  let settings
  try {
    settings = await getNotificationSettings()
  } catch (error) {
    console.error('Unable to load settings for new-request notifications:', error)
    return
  }

  const deliveries: {
    channel: 'email' | 'SMS'
    send: Promise<void>
  }[] = []

  if (settings.email_notifications_enabled) {
    deliveries.push({
      channel: 'email',
      send: (async () => {
        if (!settings.notification_email) {
          throw new Error('Email alerts are enabled but the recipient is missing.')
        }
        const result = await sendEmail({
          to: settings.notification_email,
          subject: `Nouvelle demande de ${request.name}`,
          html: renderNewRequestTemplate(request),
          replyTo: request.email,
        })
        if (!result.ok) {
          throw new Error(result.error ?? 'Échec de l’envoi de l’e-mail.')
        }
      })(),
    })
  }

  if (settings.sms_notifications_enabled) {
    deliveries.push({
      channel: 'SMS',
      send: (async () => {
        if (!settings.relaykola_api_key_ciphertext || !settings.notification_phone) {
          throw new Error('SMS alerts are enabled but the Relay Kola key or recipient is missing.')
        }
        await sendRelayKolaSms(
          decryptSettingSecret(settings.relaykola_api_key_ciphertext),
          settings.notification_phone,
          request
        )
      })(),
    })
  }

  const results = await Promise.allSettled(deliveries.map((delivery) => delivery.send))
  results.forEach((result, index) => {
    if (result.status === 'rejected') {
      console.error(
        `Failed to send new-request ${deliveries[index].channel} notification:`,
        result.reason
      )
    }
  })
}