import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import { createSupabaseServerClient } from '@/lib/supabase/server'
import { sendAdminMessageReply } from '@/lib/request-notifications'
import { toContactMessageDto } from '@/lib/supabase/mappers'
import {
  contactMessageSchema,
  messageReplySchema,
  parseRequestBody,
  uuidSchema,
} from '@/lib/validation'

const REPLY_RATE_LIMIT = 5
const REPLY_RATE_WINDOW_MS = 60_000
const replyAttempts = new Map<string, number[]>()

function consumeReplyRateLimit(adminId: string) {
  const now = Date.now()
  const recentAttempts = (replyAttempts.get(adminId) ?? []).filter(
    (timestamp) => now - timestamp < REPLY_RATE_WINDOW_MS
  )

  if (recentAttempts.length >= REPLY_RATE_LIMIT) {
    const retryAfterSeconds = Math.ceil(
      (recentAttempts[0] + REPLY_RATE_WINDOW_MS - now) / 1000
    )
    replyAttempts.set(adminId, recentAttempts)
    return { allowed: false, retryAfterSeconds }
  }

  recentAttempts.push(now)
  replyAttempts.set(adminId, recentAttempts)
  return { allowed: true, retryAfterSeconds: 0 }
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthenticatedUser()
    if (user?.app_metadata?.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 })
    }

    const { id } = await params
    if (!uuidSchema.safeParse(id).success) {
      return NextResponse.json({ error: 'Message introuvable' }, { status: 404 })
    }

    const body = await parseRequestBody(request, messageReplySchema)
    if (!body) {
      return NextResponse.json(
        { error: 'Les informations de la réponse sont invalides' },
        { status: 400 }
      )
    }

    const supabase = await createSupabaseServerClient()
    const { data: message, error: messageError } = await supabase
      .from('contact_messages')
      .select('*')
      .eq('id', id)
      .maybeSingle()
    if (messageError) throw messageError
    if (!message) {
      return NextResponse.json({ error: 'Message introuvable' }, { status: 404 })
    }
    if (
      !message.email ||
      !contactMessageSchema.shape.email.safeParse(message.email).success
    ) {
      return NextResponse.json(
        { error: 'L’adresse e-mail du message est invalide' },
        { status: 400 }
      )
    }

    const limit = consumeReplyRateLimit(user.id)
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Trop de réponses. Réessayez dans une minute.' },
        {
          status: 429,
          headers: { 'Retry-After': String(limit.retryAfterSeconds) },
        }
      )
    }

    const subject = body.subject.replace(/[\r\n]+/g, ' ').trim()
    const sent = await sendAdminMessageReply(
      message.email,
      subject,
      body.body
    )
    if (!sent) {
      return NextResponse.json(
        { error: 'Les réponses par e-mail ne sont pas configurées.' },
        { status: 409 }
      )
    }

    const repliedAt = new Date().toISOString()
    const { data: updatedMessage, error: updateError } = await supabase
      .from('contact_messages')
      .update({ replied_at: repliedAt, reply_body: body.body })
      .eq('id', id)
      .select('*')
      .maybeSingle()
    if (updateError) throw updateError
    if (!updatedMessage) {
      return NextResponse.json({ error: 'Message introuvable' }, { status: 404 })
    }

    return NextResponse.json(toContactMessageDto(updatedMessage))
  } catch (error) {
    console.error('Failed to send admin contact message reply:', error)
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 })
  }
}
