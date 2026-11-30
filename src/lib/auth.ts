import 'server-only'

import { createSupabaseServerClient } from '@/lib/supabase/server'

export async function getAuthenticatedUser() {
  const supabase = await createSupabaseServerClient()
  const { data, error } = await supabase.auth.getUser()

  if (error) {
    if (error.name === 'AuthSessionMissingError' || error.status === 401) {
      return null
    }

    throw error
  }

  return data.user
}

export async function isAdmin() {
  const user = await getAuthenticatedUser()
  return user?.app_metadata?.role === 'ADMIN'
}
