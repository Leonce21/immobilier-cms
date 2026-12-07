'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchApiJson } from '@/lib/api'
import { CATEGORIES, CITIES, PROPERTY_TYPES } from '@/lib/constants'

interface Item {
  id: string
  value?: string
  label: string
  active: boolean
  min_amount?: number | null
  max_amount?: number | null
}
export interface LookupOption {
  value: string
  label: string
}

function useTaxonomy(entity: string) {
  return useQuery({
    queryKey: ['taxonomies', entity], // same key as the admin screens, so edits refresh here
    queryFn: () => fetchApiJson<Item[]>(`/api/taxonomies/${entity}`),
    staleTime: 60_000,
  })
}

function toOptions(items: Item[] | undefined, fallback: LookupOption[]): LookupOption[] {
  if (items === undefined) return fallback
  return items
    .filter((item): item is Item & { value: string } => item.active && !!item.value)
    .map((item) => ({ value: item.value, label: item.label }))
}

export function useLookups() {
  const cities = useTaxonomy('cities')
  const types = useTaxonomy('types')
  const categories = useTaxonomy('categories')
  const ranges = useTaxonomy('price-ranges')
  return {
    cities: toOptions(cities.data, CITIES.map((c) => ({ value: c, label: c }))),
    types: toOptions(types.data, PROPERTY_TYPES),
    categories: toOptions(
      categories.data,
      CATEGORIES.map((c) => ({ value: c.value, label: c.label }))
    ),
    priceRanges: (ranges.data ?? []).filter((r) => r.active),
  }
}