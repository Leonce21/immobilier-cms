export const PROPERTY_STATUS_VALUES = [
  'DRAFT',
  'AVAILABLE',
  'RESERVED',
  'RENTED',
  'SOLD',
  'ARCHIVED',
] as const

export type PropertyStatus = (typeof PROPERTY_STATUS_VALUES)[number]

export const PROPERTY_STATUS_LABELS: Record<PropertyStatus, string> = {
  DRAFT: 'Brouillon',
  AVAILABLE: 'Disponible',
  RESERVED: 'Sous offre',
  RENTED: 'Loué',
  SOLD: 'Vendu',
  ARCHIVED: 'Archivé',
}

/* Pilule sobre, une teinte par statut, compatible dark mode. */
export const PROPERTY_STATUS_BADGES: Record<PropertyStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground',
  AVAILABLE: 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400',
  RESERVED: 'bg-amber-500/15 text-amber-700 dark:text-amber-400',
  RENTED: 'bg-sky-500/15 text-sky-700 dark:text-sky-400',
  SOLD: 'bg-rose-500/15 text-rose-700 dark:text-rose-400',
  ARCHIVED: 'bg-zinc-500/15 text-zinc-600 dark:text-zinc-400',
}

export const ALLOWED_STATUS_TRANSITIONS: Record<PropertyStatus, readonly PropertyStatus[]> = {
  DRAFT: ['AVAILABLE', 'ARCHIVED'],
  AVAILABLE: ['RESERVED', 'RENTED', 'SOLD', 'ARCHIVED'],
  RESERVED: ['AVAILABLE', 'RENTED', 'SOLD', 'ARCHIVED'],
  RENTED: ['AVAILABLE', 'ARCHIVED'],
  SOLD: ['AVAILABLE', 'ARCHIVED'], // AVAILABLE = correction d'erreur de saisie
  ARCHIVED: ['DRAFT', 'AVAILABLE'],
}

export function canTransition(from: PropertyStatus, to: PropertyStatus): boolean {
  return from !== to && (ALLOWED_STATUS_TRANSITIONS[from] ?? []).includes(to)
}

/** Accessible par lien direct (fiche), même si absent des résultats de recherche. */
export function isPubliclyVisible(status: PropertyStatus): boolean {
  return status !== 'DRAFT' && status !== 'ARCHIVED'
}

/** Présent dans la recherche publique et les coups de cœur. */
export function isSearchable(status: PropertyStatus): boolean {
  return status === 'AVAILABLE'
}

/** Colonne miroir `properties.visibility`, toujours dérivée du statut. */
export function visibilityForStatus(status: PropertyStatus): 'PUBLIC' | 'HIDDEN' | 'ARCHIVED' {
  if (status === 'DRAFT') return 'HIDDEN'
  if (status === 'ARCHIVED') return 'ARCHIVED'
  return 'PUBLIC'
}