import { PROPERTY_STATUS_VALUES } from '@/lib/property-status'

export const CITIES = ['Yaoundé', 'Douala']

export const PROPERTY_TYPES = [
  { value: 'APPARTMENT', label: 'Appartement' },
  { value: 'HOUSE', label: 'Maison' },
  { value: 'ROOM', label: 'Chambre' },
  { value: 'LAND', label: 'Terrain' },
  { value: 'COMMERCIAL', label: 'Local commercial' },
  { value: 'STUDIO', label: 'Studio' },
]

export const CATEGORIES = [
  {
    value: 'RENT_UNFURNISHED',
    label: 'Non meublé',
    title: 'Location non meublée',
    description:
      "Des maisons ou appartements à louer non meublés, avec des prix plus abordables.",
  },
  {
    value: 'RENT_FURNISHED',
    label: 'Meublé',
    title: 'Location meublée',
    description:
      "Des maisons ou appartements à louer avec tout l'équipement nécessaire pour s'installer rapidement.",
  },
  {
    value: 'FOR_SALE',
    label: 'À vendre',
    title: 'Vente immobilière',
    description:
      "Découvrez des biens d'exception à vendre : des propriétés clé en main à des prix attractifs.",
  },
  {
    value: 'NO_COMMISSION',
    label: 'Sans commission',
    title: "Zéro frais d'agence",
    description:
      "Louez directement auprès des propriétaires, sans intermédiaire et sans frais cachés.",
  },
]

/* Objets pour l'UI (formulaires, badges) — dérivés de lib/property-status.ts */
export const PROPERTY_STATUSES = PROPERTY_STATUS_VALUES.map((value) => ({
  value,
  label: (
    {
      DRAFT: 'Brouillon',
      AVAILABLE: 'Disponible',
      RESERVED: 'Sous offre',
      RENTED: 'Loué',
      SOLD: 'Vendu',
      ARCHIVED: 'Archivé',
    } as Record<typeof value, string>
  )[value],
}))

export const REQUEST_STATUSES = [
  { value: 'PENDING', label: 'En attente' },
  { value: 'CONTACTED', label: 'Contacté' },
  { value: 'CLOSED', label: 'Clôturé' },
]

export const REQUEST_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Nouvelle',
  CONTACTED: 'Contactée',
  CLOSED: 'Clôturée',
}

export const MESSAGE_STATUS_LABELS = {
  unread: 'Non lu',
  read: 'Lu',
  replied: 'Répondu',
} as const

export const typeLabel = (v: string) =>
  PROPERTY_TYPES.find((t) => t.value === v)?.label || v

export const categoryLabel = (v: string) =>
  CATEGORIES.find((c) => c.value === v)?.label || v

export const statusLabel = (v: string) =>
  PROPERTY_STATUSES.find((s) => s.value === v)?.label || v