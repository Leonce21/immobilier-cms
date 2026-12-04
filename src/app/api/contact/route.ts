import { NextResponse } from 'next/server'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { contactMessageSchema, parseRequestBody } from '@/lib/validation'
import { sendNewContactNotifications } from '@/lib/request-notifications'
import { rateLimitByIp, tooManyRequests } from '@/lib/rate-limit'

export async function POST(request: Request) {
  const rl = await rateLimitByIp('contact', 3, 60_000)
  if (!rl.success) return tooManyRequests(rl)
  try {
    const body = await parseRequestBody(request, contactMessageSchema)
    if (!body) {
      return NextResponse.json({ error: 'Les informations du message sont invalides' }, { status: 400 })
    }
    // Honeypot: real visitors never fill this hidden field. Pretend success.
    if (body.website) return NextResponse.json({ success: true, whatsappUrl: null }, { status: 201 })

    const supabase = await createSupabaseServerClient()
    const { error } = await supabase.from('contact_messages').insert({
      name: body.name,
      email: body.email,
      phone: body.phone,
      subject: body.subject,
      message: body.message,
    })
    if (error) throw error

    const { whatsappUrl } = await sendNewContactNotifications({
      name: body.name,
      email: body.email,
      phone: body.phone ?? '',
      subject: body.subject,
      message: body.message,
    })
    return NextResponse.json({ success: true, whatsappUrl }, { status: 201 })
  } catch (error) {
    console.error('Failed to create contact message:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}