// FILE: src/views/admin/admin-cities-view.tsx
'use client'

import { MapPin } from 'lucide-react'
import { TaxonomyManager, type TaxonomyField } from '@/components/admin/taxonomy-manager'

const FIELDS: TaxonomyField[] = [
  { name: 'value', label: 'Ville (valeur stockée)', type: 'text', placeholder: 'Douala' },
  { name: 'label', label: 'Libellé affiché', type: 'text', placeholder: 'Douala' },
  { name: 'region', label: 'Région (optionnel)', type: 'text', placeholder: 'Littoral' },
  { name: 'sortOrder', label: "Ordre d'affichage", type: 'number' },
  { name: 'active', label: 'Ville active', type: 'switch' },
]

export function AdminCitiesView() {
  return (
    <TaxonomyManager
      entity="cities"
      title="Villes"
      description="Villes proposées dans les filtres et le formulaire des biens."
      entityLabel="ville"
      fields={FIELDS}
    />
  )
}