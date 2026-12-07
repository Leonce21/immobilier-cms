'use client'

import { ThemeProvider } from 'next-themes'
import {
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { Toaster, toast } from 'sonner'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { useAppStore } from '@/store/app-store'
import { translate } from '@/lib/i18n'

interface AuthContextValue {
  user: User | null
  loading: boolean
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function Providers({ children }: { children: React.ReactNode }) {
  const locale = useAppStore((state) => state.locale)
  const [client] = useState(() => {
    const queryCache = new QueryCache({
      onError: (error) =>
        toast.error(translate(error.message, useAppStore.getState().locale)),
    })

    return new QueryClient({
        queryCache,
        defaultOptions: {
          queries: {
            staleTime: 60_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  })
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    document.documentElement.lang = locale
  }, [locale])

  useEffect(() => {
    const storedLocale = window.localStorage.getItem('immobilier-locale')
    if (storedLocale === 'fr' || storedLocale === 'en') {
      useAppStore.getState().setLocale(storedLocale)
    }

    const url = new URL(window.location.href)
    if (url.searchParams.get('auth_error') === 'callback') {
      toast.error(
        translate(
          'Le lien de confirmation est invalide ou a expiré.',
          useAppStore.getState().locale
        )
      )
      url.searchParams.delete('auth_error')
      window.history.replaceState({}, '', url)
    }

    const supabase = createSupabaseBrowserClient()
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setLoading(false)
    })

    return () => subscription.unsubscribe()
  }, [])

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="light"
      enableSystem
      disableTransitionOnChange
    >
      <AuthContext.Provider value={{ user, loading }}>
        <QueryClientProvider client={client}>
          {children}
          <Toaster position="top-right" richColors />
        </QueryClientProvider>
      </AuthContext.Provider>
    </ThemeProvider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used within a Providers component.')
  }

  return context
}