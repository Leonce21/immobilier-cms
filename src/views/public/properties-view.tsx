'use client'

import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Loader2, Search } from 'lucide-react'
import { useAppStore, type Filters } from '@/store/app-store'
import { fetchApiJson } from '@/lib/api'
import { PropertyCard, PropertyItem } from '@/components/site/property-card'
import { PropertyFilters } from '@/components/site/property-filters'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
  PaginationLink,
} from '@/components/ui/pagination'
import { useTranslation } from '@/lib/i18n'

const PAGE_SIZE = 8

async function fetchProperties(filters: Filters) {
  const params = new URLSearchParams()
  if (filters.q) params.set('q', filters.q)
  if (filters.type) params.set('type', filters.type)
  if (filters.category) params.set('category', filters.category)
  if (filters.city) params.set('city', filters.city)
  if (filters.minPrice) params.set('minPrice', filters.minPrice)
  if (filters.maxPrice) params.set('maxPrice', filters.maxPrice)
  if (filters.bedrooms) params.set('bedrooms', filters.bedrooms)
  if (filters.sort) params.set('sort', filters.sort)
  return fetchApiJson<PropertyItem[]>(`/api/properties?${params.toString()}`)
}

export function PropertiesView() {
  const { filters, patchFilters, setView } = useAppStore()
  const { t, locale } = useTranslation()
  const [page, setPage] = useState(1)

  const q = useQuery<PropertyItem[]>({
    queryKey: ['properties', filters],
    queryFn: () => fetchProperties(filters),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  const items = q.data || []
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE))
  const paged = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  const onSortChange = (v: string) => {
    patchFilters({ sort: v })
    setPage(1)
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold sm:text-3xl">{t('Tous les biens')}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {q.isLoading
            ? t('Chargement...')
            : locale === 'fr'
              ? `${items.length} bien${items.length > 1 ? 's' : ''} trouvé${items.length > 1 ? 's' : ''}.`
              : `${items.length} ${items.length === 1 ? 'property' : 'properties'} found.`}
        </p>
      </div>

      {/* Mobile search bar */}
      <div className="mb-4 lg:hidden">
        <Input
          placeholder={t('Rechercher...')}
          value={filters.q || ''}
          onChange={(e) => patchFilters({ q: e.target.value })}
          className="w-full"
        />
      </div>

      <div className="flex flex-col gap-6 lg:flex-row">
        <PropertyFilters className="lg:w-64 lg:shrink-0" />

        <div className="flex-1">
          <div className="mb-4 flex flex-wrap items-center gap-2 justify-between">
            <div className="flex items-center gap-2">
              <Select
                value={filters.sort || 'newest'}
                onValueChange={(v) => v !== null && onSortChange(v)}
              >
                <SelectTrigger className="w-[180px]">
                  <Search className="h-3.5 w-3.5" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="newest">{t('Plus récents')}</SelectItem>
                  <SelectItem value="price-asc">{t('Prix croissant')}</SelectItem>
                  <SelectItem value="price-desc">{t('Prix décroissant')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <Button variant="ghost" size="sm" onClick={() => setView('home')}>
              {t('Retour à l’accueil')}
            </Button>
          </div>

          {q.isLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div
                  key={i}
                  className="aspect-[4/3] animate-pulse rounded-2xl bg-muted"
                />
              ))}
            </div>
          ) : paged.length === 0 ? (
            <div className="rounded-2xl border bg-card p-12 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Loader2 className="h-5 w-5" />
              </div>
              <h3 className="mt-3 text-base font-semibold">{t('Aucun bien trouvé')}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {t('Essayez d’élargir vos filtres ou de réinitialiser la recherche.')}
              </p>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {paged.map((p) => (
                <PropertyCard key={p.id} property={p} />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <Pagination
              aria-label={t('Pagination')}
              className="mt-6"
            >
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    aria-label={t('Page précédente')}
                    text={t('Précédent')}
                    onClick={(e) => {
                      e.preventDefault()
                      setPage((p) => Math.max(1, p - 1))
                    }}
                    aria-disabled={page === 1}
                    className={
                      page === 1 ? 'pointer-events-none opacity-50' : ''
                    }
                  />
                </PaginationItem>
                {Array.from({ length: totalPages }).map((_, i) => (
                  <PaginationItem key={i}>
                    <PaginationLink
                      href="#"
                      isActive={page === i + 1}
                      onClick={(e) => {
                        e.preventDefault()
                        setPage(i + 1)
                      }}
                    >
                      {i + 1}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    aria-label={t('Page suivante')}
                    text={t('Suivant')}
                    onClick={(e) => {
                      e.preventDefault()
                      setPage((p) => Math.min(totalPages, p + 1))
                    }}
                    aria-disabled={page === totalPages}
                    className={
                      page === totalPages
                        ? 'pointer-events-none opacity-50'
                        : ''
                    }
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          )}
        </div>
      </div>
    </div>
  )
}
