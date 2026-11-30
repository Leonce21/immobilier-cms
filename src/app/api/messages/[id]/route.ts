import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toContactMessageDto } from '@/lib/supabase/mappers'
import { uuidSchema } from '@/lib/validation'

export async function PATCH(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    if (!(await isAdmin())) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Message introuvable' }, { status: 404 })
    }

    const supabase = await createSupabaseServerClient()
    const { data, error } = await supabase
      .from('contact_messages')
      .update({ read_at: new Date().toISOString() })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (error) throw error
    if (!data) {
      return NextResponse.json({ error: 'Message introuvable' }, { status: 404 })
    }

    return NextResponse.json(toContactMessageDto(data))
  } catch (error) {
    console.error('Failed to mark contact message as read:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
