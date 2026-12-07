'use client'

import { useQuery } from '@tanstack/react-query'
import {
  ArrowUpRight,
  Building2,
  Handshake,
  Loader2,
  TrendingUp,
} from 'lucide-react'
import { useRouter } from 'next/navigation'
import { motion, useReducedMotion, type Variants } from 'framer-motion'
import { useAppStore } from '@/store/app-store'
import { HeroSearch } from '@/components/site/hero-search'
import { HowItWorks } from '@/components/site/how-it-works'
import { PropertyCard, PropertyItem } from '@/components/site/property-card'
import { NewsCard, NewsItem } from '@/components/site/news-card'
import {
  NewsCardSkeleton,
  PropertyCardSkeleton,
} from '@/components/site/content-skeletons'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { CATEGORIES } from '@/lib/constants'
import { fetchApiJson } from '@/lib/api'
import { useTranslation } from '@/lib/i18n'

const revealContainer: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.065 },
  },
}

const revealItem: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.22, ease: 'easeOut' },
  },
}

const CATEGORY_ART: Record<
  string,
  { icon: 'house' | 'sofa' | 'key' | 'handshake'; surface: string; ink: string }
> = {
  RENT_UNFURNISHED: {
    icon: 'house',
    surface: 'bg-emerald-50 dark:bg-emerald-950/35',
    ink: 'text-emerald-800 dark:text-emerald-200',
  },
  RENT_FURNISHED: {
    icon: 'sofa',
    surface: 'bg-amber-50 dark:bg-amber-950/35',
    ink: 'text-amber-800 dark:text-amber-200',
  },
  FOR_SALE: {
    icon: 'key',
    surface: 'bg-sky-50 dark:bg-sky-950/35',
    ink: 'text-sky-800 dark:text-sky-200',
  },
  NO_COMMISSION: {
    icon: 'handshake',
    surface: 'bg-orange-50 dark:bg-orange-950/30',
    ink: 'text-orange-800 dark:text-orange-200',
  },
}

function CategoryIcon({ kind }: { kind: 'house' | 'sofa' | 'key' | 'handshake' }) {
  const sharedProps = {
    'aria-hidden': true as const,
    className: 'h-16 w-16',
    fill: 'none',
    stroke: 'currentColor',
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    strokeWidth: 1.35,
    viewBox: '0 0 48 48',
  }

  if (kind === 'house') {
    return (
      <svg {...sharedProps}>
        <path d="m6 22 18-16 18 16" />
        <path d="M11 20v21h26V20M20 41V28h8v13" />
        <path d="M16 25h4M29 25h4" />
      </svg>
    )
  }

  if (kind === 'sofa') {
    return (
      <svg {...sharedProps}>
        <path d="M10 25v-6a5 5 0 0 1 5-5h18a5 5 0 0 1 5 5v6" />
        <path d="M8 24a4 4 0 0 0-4 4v9h40v-9a4 4 0 0 0-4-4H8Z" />
        <path d="M8 37v5m32-5v5M13 24v7h22v-7" />
      </svg>
    )
  }

  if (kind === 'key') {
    return (
      <svg {...sharedProps}>
        <circle cx="17" cy="29" r="10" />
        <circle cx="17" cy="29" r="2" />
        <path d="m24 22 16-16 4 4-4 4 3 3-5 5-3-3-6 6" />
      </svg>
    )
  }

    return (
    <Handshake
      aria-hidden="true"
      className="h-16 w-16"
      strokeWidth={1.35}
    />
  )
}

async function fetchHomeProperties() {
  return fetchApiJson<PropertyItem[]>('/api/properties?status=AVAILABLE')
}

async function fetchNews() {
  return fetchApiJson<NewsItem[]>('/api/news')
}

export function HomeView() {
  const { setView, setFilters, setCurrentNewsId } = useAppStore()
  const { t } = useTranslation()
  const router = useRouter()
  const reduceMotion = useReducedMotion()
  const propertiesQ = useQuery<PropertyItem[]>({
    queryKey: ['properties', 'home'],
    queryFn: fetchHomeProperties,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })
  const newsQ = useQuery<NewsItem[]>({
    queryKey: ['news-public'],
    queryFn: fetchNews,
  })

  const properties = (propertiesQ.data ?? []).slice(0, 8)
  const news = (newsQ.data ?? []).slice(0, 3)

  const openNews = (article: NewsItem) => {
  setCurrentNewsId(article.id)
  setView('news-detail')
  router.push(`/actualites/${article.slug}`)
}

  const revealProps = {
    initial: reduceMotion ? false : 'hidden',
    whileInView: 'visible' as const,
    viewport: { once: true, amount: 0.12 },
    variants: revealContainer,
  }

  return (
    <div>
      <HeroSearch />

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="mb-8 max-w-2xl">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
            {t('Nos catégories')}
          </span>
          <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
            {t('Trouvez votre type de bien')}
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-6 text-muted-foreground sm:text-base">
            {t('Quatre formules adaptées à votre situation.')}
          </p>
        </div>
        <motion.div
          {...revealProps}
          className="grid gap-4 md:grid-cols-2 lg:grid-cols-12"
        >
          {CATEGORIES.map((category, index) => {
            const art = CATEGORY_ART[category.value]
            const spanClass =
              index === 0 || index === 3 ? 'lg:col-span-5' : 'lg:col-span-7'

            return (
              <motion.div
                key={category.value}
                variants={revealItem}
                className={spanClass}
              >
                <Card
                  className={`group h-full min-h-64 overflow-hidden rounded-3xl border-0 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${art.surface}`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setFilters({ category: category.value })
                      setView('properties')
                    }}
                    className="relative flex h-full min-h-64 w-full flex-col items-start justify-between overflow-hidden p-6 text-left sm:p-8"
                  >
                    <div className={`absolute right-6 top-6 ${art.ink} opacity-75 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100`}>
                      <CategoryIcon kind={art.icon} />
                    </div>
                    <span className={`text-xs font-semibold uppercase tracking-[0.16em] ${art.ink}`}>
                      {t(category.label)}
                    </span>
                    <div className="relative z-10 mt-16 max-w-sm">
                      <h3 className="font-display text-2xl leading-tight tracking-tight text-foreground sm:text-3xl">
                        {t(category.title)}
                      </h3>
                      <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                        {t(category.description)}
                      </p>
                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary">
                        {t('Explorer')}
                        <ArrowUpRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transition-none" />
                      </span>
                    </div>
                  </button>
                </Card>
              </motion.div>
            )
          })}
        </motion.div>
      </section>

      <HowItWorks />

      <section className="border-y bg-secondary/35 py-16 lg:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div className="max-w-md">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              {t('Nos services')}
            </span>
            <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {t('Un accompagnement complet')}
            </h2>
            <p className="mt-4 text-sm leading-6 text-muted-foreground sm:text-base">
              {t('Un interlocuteur local pour avancer avec confiance, de la recherche à la remise des clés.')}
            </p>
          </div>
          <div className="divide-y divide-border">
            {[
              {
                icon: Building2,
                title: 'Gestion immobilière',
                details: [
                  'Recherche de locataires',
                  'Optimisation du rendement',
                  'Suivi administratif et technique',
                ],
              },
              {
                icon: TrendingUp,
                title: 'Conseil et accompagnement',
                details: [
                  'Recherche et sélection de biens',
                  'Négociation des meilleures conditions',
                  'Visite et suivi du dossier',
                ],
              },
              {
                icon: Handshake,
                title: 'Un service à taille humaine',
                details: [
                  'Des conseils adaptés au marché local',
                  'Un suivi clair à chaque étape',
                ],
              },
            ].map((service) => {
              const Icon = service.icon
              return (
                <div
                  key={service.title}
                  className="grid gap-3 py-5 sm:grid-cols-[2rem_1fr] sm:gap-5"
                >
                  <Icon className="mt-1 h-5 w-5 text-accent-foreground" />
                  <div>
                    <h3 className="font-semibold">{t(service.title)}</h3>
                    <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted-foreground">
                      {service.details.map((detail) => (
                        <li key={detail}>{t(detail)}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
              {t('Nouveautés')}
            </span>
            <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
              {t('Derniers biens')}
            </h2>
          </div>
          <Button
            variant="outline"
            className="rounded-full"
            onClick={() => setView('properties')}
          >
            {t('Voir tous les biens')}
            <ArrowUpRight className="h-4 w-4" />
          </Button>
        </div>

        <motion.div
          {...revealProps}
          className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
        >
          {propertiesQ.isError ? (
            <div
              className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 sm:col-span-2 lg:col-span-4"
              role="alert"
            >
              <p className="text-sm text-muted-foreground">
                {t('Les biens n’ont pas pu être chargés.')}
              </p>
              <Button
                variant="outline"
                onClick={() => void propertiesQ.refetch()}
                disabled={propertiesQ.isFetching}
              >
                {propertiesQ.isFetching && (
                  <Loader2 className="h-4 w-4 animate-spin" />
                )}
                {t('Réessayer')}
              </Button>
            </div>
          ) : propertiesQ.isLoading
            ? Array.from({ length: 4 }, (_, index) => (
                <PropertyCardSkeleton key={index} />
              ))
            : properties.map((property) => (
                <motion.div key={property.id} variants={revealItem}>
                  <PropertyCard property={property} />
                </motion.div>
              ))}
        </motion.div>
        {properties.length === 0 &&
          !propertiesQ.isLoading &&
          !propertiesQ.isError && (
          <div className="mt-8 flex flex-col items-start gap-5 rounded-3xl border border-dashed bg-card p-6 sm:flex-row sm:items-center sm:p-8">
            <svg
              aria-hidden="true"
              className="h-20 w-20 shrink-0 text-primary/70"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="1.25"
              viewBox="0 0 80 80"
            >
              <path d="m10 38 30-25 30 25M18 34v34h44V34M32 68V47h16v21" />
              <path d="M27 39h5m16 0h5" />
            </svg>
            <div className="max-w-lg">
              <h3 className="font-display text-2xl">
                {t('Aucun bien disponible pour le moment.')}
              </h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                {t('Parcourez toutes les annonces disponibles pour trouver celle qui vous correspond.')}
              </p>
              <Button
                className="mt-4 rounded-full"
                onClick={() => setView('properties')}
              >
                {t('Découvrir les biens')}
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </section>

      <section className="bg-secondary/30 py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                {t('Actualités')}
              </span>
              <h2 className="mt-3 font-display text-3xl leading-tight tracking-tight sm:text-4xl">
                {t('Les dernières actualités')}
              </h2>
            </div>
            <Button
              variant="outline"
              className="rounded-full"
              onClick={() => setView('news')}
            >
              {t('Toutes les actualités')}
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          </div>

          <motion.div
            {...revealProps}
            className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
          >
            {newsQ.isError ? (
              <div
                className="flex flex-col items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-5 sm:col-span-2 lg:col-span-3"
                role="alert"
              >
                <p className="text-sm text-muted-foreground">
                  {t('Les actualités n’ont pas pu être chargées.')}
                </p>
                <Button
                  variant="outline"
                  onClick={() => void newsQ.refetch()}
                  disabled={newsQ.isFetching}
                >
                  {newsQ.isFetching && (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  )}
                  {t('Réessayer')}
                </Button>
              </div>
            ) : newsQ.isLoading
              ? Array.from({ length: 3 }, (_, index) => (
                  <NewsCardSkeleton key={index} />
                ))
              : news.map((article) => (
                  <motion.div
                    key={article.id}
                    variants={revealItem}
                    className="cursor-pointer"
                    onClick={() => openNews(article)}
                  >
                    <NewsCard news={article} />
                  </motion.div>
                ))}
          </motion.div>
          {news.length === 0 && !newsQ.isLoading && !newsQ.isError && (
            <div className="mt-8 flex flex-col items-start gap-6 rounded-3xl border bg-card p-6 sm:flex-row sm:items-center sm:p-8">
              <svg
                aria-hidden="true"
                className="h-20 w-20 shrink-0 text-primary/70"
                fill="none"
                stroke="currentColor"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="1.25"
                viewBox="0 0 80 80"
              >
                <path d="m10 31 30-18 30 18M16 29v39h48V29M27 40h26m-26 9h26m-26 9h17" />
                <path d="M35 13v13" />
              </svg>
              <div className="max-w-lg">
                <h3 className="font-display text-2xl">
                  {t('Les actualités arrivent bientôt.')}
                </h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {t('En attendant, découvrez les biens disponibles à Yaoundé et Douala.')}
                </p>
                <Button
                  className="mt-4 rounded-full"
                  onClick={() => setView('properties')}
                >
                  {t('Découvrir les biens')}
                  <ArrowUpRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}
