import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { toPropertyDto } from '@/lib/supabase/mappers'

export async function GET() {
  const supabase = await createSupabaseServerClient()
  try {
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('featured', true)
      .eq('status', 'AVAILABLE')
      .order('created_at', { ascending: false })
      .limit(8)
    if (error) throw error
    return NextResponse.json(data.map(toPropertyDto))
  } catch (error) {
    console.error('Failed to list featured properties:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
