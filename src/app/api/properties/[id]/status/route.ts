import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/email'
import { toPropertyDto } from '@/lib/supabase/mappers'
import { escapeHtml } from '@/lib/request-notifications'
import { getNotificationSettings } from '@/lib/settings'
import { siteUrl } from '@/lib/seo'
import {
  PROPERTY_STATUS_LABELS,
  canTransition,
  visibilityForStatus,
  type PropertyStatus,
} from '@/lib/property-status'
import { parseRequestBody, propertyStatusUpdateSchema, uuidSchema } from '@/lib/validation'

export const maxDuration = 60
const BATCH = 10

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser()
    if (user?.app_metadata?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }
    const body = await parseRequestBody(request, propertyStatusUpdateSchema)
    if (!body) return NextResponse.json({ error: 'Statut invalide' }, { status: 400 })

    const supabase = await createSupabaseServerClient()
    const { data: existing, error: existingError } = await supabase
      .from('properties').select('*').eq('id', id).maybeSingle()
    if (existingError) throw existingError
    if (!existing) return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })

    const from = existing.status as PropertyStatus
    if (from === body.status) {
      return NextResponse.json({ error: 'Le bien a déjà ce statut.' }, { status: 400 })
    }
    if (!canTransition(from, body.status)) {
      return NextResponse.json(
        { error: `Transition interdite : ${PROPERTY_STATUS_LABELS[from]} → ${PROPERTY_STATUS_LABELS[body.status]}.` },
        { status: 400 }
      )
    }

    // NOTE: the internal note is stored ONLY in property_status_history (admin-only).
    const { data, error } = await supabase
      .from('properties')
      .update({
        status: body.status,
        visibility: visibilityForStatus(body.status),
        availability_date: body.availabilityDate ?? null,
        status_updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })

    const { error: historyError } = await supabase.from('property_status_history').insert({
      property_id: id,
      from_status: from,
      to_status: body.status,
      note: body.note ?? null,
      changed_by: user.id,
    })
    if (historyError) console.error('Failed to write status history:', historyError)

    let alertsSent = 0
    if (body.status === 'AVAILABLE' && body.notifyAlerts) {
      const { data: subscribers } = await supabase
        .from('availability_alerts')
        .select('id, email')
        .eq('property_id', id)
        .is('notified_at', null)
        .limit(200)

      const agency = (await getNotificationSettings()).contact_name
      const link = `${siteUrl()}/biens/${data.slug}`
      const list = subscribers ?? []

      for (let i = 0; i < list.length; i += BATCH) {
        const results = await Promise.allSettled(
          list.slice(i, i + BATCH).map(async (s) => {
            const result = await sendEmail({
              to: s.email,
              subject: `De nouveau disponible : ${data.title}`.replace(/[\r\n]+/g, ' '),
              html: `<p>Bonne nouvelle ! Le bien « ${escapeHtml(data.title)} » (${escapeHtml(data.city)}) est de nouveau disponible chez ${escapeHtml(agency)}.</p><p><a href="${link}">Voir l’annonce</a></p>`,
            })
            if (!result.ok) throw new Error(result.error)
            return s.id
          })
        )
        const sentIds = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
        alertsSent += sentIds.length
        if (sentIds.length > 0) {
          await supabase
            .from('availability_alerts')
            .update({ notified_at: new Date().toISOString() })
            .in('id', sentIds)
        }
      }
    }

    return NextResponse.json({ ...toPropertyDto(data), alertsSent })
  } catch (error) {
    console.error('Failed to update property status:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}