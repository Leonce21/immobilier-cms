import { after, NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toPropertyDto, toRequestDto } from '@/lib/supabase/mappers'
import { parseRequestBody, propertyRequestSchema } from '@/lib/validation'
import { sendNewRequestNotifications } from '@/lib/request-notifications'
import { rateLimitByIp, tooManyRequests } from '@/lib/rate-limit'

export async function GET() {
  const isAdminUser = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    if (!isAdminUser) return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    const { data, error } = await supabase
      .from('property_requests')
      .select('*, property:properties(*)')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw error
    return NextResponse.json(
      data.map((r) => ({
        ...toRequestDto(r),
        property: r.property ? toPropertyDto(r.property) : null,
      }))
    )
  } catch (error) {
    console.error('Failed to list property requests:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const rl = await rateLimitByIp('requests', 5, 60_000)
  if (!rl.success) return tooManyRequests(rl)
  try {
    const body = await parseRequestBody(request, propertyRequestSchema)
    if (!body) {
      return NextResponse.json({ error: 'Les informations de la demande sont invalides' }, { status: 400 })
    }
    if (body.website) return NextResponse.json({ success: true }, { status: 201 }) // honeypot

    const supabase = await createSupabaseServerClient()
    let propertyTitle: string | null = null
    if (body.propertyId) {
      const { data: property, error: propertyError } = await supabase
        .from('properties')
        .select('id, title')
        .eq('id', body.propertyId)
        .eq('status', 'AVAILABLE')
        .maybeSingle()
      if (propertyError) throw propertyError
      if (!property) return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
      propertyTitle = property.title
    }

    const newId = crypto.randomUUID()
    const { error } = await supabase.from('property_requests').insert({
      id: newId,
      property_id: body.propertyId || null,
      name: body.name,
      email: body.email,
      phone: body.phone,
      message: body.message,
      status: 'PENDING',
    })
    if (error) throw error

    // Respond immediately; send the e-mail after the response.
    after(() =>
      sendNewRequestNotifications({
        id: newId,
        name: body.name,
        email: body.email,
        phone: body.phone,
        message: body.message,
        propertyTitle,
      }).catch((e) => console.error('Request notification failed:', e))
    )
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error) {
    console.error('Failed to create property request:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}