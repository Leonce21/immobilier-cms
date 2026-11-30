// FILE: src/views/admin/admin-categories-view.tsx
'use client'

import { Shapes } from 'lucide-react'
import { TaxonomyManager, type TaxonomyField } from '@/components/admin/taxonomy-manager'

const FIELDS: TaxonomyField[] = [
  { name: 'value', label: 'Code (ex. RENT_FURNISHED)', type: 'text', hint: 'Code unique stocké dans les biens — ne le changez plus après création.' },
  { name: 'label', label: 'Catégorie', type: 'text', placeholder: 'Meublé' },
  { name: 'description', label: 'Description (optionnel)', type: 'textarea' },
  { name: 'icon', label: 'Icône (optionnel)', type: 'text' },
  { name: 'sortOrder', label: "Ordre d'affichage", type: 'number' },
  { name: 'active', label: 'Visible sur le site', type: 'switch' },
]

export function AdminCategoriesView() {
  return (
    <TaxonomyManager
      entity="categories"
      title="Catégories"
      description="Offres affichées dans les filtres et le formulaire des biens."
      entityLabel="catégorie"
      fields={FIELDS}
    />
  )
}