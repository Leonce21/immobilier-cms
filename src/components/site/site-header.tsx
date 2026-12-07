'use client'

import {
  Home,
  Building2,
  PlusCircle,
  Newspaper,
  Phone,
  Moon,
  Sun,
  Menu,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useAppStore, View } from '@/store/app-store'
import { cn } from '@/lib/utils'
import { useTranslation } from '@/lib/i18n'
import { BrandLogo } from '@/components/site/brand-logo'

const NAV: { label: string; view: View; icon: LucideIcon }[] = [
  { label: 'Accueil', view: 'home', icon: Home },
  { label: 'Biens', view: 'properties', icon: Building2 },
  { label: 'Demander', view: 'add-request', icon: PlusCircle },
  { label: 'Actualités', view: 'news', icon: Newspaper },
  { label: 'Contact', view: 'contact', icon: Phone },
]

function isNavActive(current: View, item: View) {
  if (current === item) return true
  if (item === 'news' && current === 'news-detail') return true
  if (item === 'properties' && current === 'property-detail') return true
  return false
}

export function SiteHeader() {
  const { theme, setTheme } = useTheme()
  const {
    view,
    setView,
    setCurrentPropertyId,
    setCurrentNewsId,
    locale,
    setLocale,
  } = useAppStore()
  const { t } = useTranslation()
  const [mobileOpen, setMobileOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  const go = (v: View) => {
    setView(v)
    setMobileOpen(false)
    // Leaving a deep-linked detail URL must change the route, not only the store.
    if (pathname?.startsWith('/actualites/')) {
      setCurrentNewsId(null)
      router.replace('/')
    } else if (pathname?.startsWith('/biens/')) {
      setCurrentPropertyId(null)
      router.replace('/')
    }
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          onClick={() => {
            setView('home')
            setCurrentPropertyId(null)
            setCurrentNewsId(null)
            setMobileOpen(false)
          }}
          className="flex items-center gap-2 text-left"
          aria-label={`${t('Accueil')} Immobilier.cm`}
        >
          <BrandLogo />
          <div className="hidden sm:block">
            <div className="text-base font-bold leading-none tracking-tight">
              Immobilier<span className="text-primary">.cm</span>
            </div>
            <div className="text-[11px] text-muted-foreground">
              Yaoundé & Douala
            </div>
          </div>
        </Link>

        <nav
        aria-label={t('Navigation principale')}
        className="hidden md:flex items-center gap-1"
      >
        {NAV.map((item) => {
          const Icon = item.icon
          const active = isNavActive(view, item.view)
          return (
            <Button
              key={item.view}
              variant={active ? 'default' : 'ghost'}
              size="sm"
              onClick={() => go(item.view)}
              className={cn(active ? 'shadow-sm' : 'text-foreground/80')}
            >
              <Icon className="h-4 w-4" />
              {t(item.label)}
            </Button>
          )
        })}
      </nav>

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
            variant="ghost"
            size="icon"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            aria-label={t('Changer de thème')}
          >
            <Sun className="h-4 w-4 dark:hidden" />
            <Moon className="h-4 w-4 hidden dark:block" />
          </Button>
          <Button
            variant="outline"
            size="icon"
            className="h-10 w-10 rounded-xl md:hidden"
            onClick={() => setMobileOpen((open) => !open)}
            aria-label={t(mobileOpen ? 'Fermer le menu' : 'Ouvrir le menu')}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-navigation"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>
      {mobileOpen && (
        <nav
          id="public-mobile-navigation"
          aria-label={t('Navigation principale')}
          className="border-t bg-background p-4 md:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-1">
            {NAV.map((item) => {
              const Icon = item.icon
              return (
                <Button
                  key={item.view}
                  variant={isNavActive(view, item.view) ? 'default' : 'ghost'}
                  size="sm"
                  className="justify-start"
                  onClick={() => go(item.view)}
                >
                  <Icon className="h-4 w-4" />
                  {t(item.label)}
                </Button>
              )
            })}
          </div>
        </nav>
      )}
    </header>
  )
}
