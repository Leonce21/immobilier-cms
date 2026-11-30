import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { contactMessageSchema, parseRequestBody } from '@/lib/validation'

export async function POST(request: Request) {
  try {
    const body = await parseRequestBody(request, contactMessageSchema)
    if (!body) {
      return NextResponse.json(
        { error: 'Les informations du message sont invalides' },
        { status: 400 }
      )
    }

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase
      .from('contact_messages')
      .insert(body)
    if (error) throw error
    return NextResponse.json({ success: true }, { status: 201 })
  } catch (error) {
    console.error('Failed to create contact message:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
