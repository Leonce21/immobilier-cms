// src/components/site/hero-search.tsx
'use client'

import { useState } from 'react'
import {
  BadgeCheck,
  Building2,
  DollarSign,
  Home,
  KeyRound,
  MapPin,
  Search,
} from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { useLookups } from '@/hooks/use-lookups'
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

const TRUST_STATS: { value: string; fr: string; en: string }[] = [
  { value: '120+', fr: 'biens vérifiés', en: 'verified listings' },
  { value: '24 h', fr: 'réponse moyenne', en: 'average response' },
  { value: '2', fr: 'villes couvertes', en: 'cities covered' },
]

export function HeroSearch() {
  const { setView, setFilters } = useAppStore()
  const { t, locale } = useTranslation()
  const { cities, types } = useLookups()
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

  const fieldLabel =
    'mb-1 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground'

  return (
    <section className="hero-atmosphere relative isolate overflow-hidden text-primary-foreground">
      {/* Atmosphere glows + hairline grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-44 right-[-12%] -z-10 size-[38rem] rounded-full bg-primary/25 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-[-30%] left-[-10%] -z-10 size-[30rem] rounded-full bg-purple-500/15 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(255,255,255,0.045)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.045)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_65%_60%_at_50%_35%,black,transparent)]"
      />

      <div className="mx-auto max-w-7xl px-4 pb-24 pt-16 sm:px-6 sm:pt-24 lg:pt-28">
        <div className="grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr]">
          <div className="max-w-3xl">
            <div className="inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-medium tracking-wide text-white/90 backdrop-blur-xl">
              <span className="relative flex size-2" aria-hidden="true">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-75 motion-reduce:animate-none" />
                <span className="relative inline-flex size-2 rounded-full bg-emerald-400" />
              </span>
              <MapPin className="size-3.5 text-amber-300" />
              {t('Immobilier Cameroun — Yaoundé & Douala')}
            </div>

            <h1 className="mt-7 font-display text-4xl leading-[1.06] tracking-tight text-white sm:text-6xl lg:text-[4rem]">
              {t('Trouvez votre prochain')}{' '}
              <span className="bg-gradient-to-r from-amber-200 via-amber-300 to-amber-200 bg-clip-text italic text-transparent [font-family:var(--font-display-family)]">
                {t('chez-vous')}
              </span>{' '}
              {t('à Yaoundé et Douala.')}
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-7 text-white/70 sm:text-lg sm:leading-8">
              {t('Découvrez des maisons, appartements et terrains sélectionnés à Yaoundé et Douala. Trouvez un lieu de vie qui vous ressemble.')}
            </p>

            <dl className="mt-10 flex max-w-md items-center divide-x divide-white/10">
              {TRUST_STATS.map((stat) => (
                <div key={stat.value} className="px-6 first:pl-0 last:pr-0">
                  <dt className="text-2xl font-semibold tabular-nums text-white">
                    {stat.value}
                  </dt>
                  <dd className="mt-1 text-[11px] font-medium uppercase tracking-wider text-white/55">
                    {locale === 'fr' ? stat.fr : stat.en}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Avatar + floating glass proof chips */}
          <div className="relative hidden lg:block">
            <HeroAvatar />
            <div className="absolute -left-2 top-6 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 shadow-2xl backdrop-blur-xl">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-400/90 text-zinc-900">
                <Building2 className="size-4" />
              </span>
              <span className="text-left">
                <span className="block text-sm font-semibold text-white">{t('120+ biens')}</span>
                <span className="block text-[11px] text-white/60">
                  {t('vérifiés par notre équipe')}
                </span>
              </span>
            </div>
            <div className="absolute -right-2 bottom-8 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/10 px-4 py-3 shadow-2xl backdrop-blur-xl">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-400/90 text-zinc-900">
                <KeyRound className="size-4" />
              </span>
              <span className="text-left">
                <span className="block text-sm font-semibold text-white">
                  {t('Remise des clés')}
                </span>
                <span className="block text-[11px] text-white/60">
                  {t('accompagnée de A à Z')}
                </span>
              </span>
            </div>
          </div>
        </div>

        {/* Search console */}
        <div className="relative z-10 mx-auto mt-14 max-w-6xl rounded-[1.75rem] border border-white/10 bg-card p-2 shadow-[0_32px_90px_rgba(0,0,0,0.4)] sm:p-2.5">
          <div className="grid gap-1 md:grid-cols-2 lg:grid-cols-[1.1fr_1.1fr_1fr_auto] lg:items-stretch lg:divide-x lg:divide-border/70">
            <div className="min-w-0 px-4 py-2.5">
              <label className={fieldLabel}>
                <MapPin className="size-3 text-primary" />
                {t('Ville')}
              </label>
              <Select value={city} onValueChange={(value) => setCity(value ?? '')}>
                <SelectTrigger className="h-11 w-full rounded-xl border-0 bg-transparent px-0 text-[15px] font-medium text-foreground shadow-none focus-visible:ring-0">
                    <SelectValue className="text-foreground" placeholder={t('Toutes les villes')} />
                </SelectTrigger>
                <SelectContent>
                    {cities.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {t(item.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 px-4 py-2.5">
              <label className={fieldLabel}>
                <Home className="size-3 text-primary" />
                {t('Type de bien')}
              </label>
              <Select value={type} onValueChange={(value) => setType(value ?? '')}>
                <SelectTrigger className="h-11 w-full rounded-xl border-0 bg-transparent px-0 text-[15px] font-medium text-foreground shadow-none focus-visible:ring-0">
                  <SelectValue className="text-foreground" placeholder={t('Tous les types')} />
                </SelectTrigger>
                <SelectContent>
                  {types.map((propertyType) => (
                    <SelectItem key={propertyType.value} value={propertyType.value}>
                      {t(propertyType.label)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="min-w-0 px-4 py-2.5">
              <label className={fieldLabel} htmlFor="hero-max-price">
                <DollarSign className="size-3 text-primary" />
                {t('Prix max (FCFA)')}
              </label>
              <Input
                id="hero-max-price"
                type="number"
                min="0"
                inputMode="numeric"
                placeholder={t('Ex: 500000')}
                value={maxPrice}
                onChange={(event) => setMaxPrice(event.target.value)}
                className="h-11 w-full rounded-xl border-0 bg-transparent px-0 text-[15px] font-medium shadow-none focus-visible:ring-0"
              />
            </div>

            <div className="flex items-center p-1.5 lg:pl-5">
              <Button
                size="lg"
                onClick={onSearch}
                className="h-12 w-full rounded-full bg-gradient-to-b from-primary to-blue-700 px-8 text-sm font-semibold shadow-lg shadow-primary/30 transition-transform hover:brightness-110 active:scale-[0.98] motion-reduce:transition-none lg:w-auto"
              >
                <Search className="size-4" />
                {t('Rechercher')}
              </Button>
            </div>
          </div>
        </div>

        <p className="mt-6 flex flex-wrap items-center justify-center gap-x-7 gap-y-2 text-xs text-white/60">
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="size-3.5 text-amber-300" />
            {t('Annonces sélectionnées')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="size-3.5 text-amber-300" />
            {t('Accompagnement local')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <BadgeCheck className="size-3.5 text-amber-300" />
            {t('Sans commission cachée')}
          </span>
        </p>
      </div>
    </section>
  )
}