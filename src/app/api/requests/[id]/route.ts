import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toRequestDto } from '@/lib/supabase/mappers'
import { parseRequestBody, requestStatusSchema, uuidSchema } from '@/lib/validation'

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const body = await parseRequestBody(request, requestStatusSchema)
    if (!body) {
      return NextResponse.json({ error: 'Statut invalide' }, { status: 400 })
    }

    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Demande introuvable' }, { status: 404 })
    }
    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from('property_requests')
      .update({ status: body.status })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Demande introuvable' }, { status: 404 })
    }
    return NextResponse.json(toRequestDto(data))
  } catch (error) {
    console.error('Failed to update property request:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
