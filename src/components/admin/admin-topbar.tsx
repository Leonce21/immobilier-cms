'use client'

import { ExternalLink, LogOut, Menu, UserRound } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/store/app-store'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { useAuth } from '@/components/providers/providers'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useTranslation } from '@/lib/i18n'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu'

interface Props {
  title: string
  subtitle?: string
}

export function AdminTopbar({ title, subtitle }: Props) {
  const { setView, locale, setLocale, adminMenuOpen, setAdminMenuOpen } =
    useAppStore()
  const { t } = useTranslation()
  const router = useRouter()
  const { user } = useAuth()
  const [profileOpen, setProfileOpen] = useState(false)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  const openProfile = () => {
    setName(user?.user_metadata?.name ?? '')
    setPhone(user?.user_metadata?.phone ?? '')
    setProfileOpen(true)
  }

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault()
    setSavingProfile(true)
    try {
      const { error } = await createSupabaseBrowserClient().auth.updateUser({
        data: { name: name.trim(), phone: phone.trim() },
      })
      if (error) throw error

      toast.success(t('Profil mis à jour.'))
      setProfileOpen(false)
      router.refresh()
    } catch (error) {
      toast.error(
        error instanceof Error ? t(error.message) : t('Une erreur est survenue.')
      )
    } finally {
      setSavingProfile(false)
    }
  }

  const handleSignOut = async () => {
    const { error } = await createSupabaseBrowserClient().auth.signOut()
    if (error) {
      toast.error(t('La déconnexion a échoué. Veuillez réessayer.'))
      return
    }

    setView('home')
    router.replace('/')
  }

  return (
    <div className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setAdminMenuOpen(true)}
          aria-label={t('Ouvrir le menu')}
          aria-expanded={adminMenuOpen}
          aria-controls="admin-mobile-navigation"
          className="h-11 w-11 shrink-0 rounded-xl md:hidden"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold sm:text-lg">{t(title)}</h1>
          {subtitle && (
            <p className="hidden truncate text-xs text-muted-foreground sm:block">
              {t(subtitle)}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setLocale(locale === 'fr' ? 'en' : 'fr')}
          aria-label={t('Changer de langue')}
          title={t('Changer de langue')}
          className="px-2 font-semibold"
        >
          {locale === 'fr' ? 'EN' : 'FR'}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/')}
          className="hidden sm:inline-flex"
        >
          <ExternalLink className="h-4 w-4" />
          Voir le site
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={<Button variant="outline" size="sm" className="gap-2" />}
          >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/15 text-primary text-xs font-semibold">
                {user?.user_metadata?.name?.[0]?.toUpperCase() ?? 'A'}
              </div>
              <span className="hidden sm:inline max-w-[140px] truncate">
                {user?.user_metadata?.name ?? user?.email}
              </span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel>
                <div className="text-sm font-medium">
                  {user?.user_metadata?.name ?? user?.email}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {user?.email}
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={openProfile}
            >
              <UserRound className="h-4 w-4" />
              {t('Modifier mon profil')}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={handleSignOut}
              className="text-destructive"
            >
              <LogOut className="h-4 w-4" />
              {t('Déconnexion')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('Modifier mon profil')}</DialogTitle>
            <DialogDescription>
              {t('Mettez à jour le nom et le numéro associés à votre compte administrateur.')}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveProfile} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="admin-profile-name">{t('Nom complet')}</Label>
              <Input
                id="admin-profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                autoComplete="name"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="admin-profile-phone">{t('Téléphone')}</Label>
              <Input
                id="admin-profile-phone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                autoComplete="tel"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {t('Adresse e-mail du compte')}: {user?.email}
            </p>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setProfileOpen(false)}
                disabled={savingProfile}
              >
                {t('Annuler')}
              </Button>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile ? t('Enregistrement...') : t('Enregistrer')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
