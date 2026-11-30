// Déploiement:  npx supabase functions deploy send-email --no-verify-jwt
// Secrets:      npx supabase secrets set EMAIL_FUNCTION_SECRET=... SMTP_HOST=... SMTP_PORT=587 SMTP_USER=... SMTP_PASS=... EMAIL_FROM="Immobilier.cm <no-reply@votredomaine>"
import nodemailer from 'npm:nodemailer@6.9.16'

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-call-secret',
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })

  const secret = Deno.env.get('EMAIL_FUNCTION_SECRET')
  if (!secret || req.headers.get('x-call-secret') !== secret) {
    return Response.json({ error: 'Unauthorized' }, { status: 401, headers: cors })
  }
  if (req.method !== 'POST') {
    return Response.json({ error: 'Method not allowed' }, { status: 405, headers: cors })
  }

  try {
    const { to, subject, html, text, replyTo, from } = await req.json()
    if (typeof to !== 'string' || typeof subject !== 'string' || typeof html !== 'string') {
      return Response.json({ error: 'Payload invalide' }, { status: 400, headers: cors })
    }

    const port = Number(Deno.env.get('SMTP_PORT') ?? 587)
    const transporter = nodemailer.createTransport({
      host: Deno.env.get('SMTP_HOST'),
      port,
      secure: port === 465,
      auth: { user: Deno.env.get('SMTP_USER'), pass: Deno.env.get('SMTP_PASS') },
    })

    const info = await transporter.sendMail({
      from: from || Deno.env.get('EMAIL_FROM'),
      to,
      subject,
      html,
      text: text || undefined,
      replyTo: replyTo || undefined,
    })
    return Response.json({ ok: true, messageId: info.messageId }, { headers: cors })
  } catch (error) {
    console.error('send-email failed:', error)
    return Response.json({ ok: false, error: error instanceof Error ? error.message : 'Erreur' }, { status: 500, headers: cors })
  }
})