// @ts-nocheck
// Deno Edge Function — runtime differs from Next.js (Node + tsc).
// The `npm:` specifier and the `Deno` global are valid in Supabase's
// Deno runtime but unknown to the project's tsc config, hence @ts-nocheck.

import { SmtpClient } from 'npm:nodemailer@6.9.16'

const SECRET = Deno.env.get('SUPABASE_EMAIL_FUNCTION_SECRET')
const SMTP_HOST = Deno.env.get('SMTP_HOST')
const SMTP_PORT = Number(Deno.env.get('SMTP_PORT') ?? '587')
const SMTP_USER = Deno.env.get('SMTP_USER')
const SMTP_PASS = Deno.env.get('SMTP_PASS')

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-call-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.headers.get('x-call-secret') !== SECRET) {
    return new Response(JSON.stringify({ error: 'unauthorized' }), {
      status: 401,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }

  try {
    const { to, subject, html, text, replyTo, from } = await req.json()
    if (!to || !subject || !html) {
      return new Response(JSON.stringify({ error: 'missing fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      })
    }

    const client = new SmtpClient()
    await client.connect({
      host: SMTP_HOST,
      port: SMTP_PORT,
      secure: SMTP_PORT === 465,
      user: SMTP_USER,
      pass: SMTP_PASS,
    })

    await client.send({
      from: from || SMTP_USER,
      to,
      subject,
      html,
      text: text || subject,
      replyTo: replyTo || undefined,
    })

    client.close()

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  }
})