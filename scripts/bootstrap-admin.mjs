import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const secretKey = process.env.SUPABASE_SECRET_KEY
const email = process.env.ADMIN_EMAIL?.trim()
const password = process.env.ADMIN_PASSWORD

if (!supabaseUrl || !secretKey || !email || !password) {
  throw new Error(
    'Set NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SECRET_KEY, ADMIN_EMAIL, and ADMIN_PASSWORD before bootstrapping.'
  )
}

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 16) {
  throw new Error('Use a valid admin email and a password of at least 16 characters.')
}

const supabase = createClient(supabaseUrl, secretKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
})

const { error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  app_metadata: { role: 'ADMIN' },
})

if (error) {
  throw new Error(`Admin provisioning failed: ${error.message}`)
}

console.info(`Admin account ${email} provisioned. Remove the bootstrap credentials from your environment.`)
