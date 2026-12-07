'use client'

import { Mail, MessageCircle, Phone, MapPin } from 'lucide-react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useAppStore, View } from '@/store/app-store'
import { useSiteSettings } from '@/hooks/use-site-settings'
import { SocialLinks } from '@/components/site/social-links'
import { BrandLogo } from '@/components/site/brand-logo'
import { useTranslation } from '@/lib/i18n'

const CURRENT_YEAR = new Date().getFullYear()

/**
 * Drop-in replacement for src/components/site/site-footer.tsx.
 *
 * Changes:
 *   - The hardcoded social placeholder icons are replaced by the
 *     <SocialLinks /> component which only renders networks that have a
 *     URL configured in Settings.
 *   - The contact column keeps WhatsApp only when a number is set.
 */
export function SiteFooter() {
  const {
    setView,
    setCurrentPropertyId,
    setCurrentNewsId,
  } = useAppStore()
  const pathname = usePathname()
  const router = useRouter()
  const { t } = useTranslation()
  const settings = useSiteSettings()
  const whatsappNumber = settings.contactWhatsapp.replace(/\D/g, '')

  const go = (v: View) => {
    setView(v)
    if (pathname?.startsWith('/actualites/')) {
      setCurrentNewsId(null)
      router.replace('/')
    } else if (pathname?.startsWith('/biens/')) {
      setCurrentPropertyId(null)
      router.replace('/')
    }
  }

  return (
    <footer className="mt-auto border-t bg-secondary/40">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        <div className="grid gap-8 md:grid-cols-4">
          <div>
            <Link
              href="/"
              onClick={() => {
                setView('home')
                setCurrentPropertyId(null)
                setCurrentNewsId(null)
              }}
              className="flex items-center gap-2"
            >
              <BrandLogo />
              <span className="text-base font-bold">{settings.contactName}</span>
            </Link>
            <p className="mt-3 text-sm text-muted-foreground max-w-xs">
              {t('La plateforme immobilière de référence à Yaoundé et Douala. Achetez, louez et découvrez les meilleures opportunités immobilières du Cameroun.')}
            </p>
            <SocialLinks
              className="mt-4"
              size="sm"
              label={t('Suivez-nous')}
            />
          </div>

          <div>
            <h3 className="text-sm font-semibold">{t('Navigation')}</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>
                <button onClick={() => go('home')} className="hover:text-primary">
                  {t('Accueil')}
                </button>
              </li>
              <li>
                <button onClick={() => go('properties')} className="hover:text-primary">
                  {t('Biens')}
                </button>
              </li>
              <li>
                <button onClick={() => go('add-request')} className="hover:text-primary">
                  {t('Demander un bien')}
                </button>
              </li>
              <li>
                <button onClick={() => go('news')} className="hover:text-primary">
                  {t('Actualités')}
                </button>
              </li>
              <li>
                <button onClick={() => go('contact')} className="hover:text-primary">
                  {t('Contact')}
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold">{t('Villes')}</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>Yaoundé</li>
              <li>Douala</li>
            </ul>
            <h3 className="mt-5 text-sm font-semibold">{t('Catégories')}</h3>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li>{t('Location non meublée')}</li>
              <li>{t('Location meublée')}</li>
              <li>{t('Vente immobilière')}</li>
              <li>{t('Sans commission')}</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold">{t('Contact')}</h3>
            <ul className="mt-3 space-y-3 text-sm text-muted-foreground">
              <li className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-primary" />
                {settings.contactAddress}
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-primary" />
                {settings.contactPhone}
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-primary" />
                {settings.contactEmail}
              </li>
              {whatsappNumber && (
                <li className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-primary" />
                  <a
                    href={`https://wa.me/${whatsappNumber}`}
                    target="_blank"
                    rel="noreferrer"
                    className="hover:text-primary"
                  >
                    WhatsApp
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t pt-6 text-center text-xs text-muted-foreground">
          &copy; {CURRENT_YEAR} Immobilier.cm — {t('Tous droits réservés.')}
        </div>
      </div>
    </footer>
  )
}