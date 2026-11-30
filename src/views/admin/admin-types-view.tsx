// FILE: src/views/admin/admin-types-view.tsx
'use client'

import { Building2 } from 'lucide-react'
import { TaxonomyManager, type TaxonomyField } from '@/components/admin/taxonomy-manager'

const FIELDS: TaxonomyField[] = [
  { name: 'value', label: 'Code (ex. HOUSE)', type: 'text', hint: 'Code unique stocké dans les biens — ne le changez plus après création.' },
  { name: 'label', label: 'Type de bien', type: 'text', placeholder: 'Maison' },
  { name: 'description', label: 'Description (optionnel)', type: 'textarea' },
  { name: 'sortOrder', label: "Ordre d'affichage", type: 'number' },
  { name: 'active', label: 'Visible sur le site', type: 'switch' },
]

export function AdminTypesView() {
  return (
    <TaxonomyManager
      entity="types"
      title="Types de bien"
      description="Types affichés dans les filtres et le formulaire des biens."
      entityLabel="type de bien"
      fields={FIELDS}
    />
  )
}