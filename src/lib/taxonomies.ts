export const TAXONOMY_ENTITIES = {
  categories: { table: 'property_categories', usageColumn: 'category' },
  types: { table: 'property_types', usageColumn: 'type' },
  cities: { table: 'cities', usageColumn: 'city' },
  'price-ranges': { table: 'price_ranges', usageColumn: null },
} as const

export type TaxonomyEntity = keyof typeof TAXONOMY_ENTITIES

export function getTaxonomyConfig(entity: string) {
  return (
    (TAXONOMY_ENTITIES as Record<string, (typeof TAXONOMY_ENTITIES)[TaxonomyEntity]>)[entity] ??
    null
  )
}