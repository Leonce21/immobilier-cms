'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Loader2, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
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
import { fetchApiJson } from '@/lib/api'
import type { TaxonomyEntity } from '@/lib/taxonomies'
import { useTranslation } from '@/lib/i18n'

export interface TaxonomyField {
  name:
    | 'value'
    | 'label'
    | 'description'
    | 'icon'
    | 'region'
    | 'minAmount'
    | 'maxAmount'
    | 'sortOrder'
    | 'active'
  label: string
  type: 'text' | 'textarea' | 'number' | 'money' | 'switch'
  placeholder?: string
  hint?: string
}

interface TaxonomyRow {
  id: string
  value?: string
  label: string
  description?: string | null
  icon?: string | null
  region?: string | null
  min_amount?: number | null
  max_amount?: number | null
  sort_order: number
  active: boolean
}

type FormState = Record<
  'value' | 'label' | 'description' | 'icon' | 'region' | 'minAmount' | 'maxAmount' | 'sortOrder' | 'active',
  string | boolean
>

const EMPTY_FORM: FormState = {
  value: '',
  label: '',
  description: '',
  icon: '',
  region: '',
  minAmount: '',
  maxAmount: '',
  sortOrder: '0',
  active: true,
}

function rowToForm(row: TaxonomyRow): FormState {
  return {
    value: row.value ?? '',
    label: row.label ?? '',
    description: row.description ?? '',
    icon: row.icon ?? '',
    region: row.region ?? '',
    minAmount: row.min_amount != null ? String(row.min_amount) : '',
    maxAmount: row.max_amount != null ? String(row.max_amount) : '',
    sortOrder: String(row.sort_order ?? 0),
    active: row.active ?? true,
  }
}

function formToBody(form: FormState) {
  const digits = (value: string | boolean) =>
    typeof value === 'string' ? value.replace(/\s/g, '') : ''
  return {
    value: String(form.value).trim() || undefined,
    label: String(form.label).trim(),
    description: String(form.description).trim() || undefined,
    icon: String(form.icon).trim() || undefined,
    region: String(form.region).trim() || undefined,
    minAmount: digits(form.minAmount) === '' ? undefined : Number(digits(form.minAmount)),
    maxAmount: digits(form.maxAmount) === '' ? null : Number(digits(form.maxAmount)),
    sortOrder: Number(String(form.sortOrder || '0')),
    active: Boolean(form.active),
  }
}

function formatFcfa(value: number | null | undefined) {
  return value == null ? '' : new Intl.NumberFormat('fr-FR').format(value)
}

export function TaxonomyManager({
  entity,
  title,
  description,
  fields,
}: {
  entity: TaxonomyEntity
  title: string
  description: string
  fields: TaxonomyField[]
}) {
  const { t } = useTranslation()
  const queryClient = useQueryClient()
  const [query, setQuery] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TaxonomyRow | null>(null)
  const [form, setForm] = useState<FormState>(EMPTY_FORM)
  const [deleting, setDeleting] = useState<TaxonomyRow | null>(null)
  const [usageCount, setUsageCount] = useState<number | null>(null)
  const [removing, setRemoving] = useState(false)

  const { data, isLoading } = useQuery({
    queryKey: ['taxonomies', entity],
    queryFn: () => fetchApiJson<TaxonomyRow[]>(`/api/taxonomies/${entity}`),
    refetchOnWindowFocus: true,
  })
  const items = useMemo(() => {
    const rows = data ?? []
    const needle = query.trim().toLowerCase()
    if (!needle) return rows
    return rows.filter((row) =>
      `${row.label} ${row.value ?? ''} ${row.region ?? ''}`.toLowerCase().includes(needle)
    )
  }, [data, query])

  const saveMutation = useMutation({
    mutationFn: async () => {
      const url = editing
        ? `/api/taxonomies/${entity}/${editing.id}`
        : `/api/taxonomies/${entity}`
      const response = await fetch(url, {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formToBody(form)),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error ?? t('Échec de l’enregistrement.'))
      }
      return payload
    },
    onSuccess: () => {
      toast.success(t(editing ? 'Élément modifié.' : 'Élément créé.'))
      setDialogOpen(false)
      queryClient.invalidateQueries({ queryKey: ['taxonomies', entity] })
    },
    onError: (error: Error) => toast.error(t(error.message)),
  })

  const deleteMutation = useMutation({
    mutationFn: async (row: TaxonomyRow) => {
      const response = await fetch(
        `/api/taxonomies/${entity}/${row.id}${usageCount ? '?force=1' : ''}`,
        { method: 'DELETE' }
      )
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error ?? t('Échec de la suppression.'))
      }
      return payload
    },
    onSuccess: () => {
      toast.success(t('Élément supprimé.'))
      setDeleting(null)
      setUsageCount(null)
      queryClient.invalidateQueries({ queryKey: ['taxonomies', entity] })
    },
    onError: (error: Error) => {
      // 409 = des biens utilisent encore la valeur -> on propose la suppression forcée
      fetch(`/api/taxonomies/${entity}/${deleting?.id ?? ''}`)
        .then(() => undefined)
        .catch(() => undefined)
      toast.error(t(error.message))
      setUsageCount((current) => (current == null ? 0 : current))
    },
  })

  const openCreate = () => {
    setEditing(null)
    setForm(EMPTY_FORM)
    setDialogOpen(true)
  }

  const openEdit = (row: TaxonomyRow) => {
    setEditing(row)
    setForm(rowToForm(row))
    setDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!deleting) return
    setRemoving(true)
    try {
      await deleteMutation.mutateAsync(deleting)
    } finally {
      setRemoving(false)
    }
  }

  const requestDelete = async (row: TaxonomyRow) => {
    // première tentative sans force ; en cas de 409 le dialogue affiche l'avertissement
    setDeleting(row)
    setUsageCount(null)
    const response = await fetch(`/api/taxonomies/${entity}/${row.id}`, { method: 'DELETE' })
    if (response.status === 409) {
      const payload = await response.json().catch(() => null)
      setUsageCount(payload?.usageCount ?? null)
      return
    }
    const payload = await response.json().catch(() => null)
    if (!response.ok) {
      toast.error(
        payload?.error ? t(payload.error) : t('Échec de la suppression.')
      )
      setDeleting(null)
      return
    }
    toast.success(t('Élément supprimé.'))
    setDeleting(null)
    queryClient.invalidateQueries({ queryKey: ['taxonomies', entity] })
  }

  return (
    <div>
      <AdminTopbar title={title} subtitle={description} />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative max-w-sm flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t('Rechercher…')}
              className="rounded-full pl-9"
            />
          </div>
          <Button onClick={openCreate} className="rounded-full">
            <Plus className="size-4" />
            {t('Nouveau')}
          </Button>
        </div>

        <div className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/5 dark:ring-white/10">
          {isLoading ? (
            <div className="flex items-center justify-center gap-2 py-16 text-sm text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
              {t('Chargement...')}
            </div>
          ) : items.length === 0 ? (
            <p className="py-16 text-center text-sm text-muted-foreground">
              {t('Aucun élément pour le moment.')}
            </p>
          ) : (
            <>
              <div className="hidden grid-cols-[minmax(0,1fr)_auto_auto_auto] items-center gap-4 border-b px-5 py-3 text-xs font-medium uppercase tracking-wide text-muted-foreground md:grid">
                <span>{t('Libellé')}</span>
                <span>{t('Ordre')}</span>
                <span>{t('Statut')}</span>
                <span className="text-right">{t('Actions')}</span>
              </div>
              {items.map((row) => (
                <div
                  key={row.id}
                  className="grid gap-3 border-b px-5 py-4 last:border-0 md:grid-cols-[minmax(0,1fr)_auto_auto_auto] md:items-center md:gap-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{row.label}</p>
                    <p className="mt-0.5 truncate text-xs text-muted-foreground">
                      {[
                        row.value ? `${t('Code')}: ${row.value}` : null,
                        row.region ?? null,
                        row.min_amount != null
                          ? `${formatFcfa(row.min_amount)}${row.max_amount != null ? ` – ${formatFcfa(row.max_amount)}` : '+'} FCFA`
                          : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums text-muted-foreground">{row.sort_order}</span>
                  <span
                    className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      row.active
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                        : 'bg-muted text-muted-foreground'
                    }`}
                  >
                    {row.active ? t('Active') : t('Inactive')}
                  </span>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="icon" aria-label={t('Modifier')} onClick={() => openEdit(row)}>
                      <Pencil className="size-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={t('Supprimer')}
                      className="text-destructive hover:text-destructive"
                      onClick={() => void requestDelete(row)}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? t('Modifier l’élément') : t('Nouvel élément')}</DialogTitle>
            <DialogDescription>{t(description)}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            {fields.map((field) => {
              if (field.type === 'switch') {
                return (
                  <div
                    key={field.name}
                    className="flex items-center justify-between rounded-xl bg-secondary/60 px-4 py-3"
                  >
                    <Label htmlFor={field.name} className="mb-0 text-sm text-foreground">
                      {t(field.label)}
                    </Label>
                    <Switch
                      id={field.name}
                      checked={Boolean(form[field.name])}
                      onCheckedChange={(checked) => setForm((current) => ({ ...current, [field.name]: checked }))}
                    />
                  </div>
                )
              }
              const raw = String(form[field.name] ?? '')
              const isMoney = field.type === 'money'
              const display = isMoney && raw !== '' ? formatFcfa(Number(raw.replace(/\D/g, ''))) : raw
              const common = {
                id: field.name,
                placeholder: field.placeholder ? t(field.placeholder) : undefined,
                inputMode: field.type === 'number' || isMoney ? ('numeric' as const) : undefined,
                value: display,
                onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
                  setForm((current) => ({
                    ...current,
                    [field.name]: isMoney
                      ? event.target.value.replace(/\D/g, '')
                      : event.target.value,
                  })),
              }
              return (
                <div key={field.name} className="space-y-1.5">
                  <Label htmlFor={field.name}>{t(field.label)}</Label>
                  {field.type === 'textarea' ? (
                    <Textarea rows={3} {...common} />
                  ) : (
                    <Input {...common} />
                  )}
                  {field.hint ? <p className="text-xs text-muted-foreground">{t(field.hint)}</p> : null}
                </div>
              )
            })}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setDialogOpen(false)}>
              {t('Annuler')}
            </Button>
            <Button
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
              className="rounded-full"
            >
              {saveMutation.isPending && <Loader2 className="mr-2 size-4 animate-spin" />}
              {editing ? t('Enregistrer') : t('Créer')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleting} onOpenChange={(open) => !open && (setDeleting(null), setUsageCount(null))}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Supprimer cet élément ?')}</AlertDialogTitle>
            <AlertDialogDescription>
              {usageCount && usageCount > 0
                ? t('{count} bien(s) utilisent encore cette valeur. Les biens garderont l’ancienne valeur ; confirmez pour détacher cette valeur des filtres.').replace(
                    '{count}',
                    String(usageCount)
                  )
                : t('Cette action est définitive.')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing}>{t('Annuler')}</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
              disabled={removing}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {removing && <Loader2 className="mr-2 size-4 animate-spin" />}
              {t('Supprimer quand même')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}