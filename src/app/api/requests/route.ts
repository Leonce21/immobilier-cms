import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toPropertyDto, toRequestDto } from '@/lib/supabase/mappers'
import { parseRequestBody, propertyRequestSchema } from '@/lib/validation'
import { sendNewRequestNotifications } from '@/lib/request-notifications'

export async function GET() {
  const isAdminUser = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    if (!isAdminUser) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { data, error } = await supabase
      .from('property_requests')
      .select('*, property:properties(*)')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw error

    return NextResponse.json(
      data.map((request) => ({
        ...toRequestDto(request),
        property: request.property ? toPropertyDto(request.property) : null,
      }))
    )
  } catch (error) {
    console.error('Failed to list property requests:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await parseRequestBody(request, propertyRequestSchema)
    if (!body) {
      return NextResponse.json(
        { error: 'Les informations de la demande sont invalides' },
        { status: 400 }
      )
    }

    const supabase = await createSupabaseServerClient()
    if (body.propertyId) {
      const { data: property, error: propertyError } = await supabase
        .from('properties')
        .select('id')
        .eq('id', body.propertyId)
        .eq('status', 'AVAILABLE')
        .maybeSingle()
      if (propertyError) throw propertyError
      if (!property) {
        return NextResponse.json({ error: 'Bien introuvable' }, { status: 404 })
      }
    }

    const newId = crypto.randomUUID()
    // FIX: cast to the insert type — the DB column `id` accepts app-side UUIDs,
    // but the generated Insert type omits `id`. The cast tells tsc it's intentional.
    const { error } = await supabase.from('property_requests').insert({
      id: newId,
      property_id: body.propertyId || null,
      name: body.name,
      email: body.email,
      phone: body.phone,
      message: body.message,
      status: 'PENDING',
    } as never)
    if (error) throw error
    await sendNewRequestNotifications({ id: newId, name: body.name, email: body.email, phone: body.phone, message: body.message })
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error) {
    console.error('Failed to create property request:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}