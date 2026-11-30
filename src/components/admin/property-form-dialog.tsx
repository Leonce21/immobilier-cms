// src/components/admin/property-form-dialog.tsx
'use client'

import { useState, type ReactNode } from 'react'
import { useQuery } from '@tanstack/react-query'
import { ImagePlus, Loader2, Minus, Play, Plus, Star, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import {
  PROPERTY_TYPES,
  CATEGORIES,
  CITIES,
  PROPERTY_STATUSES,
} from '@/lib/constants'
import {
  getPublicMediaUrl,
  isVideoMediaPath,
  removeMediaFiles,
  uploadMediaFiles,
} from '@/lib/media'
import { fetchApiJson } from '@/lib/api'
import { useTranslation } from '@/lib/i18n'
import { cn, formatPrice } from '@/lib/utils'

interface LookupItem {
  id: string
  value: string
  label: string
  active: boolean
}

export interface PropertyFormValues {
  id?: string
  title: string
  description: string
  price: string
  deposit: string
  type: string
  category: string
  city: string
  neighborhood: string
  address: string
  bedrooms: string
  bathrooms: string
  surface: string
  status: string
  featured: boolean
  images: string[]
}

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial?: PropertyFormValues | null
  onSaved?: () => void
}

const MAX_MEDIA = 20

const empty: PropertyFormValues = {
  title: '',
  description: '',
  price: '',
  deposit: '',
  type: 'APPARTMENT',
  category: 'RENT_UNFURNISHED',
  city: 'Yaoundé',
  neighborhood: '',
  address: '',
  bedrooms: '0',
  bathrooms: '0',
  surface: '0',
  status: 'AVAILABLE',
  featured: false,
  images: [],
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="px-1 text-sm font-semibold">{title}</h3>
      <div className="space-y-5 rounded-2xl bg-secondary/60 p-4 sm:p-5">
        {children}
      </div>
    </section>
  )
}

interface ChipOption {
  value: string
  label: string
}

function Chips({
  options,
  value,
  onChange,
  className,
  ariaLabel,
}: {
  options: ChipOption[]
  value: string
  onChange: (value: string) => void
  className?: string
  ariaLabel: string
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className={cn('grid gap-2', className)}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-11 rounded-xl border px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-primary/20 motion-reduce:transition-none',
              active
                ? 'border-primary bg-primary text-primary-foreground shadow-sm'
                : 'border-input bg-card text-foreground hover:bg-muted'
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function Stepper({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  const count = Math.max(0, Math.floor(Number(value) || 0))
  return (
    <div>
      <Label>{label}</Label>
      <div className="flex h-11 items-center justify-between rounded-xl border border-input bg-card px-1">
        <button
          type="button"
          aria-label={`− ${label}`}
          disabled={count <= 0}
          onClick={() => onChange(String(count - 1))}
          className="flex size-9 items-center justify-center rounded-lg text-primary outline-none transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/20 disabled:text-muted-foreground/50 disabled:hover:bg-transparent"
        >
          <Minus className="size-4" />
        </button>
        <span className="text-base font-semibold tabular-nums" aria-live="polite">
          {count}
        </span>
        <button
          type="button"
          aria-label={`+ ${label}`}
          onClick={() => onChange(String(count + 1))}
          className="flex size-9 items-center justify-center rounded-lg text-primary outline-none transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/20"
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
}

export function PropertyFormDialog({ open, onOpenChange, initial, onSaved }: Props) {
  const { t, locale } = useTranslation()
  const tr = (fr: string, en: string) => (locale === 'fr' ? fr : en)
  const [values, setValues] = useState<PropertyFormValues>(
    initial ? { ...initial } : empty
  )
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [uploadingImages, setUploadingImages] = useState(false)
  const [saving, setSaving] = useState(false)

  const { data: cityItems } = useQuery({
    queryKey: ['taxonomies', 'cities'],
    queryFn: () => fetchApiJson<LookupItem[]>('/api/taxonomies/cities'),
    staleTime: 60_000,
  })
  const { data: typeItems } = useQuery({
    queryKey: ['taxonomies', 'types'],
    queryFn: () => fetchApiJson<LookupItem[]>('/api/taxonomies/types'),
    staleTime: 60_000,
  })
  const { data: categoryItems } = useQuery({
    queryKey: ['taxonomies', 'categories'],
    queryFn: () => fetchApiJson<LookupItem[]>('/api/taxonomies/categories'),
    staleTime: 60_000,
  })

  const formatFcfa = (value: string) =>
    value === '' ? '' : new Intl.NumberFormat('fr-FR').format(Number(value.replace(/\D/g, '')))

  const set = <Key extends keyof PropertyFormValues>(
    key: Key,
    value: PropertyFormValues[Key]
  ) => setValues((current) => ({ ...current, [key]: value }))

  // Base UI passes the reason for the change as a 2nd argument.
  // We ignore "outside-press" so the native file picker closing
  // can never close the dialog or delete freshly uploaded files.
  const handleOpenChange = (
    nextOpen: boolean,
    eventDetails?: { reason?: string }
  ) => {
    if (!nextOpen && eventDetails?.reason === 'outside-press') return
    if (!nextOpen && (saving || uploadingImages)) return
    if (!nextOpen && uploadedImages.length > 0) {
      void removeMediaFiles(uploadedImages).catch((error: unknown) => {
        console.error('Failed to remove cancelled property image uploads:', error)
        toast.error(t('Les images temporaires n’ont pas pu être supprimées.'))
      })
      setUploadedImages([])
    }
    onOpenChange(nextOpen)
  }

  const uploadImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
    // Copy the files BEFORE resetting the input (resetting clears the FileList)
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (files.length === 0) return

    const remaining = MAX_MEDIA - values.images.length
    if (files.length > remaining) {
      toast.error(
        t('Vous pouvez ajouter au maximum {count} image(s).').replace(
          '{count}',
          String(Math.max(0, remaining))
        )
      )
      return
    }

    setUploadingImages(true)
    try {
      const paths = await uploadMediaFiles(files, 'properties')
      const safePaths = (paths ?? []).filter(Boolean)
      setValues((current) => ({
        ...current,
        images: [...current.images, ...safePaths],
      }))
      setUploadedImages((current) => [...current, ...safePaths])
    } catch (error) {
      console.error('Failed to upload property images:', error)
      toast.error(
        error instanceof Error ? error.message : t('Le téléversement a échoué.')
      )
    } finally {
      setUploadingImages(false)
    }
  }

  const setCover = (path: string) =>
    set('images', [path, ...values.images.filter((image) => image !== path)])

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!values.title.trim() || values.price === '') {
      toast.error(t('Merci de remplir les champs obligatoires.'))
      return
    }
    setSaving(true)
    try {
      const url = initial?.id ? `/api/properties/${initial.id}` : '/api/properties'
      const method = initial?.id ? 'PUT' : 'POST'
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (!response.ok) {
        const err = await response.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      const retainedImages = new Set(values.images)
      const removedImages = [
        ...new Set([...(initial?.images ?? []), ...uploadedImages]),
      ].filter((path) => !retainedImages.has(path))
      try {
        await removeMediaFiles(removedImages)
      } catch (error) {
        console.error('Failed to remove replaced property images:', error)
        toast.warning(
          t('Le bien est enregistré, mais certaines anciennes images restent dans le stockage.')
        )
      }
      setUploadedImages([])
      toast.success(t(initial?.id ? 'Bien modifié.' : 'Bien créé avec succès.'))
      onOpenChange(false)
      onSaved?.()
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t('Une erreur est survenue.')
      )
    } finally {
      setSaving(false)
    }
  }

  const typeOptions = (typeItems ?? [])
    .filter((item) => item.active)
    .map((item) => ({ value: item.value, label: t(item.label) }))
    .concat(PROPERTY_TYPES.map((o) => ({ value: o.value, label: t(o.label) })))
    .filter((option, index, all) => all.findIndex((o) => o.value === option.value) === index)

  const categoryOptions = (categoryItems ?? [])
    .filter((item) => item.active)
    .map((item) => ({ value: item.value, label: t(item.label) }))
    .concat(CATEGORIES.map((o) => ({ value: o.value, label: t(o.label) })))
    .filter((option, index, all) => all.findIndex((o) => o.value === option.value) === index)

  const statusOptions = PROPERTY_STATUSES.map((o) => ({ value: o.value, label: t(o.label) }))

  const cityOptions = (cityItems ?? [])
    .filter((item) => item.active)
    .map((item) => ({ value: item.value, label: item.label }))
    .concat(CITIES.map((city) => ({ value: city, label: city })))
    .filter((option, index, all) => all.findIndex((o) => o.value === option.value) === index)

  const priceNumber = Number(values.price)
  const pricePreview =
    values.price !== '' && Number.isFinite(priceNumber)
      ? formatPrice(priceNumber, values.category === 'FOR_SALE', locale)
      : null
  const busy = saving || uploadingImages

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="flex max-h-[92vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-2xl">
        <DialogHeader className="shrink-0 border-b px-6 py-5 pr-14">
          <DialogTitle className="text-lg font-semibold tracking-tight">
            {t(initial?.id ? 'Modifier le bien' : 'Nouveau bien')}
          </DialogTitle>
          <DialogDescription>
            {t('Remplissez les informations du bien immobilier.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="scroll-soft min-h-0 flex-1 space-y-7 overflow-y-auto px-6 py-6">
            <Group title={tr('Présentation', 'Overview')}>
              <div>
                <Label htmlFor="title">{t('Titre')} *</Label>
                <Input
                  id="title"
                  value={values.title}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder={t('Appartement 3 chambres à Bastos')}
                  maxLength={200}
                  required
                />
              </div>
              <div>
                <Label htmlFor="desc">{t('Description')}</Label>
                <Textarea
                  id="desc"
                  rows={4}
                  value={values.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder={t('Description détaillée du bien...')}
                />
              </div>
            </Group>

            <Group title={tr('Type et offre', 'Type and offer')}>
              <div>
                <Label>{t('Type de bien')} *</Label>
                <Chips
                  ariaLabel={t('Type de bien')}
                  options={typeOptions}
                  value={values.type}
                  onChange={(value) => set('type', value)}
                  className="grid-cols-2 sm:grid-cols-3"
                />
              </div>
              <div>
                <Label>{t('Catégorie')} *</Label>
                <Chips
                  ariaLabel={t('Catégorie')}
                  options={categoryOptions}
                  value={values.category}
                  onChange={(value) => set('category', value)}
                  className="grid-cols-2"
                />
              </div>
            </Group>

            <Group title={tr('Prix', 'Pricing')}>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="price">{t('Prix (FCFA)')} *</Label>
                  <Input
                    id="price"
                    inputMode="numeric"
                    value={formatFcfa(values.price)}
                    onChange={(e) => set('price', e.target.value.replace(/\D/g, ''))}
                    placeholder="150 000"
                    required
                  />
                  {pricePreview && (
                    <p className="mt-1.5 text-xs font-medium text-primary">
                      {pricePreview}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="deposit">{t('Dépôt (FCFA)')}</Label>
                  <Input
                    id="deposit"
                    inputMode="numeric"
                    value={formatFcfa(values.deposit)}
                    onChange={(e) => set('deposit', e.target.value.replace(/\D/g, ''))}
                    placeholder="300 000"
                  />
                </div>
              </div>
            </Group>

            <Group title={tr('Emplacement', 'Location')}>
              <div>
                <Label>{t('Ville')} *</Label>
                <Chips
                  ariaLabel={t('Ville')}
                  options={cityOptions}
                  value={values.city}
                  onChange={(value) => set('city', value)}
                  className="grid-cols-2 sm:grid-cols-3"
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <Label htmlFor="neighborhood">{t('Quartier')}</Label>
                  <Input
                    id="neighborhood"
                    value={values.neighborhood}
                    onChange={(e) => set('neighborhood', e.target.value)}
                    placeholder="Bastos"
                  />
                </div>
                <div>
                  <Label htmlFor="address">{t('Adresse')}</Label>
                  <Input
                    id="address"
                    value={values.address}
                    onChange={(e) => set('address', e.target.value)}
                    placeholder="Rue 1.814"
                  />
                </div>
              </div>
            </Group>

            <Group title={tr('Caractéristiques', 'Details')}>
              <div className="grid gap-5 sm:grid-cols-3">
                <Stepper
                  label={t('Chambres')}
                  value={values.bedrooms}
                  onChange={(value) => set('bedrooms', value)}
                />
                <Stepper
                  label={t('Salles de bain')}
                  value={values.bathrooms}
                  onChange={(value) => set('bathrooms', value)}
                />
                <div>
                  <Label htmlFor="surface">{t('Surface (m²)')}</Label>
                  <Input
                    id="surface"
                    type="number"
                    inputMode="numeric"
                    min="0"
                    step="1"
                    value={values.surface}
                    onChange={(e) => set('surface', e.target.value)}
                  />
                </div>
              </div>
            </Group>

            <Group title={tr('Photos et vidéos', 'Photos and videos')}>
              <div>
                <label
                  htmlFor="property-images"
                  className={cn(
                    'flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-input bg-card px-4 py-7 text-center transition-colors focus-within:border-primary hover:border-primary/60 motion-reduce:transition-none',
                    (uploadingImages || values.images.length >= MAX_MEDIA) &&
                      'pointer-events-none opacity-50'
                  )}
                >
                  {uploadingImages ? (
                    <Loader2 className="size-6 animate-spin text-primary" />
                  ) : (
                    <ImagePlus className="size-6 text-primary" />
                  )}
                  <span className="text-sm font-semibold">
                    {uploadingImages
                      ? t('Téléversement des médias...')
                      : tr('Ajouter des photos ou des vidéos', 'Add photos or videos')}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {values.images.length}/{MAX_MEDIA} ·{' '}
                    {t('Images : 10 Mo max. Vidéos MP4/WebM : 50 Mo max.')}
                  </span>
                  <input
                    id="property-images"
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm"
                    multiple
                    className="sr-only"
                    disabled={uploadingImages || values.images.length >= MAX_MEDIA}
                    onChange={uploadImages}
                  />
                </label>
              </div>

              {values.images.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                  {values.images.map((path, index) => (
                    <div
                      key={`${path}-${index}`}
                      className="group relative aspect-square overflow-hidden rounded-xl bg-muted ring-1 ring-black/5"
                    >
                      {isVideoMediaPath(path) ? (
                        <>
                          <video
                            src={getPublicMediaUrl(path)}
                            muted
                            playsInline
                            preload="none"
                            className="size-full object-cover"
                          />
                          <span className="absolute bottom-1.5 left-1.5 flex items-center gap-1 rounded-full bg-black/65 px-2 py-0.5 text-[10px] font-medium text-white">
                            <Play className="size-3" />
                            {t('Vidéo')}
                          </span>
                        </>
                      ) : (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={getPublicMediaUrl(path)}
                          alt={t('Image du bien')}
                          className="size-full object-cover"
                        />
                      )}
                      {index === 0 && (
                        <span className="absolute bottom-1.5 left-1.5 rounded-full bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                          {tr('Couverture', 'Cover')}
                        </span>
                      )}
                      <div className="absolute right-1.5 top-1.5 flex gap-1">
                        {index > 0 && (
                          <button
                            type="button"
                            aria-label={tr('Définir comme couverture', 'Set as cover')}
                            title={tr('Définir comme couverture', 'Set as cover')}
                            onClick={() => setCover(path)}
                            // NO backdrop-blur here: nested backdrop-filter inside the
                            // dialog (which already sits on a blurred overlay) makes
                            // Chromium paint the whole dialog blank.
                            className="flex size-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-black/80"
                          >
                            <Star className="size-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          aria-label={t('Retirer cette image')}
                          onClick={() =>
                            set(
                              'images',
                              values.images.filter((_, i) => i !== index)
                            )
                          }
                          className="flex size-7 items-center justify-center rounded-full bg-black/60 text-white transition hover:bg-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </Group>

            <Group title={tr('Publication', 'Publishing')}>
              <div>
                <Label>{t('Statut')}</Label>
                <Chips
                  ariaLabel={t('Statut')}
                  options={statusOptions}
                  value={values.status}
                  onChange={(value) => set('status', value)}
                  className="grid-cols-3"
                />
              </div>
              <div className="flex items-center justify-between gap-4 rounded-xl bg-card px-4 py-3">
                <div>
                  <Label htmlFor="featured" className="mb-0 text-sm text-foreground">
                    {t('Coup de cœur')}
                  </Label>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {tr(
                      'Mis en avant sur la page d’accueil.',
                      'Highlighted on the home page.'
                    )}
                  </p>
                </div>
                <Switch
                  id="featured"
                  checked={values.featured}
                  onCheckedChange={(checked) => set('featured', checked)}
                />
              </div>
            </Group>
          </div>

          <DialogFooter className="mx-0 mb-0 shrink-0 border-t bg-background px-6 py-4">
            <Button
              type="button"
              variant="outline"
              className="h-11 rounded-full px-6"
              onClick={() => handleOpenChange(false)}
              disabled={busy}
            >
              {t('Annuler')}
            </Button>
            <Button
              type="submit"
              className="h-11 rounded-full px-7 font-semibold"
              disabled={busy}
            >
              {busy && <Loader2 className="size-4 animate-spin" />}
              {t(initial?.id ? 'Enregistrer' : 'Créer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}