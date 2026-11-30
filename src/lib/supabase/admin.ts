import 'server-only'

import { createClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

/**
 * Client service-role : ne contourne RLS que pour des opérations serveur
 * précises (upsert des alertes de disponibilité, notifications).
 */
export function createSupabaseAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const secretKey = process.env.SUPABASE_SECRET_KEY
  if (!url || !secretKey) {
    throw new Error('SUPABASE_SECRET_KEY est requis pour le client admin Supabase.')
  }
  return createClient<Database>(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  })
}