import { NextResponse } from 'next/server'
import { isAdmin } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function GET() {
  const isAdminUser = await isAdmin()
  const supabase = await createSupabaseServerClient()
  try {
    if (!isAdminUser) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }
    const [properties, requests, news, pendingRequests] = await Promise.all([
      supabase.from('properties').select('id', { count: 'exact', head: true }),
      supabase.from('property_requests').select('id', { count: 'exact', head: true }),
      supabase.from('news').select('id', { count: 'exact', head: true }),
      supabase
        .from('property_requests')
        .select('id', { count: 'exact', head: true })
        .eq('status', 'PENDING'),
    ])

    const result = [properties, requests, news, pendingRequests]
    const failure = result.find((item) => item.error)
    if (failure?.error) throw failure.error

    return NextResponse.json({
      properties: properties.count ?? 0,
      requests: requests.count ?? 0,
      pendingRequests: pendingRequests.count ?? 0,
      news: news.count ?? 0,
    })
  } catch (error) {
    console.error('Failed to load dashboard stats:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}