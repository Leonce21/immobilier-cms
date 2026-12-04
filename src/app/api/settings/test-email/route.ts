import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { isEmailConfigured, sendEmail } from '@/lib/email'
import { getSiteSettings } from '@/lib/settings'
import { rateLimitByIp, tooManyRequests } from '@/lib/rate-limit'

export async function POST() {
  try {
    if (!(await isAdmin())) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    const rl = await rateLimitByIp('test-email', 3, 60_000)
    if (!rl.success) return tooManyRequests(rl)

    if (!isEmailConfigured()) {
      return NextResponse.json({ error: 'SMTP non configuré dans .env.' }, { status: 400 })
    }
    const settings = await getSiteSettings()
    if (!settings.notification_email) {
      return NextResponse.json({ error: 'Aucune adresse de notification enregistrée.' }, { status: 400 })
    }
    const result = await sendEmail({
      to: settings.notification_email,
      subject: `Test de notification — ${settings.contact_name}`.replace(/[\r\n]+/g, ' '),
      html: '<p>Votre configuration e-mail fonctionne ✅</p>',
    })
    if (!result.ok) {
      return NextResponse.json({ error: result.error ?? 'Envoi impossible.' }, { status: 502 })
    }
    return NextResponse.json({ to: settings.notification_email })
  } catch (error) {
    console.error('Failed to send test e-mail:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}