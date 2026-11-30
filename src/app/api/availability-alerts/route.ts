import { NextResponse } from 'next/server'
import { createSupabaseAdminClient } from '@/lib/supabase/admin'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { isPubliclyVisible, type PropertyStatus } from '@/lib/property-status'
import { availabilityAlertSchema, parseRequestBody } from '@/lib/validation'

const RATE_LIMIT = 5
const RATE_WINDOW_MS = 60_000
const attempts = new Map<string, number[]>()

function consumeRateLimit(key: string) {
  const now = Date.now()
  const recent = (attempts.get(key) ?? []).filter((timestamp) => now - timestamp < RATE_WINDOW_MS)
  const allowed = recent.length < RATE_LIMIT
  if (allowed) recent.push(now)
  attempts.set(key, recent)
  return allowed
}

export async function POST(request: Request) {
  try {
    const body = await parseRequestBody(request, availabilityAlertSchema)
    if (!body) return NextResponse.json({ error: 'Informations invalides' }, { status: 400 })
    if (!consumeRateLimit(body.email.toLowerCase())) {
      return NextResponse.json(
        { error: 'Trop de demandes. Réessayez dans une minute.' },
        { status: 429 }
      )
    }

    const supabase = await createSupabaseServerClient()
    const { data: property } = await supabase
      .from('properties')
      .select('id, status')
      .eq('id', body.propertyId)
      .maybeSingle()
    if (!property || !isPubliclyVisible(property.status as PropertyStatus)) {
      return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
    }

    // Upsert via le client service-role : une réinscription réarme la
    // notification, et l'anonyme n'a jamais besoin du privilège UPDATE.
    const admin = createSupabaseAdminClient()
    const { error } = await admin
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