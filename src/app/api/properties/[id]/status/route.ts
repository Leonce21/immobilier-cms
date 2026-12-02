import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { sendEmail } from '@/lib/email'
import { toPropertyDto } from '@/lib/supabase/mappers'   // <-- ADD THIS IMPORT
import {
  PROPERTY_STATUS_LABELS,
  canTransition,
  visibilityForStatus,
  type PropertyStatus,
} from '@/lib/property-status'
import { parseRequestBody, propertyStatusUpdateSchema, uuidSchema } from '@/lib/validation'

export const maxDuration = 60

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
      .from('properties')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (existingError) throw existingError
    if (!existing) return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })

    const from = existing.status as PropertyStatus
    if (from === body.status) {
      return NextResponse.json({ error: 'Le bien a déjà ce statut.' }, { status: 400 })
    }
    if (!canTransition(from, body.status)) {
      return NextResponse.json(
        {
          error: `Transition interdite : ${PROPERTY_STATUS_LABELS[from]} → ${PROPERTY_STATUS_LABELS[body.status]}.`,
        },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('properties')
      .update({
        status: body.status,
        visibility: visibilityForStatus(body.status),
        availability_date: body.availabilityDate ?? null,
        status_note: body.note ?? null,
        status_updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })

    await supabase.from('property_status_history').insert({
      property_id: id,
      from_status: from,
      to_status: body.status,
      note: body.note ?? null,
      changed_by: user.id,
    })

    // Retour à Disponible : notifier (manuellement) les abonnés aux alertes.
    let alertsSent = 0
    if (body.status === 'AVAILABLE' && body.notifyAlerts) {
      const { data: subscribers } = await supabase
        .from('availability_alerts')
        .select('id, email')
        .eq('property_id', id)
        .is('notified_at', null)
        .limit(200)

      for (const subscriber of subscribers ?? []) {
        const result = await sendEmail({
          to: subscriber.email,
          subject: `De nouveau disponible : ${data.title}`,
          html: `<p>Bonne nouvelle ! Le bien « ${data.title} » (${data.city}) est de nouveau disponible sur Immobilier.cm.</p>`,
        })
        if (result.ok) {
          alertsSent += 1
          await supabase
            .from('availability_alerts')
            .update({ notified_at: new Date().toISOString() })
            .eq('id', subscriber.id)
        }
      }
    }

    return NextResponse.json({ ...toPropertyDto(data), alertsSent })
  } catch (error) {
    console.error('Failed to update property status:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}