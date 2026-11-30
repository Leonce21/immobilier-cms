import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toContactMessageDto } from '@/lib/supabase/mappers'

export async function GET() {
  const isAdminUser = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    if (!isAdminUser) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(500)
    if (error) throw error
    return NextResponse.json(data.map(toContactMessageDto))
  } catch (error) {
    console.error('Failed to list contact messages:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
