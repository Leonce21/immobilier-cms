'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  ArrowLeft,
  MapPin,
  Bed,
  Bath,
  Maximize,
  Tag,
  Home,
  CheckCircle,
  XCircle,
  ArrowRight,
  Mail,
  Phone,
  Loader2,
} from 'lucide-react'
import { ShareButton } from '@/components/site/share-button'
import { useAppStore } from '@/store/app-store'
import { useRouter } from 'next/navigation'
import { PropertyGallery } from '@/components/site/property-gallery'
import { RequestForm } from '@/components/site/request-form'
import { PropertyDetailSkeleton } from '@/components/site/content-skeletons'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { AvailabilityAlertForm } from '@/components/site/availability-alert-form'
import { PropertyStatusBadge } from '@/components/admin/property-status-badge'
import type { PropertyStatus } from '@/lib/property-status'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { formatPrice, formatDate } from '@/lib/utils'
import { categoryLabel, typeLabel, statusLabel } from '@/lib/constants'
import { fetchApiJson } from '@/lib/api'
import { useSiteSettings } from '@/hooks/use-site-settings'
import { useTranslation } from '@/lib/i18n'

async function fetchProperty(id: string) {
  return fetchApiJson<PropertyDetail>(`/api/properties/${id}`)
}

interface PropertyDetail {
  id: string
  title: string
  description: string
  price: number
  deposit: number | null
  type: string
  category: string
  city: string
  neighborhood: string
  address: string
  slug: string
  bedrooms: number
  bathrooms: number
  mapsUrl?: string
  surface: number
  status: string
  featured: boolean
  images: string[]
  createdAt: string
}

export function PropertyDetailView() {
  const { currentPropertyId, setView } = useAppStore()
  const { t, locale } = useTranslation()
  const router = useRouter()
  const settings = useSiteSettings()
  const [requestOpen, setRequestOpen] = useState(false)
  const {
    data: property,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useQuery({
    queryKey: ['property', currentPropertyId],
    queryFn: () => fetchProperty(currentPropertyId!),
    enabled: !!currentPropertyId,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  const backToProperties = () => {
    setView('properties')
    router.replace('/')
  }

  if (isLoading) {
    return <PropertyDetailSkeleton />
  }

  if (isError && !property) {
    return (
      <div
        className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6"
        role="alert"
      >
        <h2 className="font-display text-2xl">
          {t('Le bien n’a pas pu être chargé.')}
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('Veuillez réessayer dans quelques instants.')}
        </p>
        <Button
          className="mt-5 rounded-full"
          onClick={() => void refetch()}
          disabled={isFetching}
        >
          {isFetching && <Loader2 className="h-4 w-4 animate-spin" />}
          {t('Réessayer')}
        </Button>
      </div>
    )
  }

  if (!property) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 text-center sm:px-6">
        <h2 className="text-lg font-semibold">{t('Bien introuvable')}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Ce bien n’est plus disponible.')}
        </p>
        <Button className="mt-4" onClick={backToProperties}>
          {t('Voir tous les biens')}
        </Button>
      </div>
    )
  }

  const isForSale = property.category === 'FOR_SALE'
  const available = property.status === 'AVAILABLE'
  const price = formatPrice(property.price, isForSale, locale)
  const location = [property.neighborhood, property.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ')

  const attributes = [
    { label: 'Type', value: t(typeLabel(property.type)), icon: Home },
    { label: 'Catégorie', value: t(categoryLabel(property.category)), icon: Tag },
    { label: 'Surface', value: `${property.surface} m²`, icon: Maximize },
    { label: 'Chambres', value: property.bedrooms || '—', icon: Bed },
    { label: 'Salles de bain', value: property.bathrooms || '—', icon: Bath },
    {
      label: 'Statut',
      value: t(statusLabel(property.status)),
      icon: available ? CheckCircle : XCircle,
    },
  ]

  const contactLinks = (
    <div className="space-y-2.5">
      <div className="text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
        {t('Besoin d’aide ?')}
      </div>
      <a
        href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`}
        className="flex items-center gap-2.5 text-sm hover:text-primary"
      >
        <Phone className="h-4 w-4 text-primary" />
        {settings.contactPhone}
      </a>
      <a
        href={`mailto:${settings.contactEmail}`}
        className="flex items-center gap-2.5 text-sm hover:text-primary"
      >
        <Mail className="h-4 w-4 text-primary" />
        {settings.contactEmail}
      </a>
    </div>
  )

  return (
    <div className="mx-auto max-w-6xl px-4 pb-8 pt-6 sm:px-6">
      <Button
        variant="ghost"
        size="sm"
        className="-ml-2 rounded-full"
        onClick={backToProperties}
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Retour aux biens')}
      </Button>

      <div className="mt-4 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-14">
        <div className="min-w-0">
          <PropertyGallery images={property.images} alt={property.title} />

          <div className="mt-10">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="h-6 rounded-full bg-primary px-3 text-primary-foreground">
                {t(categoryLabel(property.category))}
              </Badge>
              <Badge variant="outline" className="h-6 rounded-full px-3">
                {t(typeLabel(property.type))}
              </Badge>
              {property.featured && (
                <Badge className="h-6 rounded-full bg-accent px-3 text-accent-foreground">
                  {t('Coup de cœur')}
                </Badge>

              )}
              {!available && (
                <PropertyStatusBadge status={property.status as PropertyStatus} />
              )}
            </div>

            <h1 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">
              {property.title}
            </h1>
            <div className="mt-2 flex items-center gap-1.5 text-base text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0 text-primary" />
              <span>
                {location}
                {property.address ? ` — ${property.address}` : ''}
              </span>
            </div>
            {property.mapsUrl?.trim() ? (
              <a
                href={property.mapsUrl.trim()}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
              >
                <MapPin className="h-3.5 w-3.5" />
                {locale === 'fr' ? 'Voir sur Google Maps' : 'View on Google Maps'}
              </a>
            ) : null}



            <div className="mt-6 flex flex-wrap items-baseline gap-x-4 gap-y-2">
              <div className="text-4xl font-semibold tracking-tight text-primary">
                {price}
              </div>
              {property.deposit ? (
                <span className="rounded-full bg-secondary px-3 py-1 text-sm text-secondary-foreground">
                  {t('Dépôt')}:{' '}
                  {formatPrice(property.deposit, false, locale).replace(
                    locale === 'fr' ? '/mois' : '/month',
                    ''
                  )}
                </span>
              ) : null}
            </div>
            <ShareButton path={`/biens/${property.slug}`} title={property.title} />

            <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-3xl border bg-border sm:grid-cols-3">
              {attributes.map((a) => {
                const Icon = a.icon
                return (
                  <div key={a.label} className="bg-card p-5">
                    <dt className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <Icon className="h-3.5 w-3.5 text-primary" />
                      {t(a.label)}
                    </dt>
                    <dd className="mt-1.5 text-lg font-semibold tracking-tight">
                      {a.value}
                    </dd>
                  </div>
                )
              })}
            </dl>

            {property.description && (
              <section className="mt-12">
                <h2 className="text-2xl font-semibold tracking-tight">
                  {t('À propos de ce bien')}
                </h2>
                <p className="mt-4 max-w-2xl whitespace-pre-line text-base leading-7 text-foreground/85">
                  {property.description}
                </p>
              </section>
            )}

            <div className="mt-6 text-xs text-muted-foreground">
              {t('Publié le')} {formatDate(property.createdAt, locale)}
            </div>

            {/* Mobile: contact block (desktop has it in the sticky card) */}
            <div className="mt-10 rounded-3xl border bg-card p-5 lg:hidden">
              {contactLinks}
            </div>
          </div>
        </div>

        {/* Desktop: sticky request card */}
        <aside className="hidden lg:sticky lg:top-24 lg:block lg:self-start">
          <div className="rounded-3xl border bg-card p-6 shadow-sm">
            <h2 className="text-xl font-semibold tracking-tight">
              {t('Intéressé par ce bien ?')}
            </h2>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">
              {t('Envoyez-nous une demande, nous vous recontactons rapidement.')}
            </p>
            {available ? (
              <Button
                className="mt-5 h-12 w-full rounded-full text-base font-semibold"
                onClick={() => setRequestOpen(true)}
              >
                {t('Faire une demande')}
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <div className="mt-5">
                <AvailabilityAlertForm
                  propertyId={property.id}
                  status={property.status as PropertyStatus}
                />
              </div>
            )}
            <div className="mt-6 border-t pt-5">{contactLinks}</div>
          </div>
        </aside>
      </div>

      {/* Mobile: sticky bottom bar (stays inside the page, so it never covers the footer) */}
      <div className="sticky bottom-0 z-30 -mx-4 mt-8 border-t bg-background/85 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-xl sm:-mx-6 sm:px-6 lg:hidden">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="truncate text-base font-semibold">{price}</div>
            <div className="truncate text-xs text-muted-foreground">
              {property.title}
            </div>
          </div>
          <Button
            className="h-11 shrink-0 rounded-full px-5 font-semibold"
            disabled={!available}
            onClick={() => setRequestOpen(true)}
          >
            {t('Faire une demande')}
          </Button>
        </div>
      </div>

      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('Faire une demande')}</DialogTitle>
            <DialogDescription>
              {t('Nous reviendrons vers vous sous 24h.')}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-2">
            <RequestForm
              propertyId={property.id}
              compact
              onDone={() => setRequestOpen(false)}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}