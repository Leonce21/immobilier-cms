'use client'

import Image from 'next/image'
import { useReducedMotion } from 'framer-motion'
import { MapPin, Bed, Bath, Maximize, ArrowRight } from 'lucide-react'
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
  featured: boolean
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
  const reduceMotion = useReducedMotion()
  const isForSale = property.category === 'FOR_SALE'
  const mediaPath =
    property.images?.find((path) => !isVideoMediaPath(path)) ??
    property.images?.[0]
  const isVideo = !!mediaPath && isVideoMediaPath(mediaPath)
  const media =
    (mediaPath && getPublicMediaUrl(mediaPath)) ||
    'https://images.unsplash.com/photo-1568605114967-8130fde4f5f5?w=800&q=80'
  const location = [property.neighborhood, property.city]
    .map((part) => part.trim())
    .filter(Boolean)
    .join(', ')

  const onOpen = () => {
    setCurrentPropertyId(property.id)
    setView('property-detail')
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
        {isVideo ? (
          <video
            src={media}
            autoPlay={reduceMotion === false}
            muted
            loop={reduceMotion === false}
            playsInline
            preload="metadata"
            controls={reduceMotion === true}
            aria-label={`${property.title} — ${t('aperçu vidéo')}`}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
            onClick={(event) => event.stopPropagation()}
          />
        ) : (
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
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge className="rounded-full bg-primary text-primary-foreground shadow-sm">
            {t(categoryLabel(property.category))}
          </Badge>
          {property.featured && (
            <Badge className="rounded-full bg-accent text-accent-foreground shadow-sm">
              {t('Coup de cœur')}
            </Badge>
          )}
        </div>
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

        <p className="line-clamp-2 text-sm text-muted-foreground">
          {property.description}
        </p>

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
          <span className="inline-flex items-center gap-1 rounded-full border bg-background px-2.5 py-1">
            <Maximize className="h-3.5 w-3.5" />
            {property.surface} m²
          </span>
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
