import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { isPubliclyVisible, type PropertyStatus } from '@/lib/property-status'
import { availabilityAlertSchema, parseRequestBody } from '@/lib/validation'
import { rateLimitByIp, rateLimitByKey, tooManyRequests } from '@/lib/rate-limit'

export async function POST(request: Request) {
  const ipLimit = await rateLimitByIp('alerts', 10, 60_000)
  if (!ipLimit.success) return tooManyRequests(ipLimit)

  try {
    const body = await parseRequestBody(request, availabilityAlertSchema)
    if (!body) return NextResponse.json({ error: 'Informations invalides' }, { status: 400 })

    const emailLimit = await rateLimitByKey('alerts-email', body.email, 3, 10 * 60_000)
    if (!emailLimit.success) return tooManyRequests(emailLimit)

    const supabase = await createSupabaseServerClient()
    const { data: property } = await supabase
      .from('properties')
      .select('id, status')
      .eq('id', body.propertyId)
      .maybeSingle()
    if (!property || !isPubliclyVisible(property.status as PropertyStatus)) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }

    // Service-role upsert: re-subscribing re-arms the notification.
    const { error } = await createSupabaseAdminClient()
      .from('availability_alerts')
      .upsert(
        { property_id: body.propertyId, email: body.email.toLowerCase(), notified_at: null },
        { onConflict: 'property_id,email' }
      )
    if (error) throw error
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error) {
    console.error('Failed to subscribe availability alert:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}