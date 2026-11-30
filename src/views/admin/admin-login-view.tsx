'use client'

import { useState } from 'react'
import { Loader2, LogIn } from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useTranslation } from '@/lib/i18n'

export function AdminLoginView() {
  const { t } = useTranslation()
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data, error } = await createSupabaseBrowserClient().auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (error) {
        toast.error(
          error.message === 'Email not confirmed'
            ? t('Veuillez confirmer votre adresse email avant de vous connecter.')
            : t('Email ou mot de passe incorrect.')
        )
        return
      }

      if (data.user.app_metadata?.role !== 'ADMIN') {
        const { error: signOutError } =
          await createSupabaseBrowserClient().auth.signOut()
        if (signOutError) throw signOutError
        toast.error(t('Accès réservé à l’administration.'))
        return
      }

      toast.success(t('Connexion réussie.'))
      router.refresh()
    } catch (error) {
      console.error('Supabase sign-in failed:', error)
      toast.error(t('Impossible de se connecter. Veuillez réessayer.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <Card className="rounded-2xl p-6 shadow-md sm:p-8">
        <div className="text-center">
          <h1 className="text-2xl font-bold">{t('Administration')}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {t('Connectez-vous pour gérer Immobilier.cm.')}
          </p>
        </div>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <Label htmlFor="l-email" className="text-xs">
              {t('Email')}
            </Label>
            <Input
              id="l-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@exemple.com"
              required
            />
          </div>
          <div>
            <Label htmlFor="l-password" className="text-xs">
              {t('Mot de passe')}
            </Label>
            <Input
              id="l-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {t('Connexion...')}
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                {t('Se connecter')}
              </>
            )}
          </Button>
        </form>

      </Card>
    </div>
  )
}
