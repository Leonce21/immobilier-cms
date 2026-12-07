// src/views/admin/admin-properties-view.tsx
'use client'

import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, Pencil, Trash2, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { DataTable, Column } from '@/components/admin/data-table'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  PropertyFormDialog,
  PropertyFormValues,
} from '@/components/admin/property-form-dialog'
import { PropertyStatusBadge } from '@/components/admin/property-status-badge'
import { PropertyStatusDialog } from '@/components/admin/property-status-dialog'
import { formatPrice } from '@/lib/utils'
import { typeLabel, categoryLabel } from '@/lib/constants'
import { type PropertyStatus } from '@/lib/property-status'
import { fetchApiJson } from '@/lib/api'
import { removeMediaFiles } from '@/lib/media'
import { useTranslation } from '@/lib/i18n'

interface PropertyItem {
  mapsUrl?: string
  id: string
  title: string
  description: string
  deposit: number | null
  type: string
  category: string
  price: number
  city: string
  neighborhood: string
  address: string
  bedrooms: number
  bathrooms: number
  surface: number
  status: string
  featured: boolean
  images: string[]
}

const STATUS_FILTERS = [
  { value: '', label: 'Tous' },
  { value: 'AVAILABLE', label: 'Disponibles' },
  { value: 'RESERVED', label: 'Sous offre' },
  { value: 'RENTED', label: 'Loués' },
  { value: 'SOLD', label: 'Vendus' },
  { value: 'DRAFT,ARCHIVED', label: 'Masqués' },
] as const

export function AdminPropertiesView() {
  const { t, locale } = useTranslation()
  const qc = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<PropertyFormValues | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>('')

  const { data, isLoading } = useQuery<PropertyItem[]>({
    queryKey: ['admin-properties', statusFilter],
    queryFn: () =>
      fetchApiJson<PropertyItem[]>(
        statusFilter ? `/api/properties?status=${encodeURIComponent(statusFilter)}` : '/api/properties'
      ),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })

  const properties = data ?? []

  const invalidateAll = () => {
    qc.invalidateQueries({ queryKey: ['admin-properties'] })
    qc.invalidateQueries({ queryKey: ['featured'] })
    qc.invalidateQueries({ queryKey: ['properties'] })
    qc.invalidateQueries({ queryKey: ['property'] })
  }

  const onNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }
  const onEdit = (p: PropertyItem) => {
    setEditing({
      id: p.id,
      title: p.title,
      description: p.description,
      price: String(p.price),
      deposit: p.deposit === null ? '' : String(p.deposit),
      type: p.type,
      category: p.category,
      city: p.city,
      neighborhood: p.neighborhood,
      address: p.address,
      mapsUrl: p.mapsUrl ?? '',
      bedrooms: String(p.bedrooms),
      bathrooms: String(p.bathrooms),
      surface: String(p.surface),
      status: p.status,
      featured: p.featured,
      images: p.images,
    })
    setDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/properties/${deletingId}`, {
        method: 'DELETE',
      })
      if (!res.ok) throw new Error('Erreur')
      const property = properties.find((item) => item.id === deletingId)
      try {
        await removeMediaFiles(property?.images ?? [])
      } catch (error) {
        console.error('Failed to remove deleted property images:', error)
        toast.warning(
          t('Le bien est supprimé, mais certaines images restent dans le stockage.')
        )
      }
      toast.success(t('Bien supprimé.'))
      invalidateAll()
      setDeletingId(null)
    } catch {
      toast.error(t('Erreur lors de la suppression.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns: Column<PropertyItem>[] = [
    {
      key: 'title',
      header: t('Titre'),
      cell: (p) => (
        <div className="max-w-[260px]">
          <div className="font-medium truncate">{p.title}</div>
          {p.featured && (
            <Badge className="mt-1 bg-accent text-accent-foreground" variant="outline">
              {t('Coup de cœur')}
            </Badge>
          )}
        </div>
      ),
    },
    { key: 'type', header: t('Type'), cell: (p) => t(typeLabel(p.type)) },
    {
      key: 'category',
      header: t('Catégorie'),
      cell: (p) => (
        <Badge variant="outline">{t(categoryLabel(p.category))}</Badge>
      ),
    },
    {
      key: 'price',
      header: t('Prix'),
      cell: (p) => (
        <span className="font-medium">
          {formatPrice(p.price, p.category === 'FOR_SALE', locale)}
        </span>
      ),
    },
    { key: 'city', header: t('Ville'), cell: (p) => p.city },
    {
      key: 'status',
      header: t('Statut'),
      cell: (p) => (
        <PropertyStatusBadge status={p.status as PropertyStatus} showAvailable />
      ),
    },
    {
      key: 'actions',
      header: t('Actions'),
      cell: (p) => (
        <div className="flex gap-1">
          <PropertyStatusDialog
            propertyId={p.id}
            title={p.title}
            status={p.status as PropertyStatus}
            onUpdated={invalidateAll}
          />
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(p)
            }}
            aria-label={t('Modifier')}
          >
            <Pencil className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              setDeletingId(p.id)
            }}
            aria-label={t('Supprimer')}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <AdminTopbar
        title="Biens"
        subtitle={
          locale === 'fr'
            ? `${properties.length} bien(s) au total`
            : `${properties.length} properties total`
        }
      />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Segmented control façon Apple */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full border bg-muted p-1">
            {STATUS_FILTERS.map((filter) => (
              <button
                key={filter.value}
                type="button"
                onClick={() => setStatusFilter(filter.value)}
                className={`h-8 rounded-full px-3 text-sm transition-colors ${
                  statusFilter === filter.value
                    ? 'bg-background shadow-sm font-medium'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {t(filter.label)}
              </button>
            ))}
          </div>
          <Button onClick={onNew} className="rounded-full">
            <Plus className="size-4" />
            {t('Nouveau bien')}
          </Button>
        </div>

        {isLoading ? (
          <div className="rounded-2xl border bg-card p-8 text-center text-sm text-muted-foreground">
            <Loader2 className="mx-auto h-5 w-5 animate-spin" />
            {t('Chargement...')}
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={properties}
            emptyText={t('Aucun bien enregistré.')}
          />
        )}
      </div>

      <PropertyFormDialog
        key={editing?.id ?? 'new'}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing}
        onSaved={invalidateAll}
      />

      <AlertDialog
        open={!!deletingId}
        onOpenChange={(o) => !o && setDeletingId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Supprimer ce bien ?')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('Cette action est irréversible. Les demandes liées seront également supprimées.')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>{t('Annuler')}</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
              {t('Supprimer')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}