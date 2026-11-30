'use client'

import { useState } from 'react'
import {
  BadgeCheck,
  Building2,
  DollarSign,
  Home,
  MapPin,
  Search,
} from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { PROPERTY_TYPES, CITIES } from '@/lib/constants'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useTranslation } from '@/lib/i18n'
import { HeroAvatar } from './hero-avatar'

export function HeroSearch() {
  const { setView, setFilters } = useAppStore()
  const { t } = useTranslation()
  const [city, setCity] = useState('')
  const [type, setType] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const onSearch = () => {
    setFilters({
      city: city || undefined,
      type: type || undefined,
      maxPrice: maxPrice || undefined,
    })
    setView('properties')
  }

  return (
    <section className="hero-atmosphere relative isolate overflow-hidden text-primary-foreground">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 -top-56 -z-10 h-[34rem] w-[34rem] rounded-full border border-white/10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-40 -z-10 h-[26rem] w-[26rem] rounded-full border border-white/10"
      />

      <div className="mx-auto max-w-7xl px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:pt-24">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-xs font-medium tracking-wide text-white/90 backdrop-blur">
              <MapPin className="h-3.5 w-3.5 text-accent" />
              {t('Immobilier Cameroun — Yaoundé & Douala')}
            </div>
            <h1 className="mt-6 max-w-3xl font-display text-4xl leading-[1.04] tracking-tight text-white sm:text-5xl lg:text-6xl">
              {t('Trouvez votre prochain chez-vous à Yaoundé et Douala.')}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-7 text-white/75 sm:text-lg">
              {t('Découvrez des maisons, appartements et terrains sélectionnés à Yaoundé et Douala. Trouvez un lieu de vie qui vous ressemble.')}
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-white/80">
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-accent" />
                {t('Annonces sélectionnées')}
              </span>
              <span className="inline-flex items-center gap-2">
                <BadgeCheck className="h-4 w-4 text-accent" />
                {t('Accompagnement local')}
              </span>
            </div>
          </div>

          <HeroAvatar />
        </div>

        <div className="relative z-10 mx-auto mt-10 max-w-6xl rounded-[1.75rem] border border-white/60 bg-card p-3 text-card-foreground shadow-[0_24px_70px_rgba(0,0,0,0.22)] sm:p-4">
          <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1fr_auto]">
            <div className="min-w-0 px-2 py-1">
              <label className="mb-1.5 flex items-center gap-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <MapPin className="h-3 w-3 text-primary" />
                {t('Ville')}
              </label>
              <Select
                value={city}
                onValueChange={(value) => setCity(value ?? '')}
              >
                <SelectTrigger className="h-12 w-full rounded-full border-0 bg-secondary/60 px-4 shadow-none">
                  <SelectValue placeholder={t('Toutes les villes')} />
                </SelectTrigger>
                <SelectContent>
                  {CITIES.map((item) => (
                    <SelectItem key={item} value={item}>
                      {t(item)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 px-2 py-1">
              <label className="mb-1.5 flex items-center gap-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <Home className="h-3 w-3 text-primary" />
                {t('Type de bien')}
              </label>
              <Select
                value={type}
                onValueChange={(value) => setType(value ?? '')}
              >
                <SelectTrigger className="h-12 w-full rounded-full border-0 bg-secondary/60 px-4 shadow-none">
                  <SelectValue placeholder={t('Tous les types')} />
                </SelectTrigger>
                <SelectContent>
                  {PROPERTY_TYPES.map((propertyType) => (
                    <SelectItem
                      key={propertyType.value}
                      value={propertyType.value}
                    >
                      {t(propertyType.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 px-2 py-1">
              <label className="mb-1.5 flex items-center gap-1.5 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <DollarSign className="h-3 w-3 text-primary" />
                {t('Prix max (FCFA)')}
              </label>
              <Input
                type="number"
                min="0"
                inputMode="numeric"
                placeholder={t('Ex: 500000')}
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                className="h-12 rounded-full border-0 bg-secondary/60 px-4 shadow-none"
              />
            </div>

            <div className="flex items-end p-1">
              <Button
                className="h-12 w-full rounded-full px-6 text-sm font-semibold shadow-sm transition-transform active:scale-[0.98] motion-reduce:transition-none md:col-span-2 lg:col-span-1"
                size="lg"
                onClick={onSearch}
              >
                <Search className="h-4 w-4" />
                {t('Rechercher')}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
