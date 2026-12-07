'use client'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { MapPin, Bed, Bath, Maximize, ArrowRight, Play, Building2 } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { Card } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { formatPrice } from '@/lib/utils'
import { categoryLabel, typeLabel, statusLabel } from '@/lib/constants'
import { cn } from '@/lib/utils'
import {
  getPublicMediaUrl,
  isVideoMediaPath,
  MEDIA_BLUR_DATA_URL,
} from '@/lib/media'
import { useTranslation } from '@/lib/i18n'

export interface PropertyItem {
  id: string
  title: string
  slug: string
  description: string
  price: number
  deposit: number | null
  type: string
  category: string
  city: string
  neighborhood: string
  address: string
  bedrooms: number
  bathrooms: number
  surface: number
  status: string
  images: string[]
  createdAt: string
}

interface PropertyCardProps {
  property: PropertyItem
  className?: string
}

export function PropertyCard({ property, className }: PropertyCardProps) {
  const { setView, setCurrentPropertyId } = useAppStore()
  const { t, locale } = useTranslation()
  const router = useRouter()
  const isForSale = property.category === 'FOR_SALE'

  // Static cover only: first real image. Videos stay in the detail-page
  // gallery where they play on demand — no preview <video> on the card.
  const coverPath = property.images?.find((path) => !isVideoMediaPath(path))
  const hasVideo = !!property.images?.some(isVideoMediaPath)
  const media = coverPath ? getPublicMediaUrl(coverPath) : null

  const location = [property.neighborhood, property.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ')

  const onOpen = () => {
  setCurrentPropertyId(property.id)
  setView('property-detail')
  router.push(`/biens/${property.slug}`)
}

  return (
    <Card
      className={cn(
        'group cursor-pointer gap-0 overflow-hidden rounded-3xl border shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0',
        className
      )}
      onClick={onOpen}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        {media ? (
          <Image
            fill
            unoptimized
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
            src={media}
            alt={property.title}
            placeholder="blur"
            blurDataURL={MEDIA_BLUR_DATA_URL}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-muted text-muted-foreground">
            <Building2 className="size-10" aria-hidden="true" />
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge className="rounded-full bg-primary text-primary-foreground shadow-sm">
            {t(categoryLabel(property.category))}
          </Badge>
        </div>
        {hasVideo && (
          <span
            aria-label={t('Vidéo')}
            title={t('Vidéo')}
            className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-background/90 text-foreground shadow-sm"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
          </span>
        )}
        <div className="absolute bottom-3 right-3">
          <Badge className="rounded-full bg-background/95 text-foreground shadow-sm">
            {t(statusLabel(property.status))}
          </Badge>
        </div>
        <div className="absolute bottom-3 left-3">
          <Badge className="rounded-full bg-background/95 px-3 py-1.5 text-sm font-bold text-foreground shadow-lg backdrop-blur">
            {formatPrice(property.price, isForSale, locale)}
          </Badge>
        </div>
      </div>
      <div className="flex flex-col gap-3 p-4">
        <div>
          <h3 className="line-clamp-1 font-display text-xl font-medium leading-tight">
            {property.title}
          </h3>
          <div className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
            <MapPin className="h-3.5 w-3.5 text-primary" />
            {location}
          </div>
        </div>
        {property.description.trim() && (
          <p className="line-clamp-2 text-sm text-muted-foreground">
            {property.description}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          {property.bedrooms > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1">
              <Bed className="h-3.5 w-3.5" />
              {property.bedrooms} {t('ch.')}
            </span>
          )}
          {property.bathrooms > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1">
              <Bath className="h-3.5 w-3.5" />
              {property.bathrooms} {t('sdb')}
            </span>
          )}
          {property.surface > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1">
              <Maximize className="h-3.5 w-3.5" />
              {property.surface} m²
            </span>
          )}
          <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1">
            {t(typeLabel(property.type))}
          </span>
        </div>
        <div className="mt-1 flex items-end justify-between gap-2">
          <div className="min-w-0">
            {property.deposit ? (
              <div className="text-xs text-muted-foreground">
                {t('Dépôt')}:{' '}
                {formatPrice(property.deposit, false, locale).replace(
                  locale === 'fr' ? '/mois' : '/month',
                  ''
                )}
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">
                {t('Consulter l’annonce')}
              </div>
            )}
          </div>
          <Button
            size="sm"
            variant="outline"
            className="shrink-0 rounded-full transition-colors group-hover:bg-primary group-hover:text-primary-foreground motion-reduce:transition-none"
            aria-label={`${t('Voir détails')} : ${property.title}`}
            onClick={(e) => {
              e.stopPropagation()
              onOpen()
            }}
          >
            {t('Voir détails')}
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </Card>
  )
}