import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { contactMessageSchema, parseRequestBody } from '@/lib/validation'
import { sendNewContactNotifications } from '@/lib/request-notifications'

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
    const { error } = await supabase.from('contact_messages').insert(body)
    if (error) throw error

    // Notify admin by e-mail and/or WhatsApp according to settings toggles
    const { whatsappUrl } = await sendNewContactNotifications({
      name: body.name,
      email: body.email,
      phone: body.phone ?? '',
      subject: body.subject,
      message: body.message,
    })

    console.info('[api/contact] notification result', {
      whatsappUrl: whatsappUrl ? 'present' : null,
    })

    return NextResponse.json({ success: true, whatsappUrl }, { status: 201 })
  } catch (error) {
    console.error('Failed to create contact message:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}