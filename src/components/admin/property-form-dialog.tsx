// src/components/admin/property-form-dialog.tsx
// Slide-over panel (no Dialog). Built per vercel web-design-guidelines +
// building-components skills: aria-modal dialog, focus trap, Escape to close,
// focus return, body scroll lock, overscroll-behavior containment,
// transform/opacity-only animation with prefers-reduced-motion fallback.
'use client'

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import { ImagePlus, Loader2, Minus, Play, Plus, Trash2, X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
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
  mapsUrl: string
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
const EXIT_MS = 200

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
  mapsUrl: '',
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
      <h3 className="scroll-mt-4 px-1 text-sm font-semibold">{title}</h3>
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
              'h-11 rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:ring-4 focus-visible:ring-primary/20 motion-reduce:transition-none',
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
          className="flex size-9 items-center justify-center rounded-lg text-primary transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/20 disabled:text-muted-foreground/50 disabled:hover:bg-transparent motion-reduce:transition-none"
        >
          <Minus className="size-4" aria-hidden="true" />
        </button>
        <span className="text-base font-semibold tabular-nums" aria-live="polite">
          {count}
        </span>
        <button
          type="button"
          aria-label={`+ ${label}`}
          onClick={() => onChange(String(count + 1))}
          className="flex size-9 items-center justify-center rounded-lg text-primary transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/20 motion-reduce:transition-none"
        >
          <Plus className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

function mediaLabel(path: string, index: number): string {
  const isVideo = /\.(mp4|webm)$/i.test(path)
  return `${isVideo ? 'Vidéo' : 'Image'} ${index + 1}`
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

  // Overlay lifecycle: keep mounted briefly after `open` flips false so the
  // exit animation can play, then unmount.
  const [render, setRender] = useState(false)
  const [entered, setEntered] = useState(false)
  const [wasOpen, setWasOpen] = useState(open)
  const panelRef = useRef<HTMLElement | null>(null)
  const openerRef = useRef<Element | null>(null)
  const exitTimerRef = useRef<number | null>(null)

  if (open !== wasOpen) {
    setWasOpen(open)
    setEntered(false)
    if (open) {
      setValues(initial ? { ...initial } : empty)
      setUploadedImages([])
      setUploadingImages(false)
      setSaving(false)
    }
  }

  const busy = saving || uploadingImages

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

  /** True when the form differs from its initial state (unsaved changes). */
  const isDirty = useMemo(() => {
    const baseline = initial ? { ...initial } : empty
    return JSON.stringify(values) !== JSON.stringify(baseline)
  }, [values, initial])

  const discardTemporaryUploads = useCallback(() => {
    if (uploadedImages.length === 0) return
    void removeMediaFiles(uploadedImages).catch((error: unknown) => {
      console.error('Failed to remove cancelled property image uploads:', error)
      toast.error(t('Les images temporaires n’ont pas pu être supprimées.'))
    })
    setUploadedImages([])
  }, [uploadedImages, t])

  const requestClose = useCallback(() => {
    if (busy) return
    discardTemporaryUploads()
    onOpenChange(false)
  }, [busy, discardTemporaryUploads, onOpenChange])

  // Open/close lifecycle: animate the panel and manage focus.
  useEffect(() => {
    if (open) {
      openerRef.current = document.activeElement
      const raf = requestAnimationFrame(() =>
        requestAnimationFrame(() => setEntered(true))
      )
      const focusTimer = window.setTimeout(() => panelRef.current?.focus(), 120)
      return () => {
        cancelAnimationFrame(raf)
        window.clearTimeout(focusTimer)
      }
    }

    if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current)
    exitTimerRef.current = window.setTimeout(() => {
      setRender(false)
      const opener = openerRef.current
      if (opener instanceof HTMLElement) opener.focus()
    }, EXIT_MS)
    return () => {
      if (exitTimerRef.current) window.clearTimeout(exitTimerRef.current)
    }
  }, [open])

  // Lock body scroll + Escape to close while open.
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation()
        requestClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, requestClose])

  // Warn before leaving the page with unsaved changes.
  useEffect(() => {
    if (!open || !isDirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [open, isDirty])

  // Keep Tab focus inside the panel while it is open.
  const handlePanelKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab') return
    const panel = panelRef.current
    if (!panel) return
    const focusables = Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => el.getClientRects().length > 0)
    if (focusables.length === 0) return
    const first = focusables[0]
    const last = focusables[focusables.length - 1]
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  const uploadImages = async (event: React.ChangeEvent<HTMLInputElement>) => {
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

  const liveStatus = uploadingImages
    ? t('Téléversement des médias…')
    : saving
      ? t('Enregistrement…')
      : ''

  if ((!open && !render) || typeof document === 'undefined') return null

  return createPortal(
    <>
      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={requestClose}
        className={cn(
          'fixed inset-0 z-50 bg-foreground/40 backdrop-blur-[2px] motion-safe:transition-opacity motion-safe:duration-200',
          entered ? 'opacity-100' : 'opacity-0'
        )}
      />

      {/* Panel */}
      <section
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="property-form-title"
        tabIndex={-1}
        onKeyDown={handlePanelKeyDown}
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-full flex-col bg-background shadow-2xl outline-none motion-safe:transition-transform motion-safe:duration-200 motion-safe:ease-out sm:max-w-xl',
          entered ? 'translate-x-0' : 'translate-x-full'
        )}
        style={{ overscrollBehavior: 'contain', touchAction: 'manipulation' }}
      >
        {/* Screen-reader status for async operations */}
        <p aria-live="polite" className="sr-only">
          {liveStatus}
        </p>

        {/* Header */}
        <header className="shrink-0 border-b px-6 py-5 pr-14">
          <h2
            id="property-form-title"
            className="text-lg font-semibold tracking-tight text-balance"
          >
            {t(initial?.id ? 'Modifier le bien' : 'Nouveau bien')}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t('Remplissez les informations du bien immobilier.')}
          </p>
          <button
            type="button"
            onClick={requestClose}
            disabled={busy}
            aria-label={t('Fermer')}
            className="absolute right-4 top-4 inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-4 focus-visible:ring-primary/20 disabled:opacity-50 motion-reduce:transition-none"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>

        <form
          onSubmit={submit}
          autoComplete="off"
          className="flex min-h-0 flex-1 flex-col"
        >
          {/* Scrollable body — overscroll containment stops scroll chaining */}
          <div className="scroll-soft min-h-0 flex-1 space-y-7 overflow-y-auto overscroll-contain px-6 py-6">
            <Group title={tr('Présentation', 'Overview')}>
              <div>
                <Label htmlFor="title">{t('Titre')} *</Label>
                <Input
                  id="title"
                  name="title"
                  autoComplete="off"
                  value={values.title}
                  onChange={(e) => set('title', e.target.value)}
                  placeholder={t('Ex. : Appartement 3 chambres à Bastos…')}
                  maxLength={200}
                  required
                />
              </div>
              <div>
                <Label htmlFor="desc">{t('Description')}</Label>
                <Textarea
                  id="desc"
                  name="description"
                  rows={4}
                  autoComplete="off"
                  value={values.description}
                  onChange={(e) => set('description', e.target.value)}
                  placeholder={t('Description détaillée du bien…')}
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
                    name="price"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
                    value={formatFcfa(values.price)}
                    onChange={(e) => set('price', e.target.value.replace(/\D/g, ''))}
                    placeholder="150 000"
                    required
                  />
                  {pricePreview && (
                    <p className="mt-1.5 text-xs font-medium tabular-nums text-primary">
                      {pricePreview}
                    </p>
                  )}
                </div>
                <div>
                  <Label htmlFor="deposit">{t('Dépôt (FCFA)')}</Label>
                  <Input
                    id="deposit"
                    name="deposit"
                    type="text"
                    inputMode="numeric"
                    autoComplete="off"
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
                    name="neighborhood"
                    autoComplete="off"
                    value={values.neighborhood}
                    onChange={(e) => set('neighborhood', e.target.value)}
                    placeholder="Bastos"
                  />
                </div>
                <div>
                  <Label htmlFor="address">{t('Adresse')}</Label>
                  <Input
                    id="address"
                    name="address"
                    autoComplete="off"
                    value={values.address}
                    onChange={(e) => set('address', e.target.value)}
                    placeholder="Rue 1.814"
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="mapsUrl">
                  {tr('Lien Google Maps', 'Google Maps link')}
                </Label>
                <Input
                  id="mapsUrl"
                  name="mapsUrl"
                  type="url"
                  autoComplete="off"
                  value={values.mapsUrl}
                  onChange={(e) => set('mapsUrl', e.target.value)}
                  placeholder="https://maps.app.goo.gl/aRVZjvzbXJVi89hb8"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  {tr(
                    'Optionnel. Collez un lien de partage Google Maps (maps.app.goo.gl ou maps.google.com).',
                    'Optional. Paste a Google Maps share link (maps.app.goo.gl or maps.google.com).'
                  )}
                </p>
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
                    name="surface"
                    type="number"
                    inputMode="numeric"
                    autoComplete="off"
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
                    <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
                  ) : (
                    <ImagePlus className="size-6 text-primary" aria-hidden="true" />
                  )}
                  <span className="text-sm font-semibold">
                    {uploadingImages
                      ? t('Téléversement des médias…')
                      : tr('Ajouter des photos ou des vidéos', 'Add photos or videos')}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {values.images.length}/{MAX_MEDIA} ·{' '}
                    {t('Images : 10 Mo max. Vidéos MP4/WebM : 50 Mo max.')}
                  </span>
                  <input
                    id="property-images"
                    name="property-images"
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
                <ul className="divide-y rounded-xl border border-input bg-card">
                  {values.images.map((path, index) => {
                    const isVideo = isVideoMediaPath(path)
                    const mediaUrl = getPublicMediaUrl(path)

                    return (
                      <li
                        key={`${path}-${index}`}
                        className="flex items-center gap-3 px-3 py-2.5"
                      >
                        {/* Thumbnail preview */}
                        <div className="relative size-14 shrink-0 overflow-hidden rounded-lg border bg-muted">
                          {isVideo ? (
                            <>
                              <video
                                src={mediaUrl}
                                muted
                                playsInline
                                preload="metadata"
                                className="size-full object-cover"
                              />
                              <span className="absolute inset-0 flex items-center justify-center bg-black/30">
                                <Play className="size-4 fill-white text-white" />
                              </span>
                            </>
                          ) : (
                            <Image
                              fill
                              unoptimized
                              sizes="56px"
                              src={mediaUrl}
                              alt={`${isVideo ? 'Vidéo' : 'Image'} ${index + 1}`}
                              className="object-cover"
                            />
                          )}
                          {index === 0 && (
                            <span className="absolute inset-x-0 bottom-0 bg-primary/90 px-1 py-0.5 text-center text-[9px] font-bold uppercase tracking-wide text-primary-foreground">
                              {tr('Cover', 'Cover')}
                            </span>
                          )}
                        </div>

                        {/* Label + index */}
                        <div className="flex min-w-0 flex-1 items-center gap-2.5 text-sm">
                          <span
                            className={cn(
                              'inline-flex size-6 shrink-0 items-center justify-center rounded-md text-[11px] font-bold tabular-nums',
                              index === 0
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-secondary text-secondary-foreground'
                            )}
                          >
                            {index + 1}
                          </span>
                          <span className="min-w-0 truncate font-medium text-foreground">
                            {mediaLabel(path, index)}
                          </span>
                        </div>

                        {/* Actions */}
                        <div className="flex shrink-0 items-center gap-1">
                          {index > 0 && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="h-8 px-2 text-xs"
                              onClick={() =>
                                set('images', [
                                  path,
                                  ...values.images.filter((_, i) => i !== index),
                                ])
                              }
                              title={tr('Définir comme couverture', 'Set as cover')}
                            >
                              {tr('Couverture', 'Cover')}
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="size-8 text-destructive hover:text-destructive"
                            aria-label={t('Retirer cette image')}
                            onClick={() =>
                              set(
                                'images',
                                values.images.filter((_, i) => i !== index)
                              )
                            }
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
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
                <div className="min-w-0">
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

          {/* Sticky footer */}
          <footer className="shrink-0 border-t bg-background px-6 py-4">
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                className="h-11 rounded-full px-6"
                onClick={requestClose}
                disabled={busy}
              >
                {t('Annuler')}
              </Button>
              <Button
                type="submit"
                className="h-11 rounded-full px-7 font-semibold"
                disabled={busy}
              >
                {busy && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {t(initial?.id ? 'Enregistrer' : 'Créer')}
              </Button>
            </div>
          </footer>
        </form>
      </section>
    </>,
    document.body
  )
}