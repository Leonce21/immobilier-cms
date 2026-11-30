// FILE: src/views/admin/admin-price-ranges-view.tsx
'use client'

import { Banknote } from 'lucide-react'
import { TaxonomyManager, type TaxonomyField } from '@/components/admin/taxonomy-manager'

const FIELDS: TaxonomyField[] = [
  { name: 'label', label: 'Intitulé', type: 'text', placeholder: '50 000 – 100 000 FCFA' },
  { name: 'minAmount', label: 'Prix min (FCFA)', type: 'money' },
  { name: 'maxAmount', label: 'Prix max (FCFA, vide = illimité)', type: 'money' },
  { name: 'sortOrder', label: "Ordre d'affichage", type: 'number' },
  { name: 'active', label: 'Tranche active', type: 'switch' },
]

export function AdminPriceRangesView() {
  return (
    <TaxonomyManager
      entity="price-ranges"
      title="Tranches de prix"
      description="Tranches utilisées par les filtres de recherche du site."
      entityLabel="tranche"
      fields={FIELDS}
    />
  )
}