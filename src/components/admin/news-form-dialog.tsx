// src/components/admin/news-form-dialog.tsx
// Premium news editor: cover image via upload OR pasted URL, and a
// Word-like Markdown sheet (ribbon toolbar + Write/Preview + word count).
'use client'

import { useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import ReactMarkdown from 'react-markdown'
import {
  Bold,
  Eye,
  Heading2,
  Heading3,
  Italic,
  Link2,
  List,
  Loader2,
  PenLine,
  Quote,
  Trash2,
  Upload,
} from 'lucide-react'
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
import { Switch } from '@/components/ui/switch'
import {
  getPublicMediaUrl,
  removeMediaFiles,
  uploadMediaFiles,
} from '@/lib/media'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export interface NewsFormValues {
  id?: string
  title: string
  excerpt: string
  content: string
  image: string
  published: boolean
}

interface Props {
  open: boolean
  onOpenChange: (o: boolean) => void
  initial?: NewsFormValues | null
  onSaved?: () => void
}

const empty: NewsFormValues = {
  title: '',
  excerpt: '',
  content: '',
  image: '',
  published: false,
}

const isExternalUrl = (value: string) => /^https?:\/\//i.test(value)
const previewSrc = (value: string) =>
  isExternalUrl(value) ? value : getPublicMediaUrl(value)

function ToolButton({
  icon: Icon,
  label,
  onClick,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      onClick={onClick}
      className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 motion-reduce:transition-none"
    >
      <Icon className="size-4" />
    </button>
  )
}

export function NewsFormDialog({ open, onOpenChange, initial, onSaved }: Props) {
  const { t } = useTranslation()
  const [values, setValues] = useState<NewsFormValues>(initial ?? empty)
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [uploadingImage, setUploadingImage] = useState(false)
  const [saving, setSaving] = useState(false)
  const [imageMode, setImageMode] = useState<'upload' | 'url'>(() =>
    initial?.image && isExternalUrl(initial.image) ? 'url' : 'upload'
  )
  const [tab, setTab] = useState<'write' | 'preview'>('write')
  const contentRef = useRef<HTMLTextAreaElement>(null)

  const set = <Key extends keyof NewsFormValues>(
    key: Key,
    value: NewsFormValues[Key]
  ) => setValues((v) => ({ ...v, [key]: value }))

  const words = useMemo(
    () => (values.content.trim() ? values.content.trim().split(/\s+/).length : 0),
    [values.content]
  )

  /* ---------- Markdown ribbon helpers ---------- */
  const wrapSelection = (before: string, after = before) => {
    const el = contentRef.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e, value } = el
    const selected = value.slice(s, e) || 'texte'
    set('content', value.slice(0, s) + before + selected + after + value.slice(e))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s + before.length, s + before.length + selected.length)
    })
  }
  const prefixLine = (prefix: string) => {
    const el = contentRef.current
    if (!el) return
    const { selectionStart: s, value } = el
    const lineStart = value.lastIndexOf('\n', s - 1) + 1
    set('content', value.slice(0, lineStart) + prefix + value.slice(lineStart))
    requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(s + prefix.length, s + prefix.length)
    })
  }
  const insertLink = () => {
    const el = contentRef.current
    if (!el) return
    const { selectionStart: s, selectionEnd: e, value } = el
    const selected = value.slice(s, e) || 'libellé'
    set('content', value.slice(0, s) + `[${selected}](https://)` + value.slice(e))
    requestAnimationFrame(() => el.focus())
  }

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && (saving || uploadingImage)) return
    if (!nextOpen && uploadedImages.length > 0) {
      void removeMediaFiles(uploadedImages).catch((error: unknown) => {
        console.error('Failed to remove cancelled news image uploads:', error)
        toast.error(t('L’image temporaire n’a pas pu être supprimée.'))
      })
      setUploadedImages([])
    }
    onOpenChange(nextOpen)
  }

  const uploadImage = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploadingImage(true)
    try {
      const [path] = await uploadMediaFiles([file], 'news')
      set('image', path)
      setUploadedImages((current) => [...current, path])
    } catch (error) {
      console.error('Failed to upload news image:', error)
      toast.error(
        error instanceof Error ? t(error.message) : t('Le téléversement a échoué.')
      )
    } finally {
      setUploadingImage(false)
    }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!values.title || !values.excerpt || !values.content) {
      toast.error(t('Merci de remplir les champs obligatoires.'))
      return
    }
    setSaving(true)
    try {
      const url = initial?.id ? `/api/news/${initial.id}` : '/api/news'
      const method = initial?.id ? 'PUT' : 'POST'
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(values),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.error || 'Erreur')
      }
      // Only storage paths can be deleted — never external URLs.
      const removedImages = [
        ...new Set([...(initial?.image ? [initial.image] : []), ...uploadedImages]),
      ].filter((path) => path && path !== values.image && !isExternalUrl(path))
      try {
        await removeMediaFiles(removedImages)
      } catch (error) {
        console.error('Failed to remove replaced news images:', error)
        toast.warning(
          t('L’article est enregistré, mais une ancienne image reste dans le stockage.')
        )
      }
      setUploadedImages([])
      toast.success(t(initial?.id ? 'Article modifié.' : 'Article créé.'))
      onOpenChange(false)
      onSaved?.()
    } catch (error) {
      toast.error(
        error instanceof Error ? t(error.message) : t('Une erreur est survenue.')
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-y-auto scroll-soft">
        <DialogHeader>
          <DialogTitle>
            {t(initial?.id ? "Modifier l'article" : 'Nouvel article')}
          </DialogTitle>
          <DialogDescription>
            {t('Rédigez un article d’actualité immobilière.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-5">
          <div>
            <Label htmlFor="n-title">{t('Titre')} *</Label>
            <Input
              id="n-title"
              value={values.title}
              onChange={(e) => set('title', e.target.value)}
              required
            />
          </div>

          <div>
            <Label htmlFor="n-excerpt">{t('Extrait')} *</Label>
            <textarea
              id="n-excerpt"
              rows={2}
              value={values.excerpt}
              onChange={(e) => set('excerpt', e.target.value)}
              className="flex field-sizing-content min-h-16 w-full rounded-xl border border-input bg-card px-3.5 py-2.5 text-base transition-[border-color,box-shadow] outline-none placeholder:text-muted-foreground/70 focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 md:text-[15px] dark:bg-input/30"
              required
            />
          </div>

          {/* ---------- Word-like Markdown sheet ---------- */}
          <div>
            <Label>{t('Contenu (Markdown)')} *</Label>
            <div className="overflow-hidden rounded-xl border bg-card shadow-sm">
              {/* Ribbon */}
              <div className="flex flex-wrap items-center gap-0.5 border-b bg-secondary/50 px-2 py-1.5">
                <ToolButton icon={Heading2} label={t('Titre de section')} onClick={() => prefixLine('## ')} />
                <ToolButton icon={Heading3} label={t('Sous-titre')} onClick={() => prefixLine('### ')} />
                <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                <ToolButton icon={Bold} label={t('Gras')} onClick={() => wrapSelection('**')} />
                <ToolButton icon={Italic} label={t('Italique')} onClick={() => wrapSelection('_')} />
                <ToolButton icon={Link2} label={t('Lien')} onClick={insertLink} />
                <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
                <ToolButton icon={List} label={t('Liste à puces')} onClick={() => prefixLine('- ')} />
                <ToolButton icon={Quote} label={t('Citation')} onClick={() => prefixLine('> ')} />
                <div className="ml-auto grid grid-cols-2 gap-1 rounded-full bg-secondary p-1">
                  <button
                    type="button"
                    onClick={() => setTab('write')}
                    aria-pressed={tab === 'write'}
                    className={cn(
                      'flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors motion-reduce:transition-none',
                      tab === 'write'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <PenLine className="size-3.5" />
                    {t('Écrire')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('preview')}
                    aria-pressed={tab === 'preview'}
                    className={cn(
                      'flex h-7 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors motion-reduce:transition-none',
                      tab === 'preview'
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Eye className="size-3.5" />
                    {t('Aperçu')}
                  </button>
                </div>
              </div>

              {/* The sheet */}
              {tab === 'write' ? (
                <div className="bg-muted/50 p-3 sm:p-6">
                  <div className="mx-auto max-w-2xl rounded-sm bg-white px-7 py-9 shadow-[0_2px_14px_rgba(0,0,0,0.09)] ring-1 ring-black/5 sm:px-10 dark:bg-zinc-900 dark:ring-white/10">
                    <textarea
                      ref={contentRef}
                      value={values.content}
                      onChange={(e) => set('content', e.target.value)}
                      placeholder={t('Rédigez votre article ici…')}
                      className="min-h-[300px] w-full resize-y bg-transparent text-[15px] leading-7 text-zinc-900 outline-none placeholder:text-zinc-400 dark:text-zinc-100 dark:placeholder:text-zinc-500"
                      required
                    />
                  </div>
                </div>
              ) : (
                <div className="scroll-soft max-h-[420px] overflow-y-auto bg-muted/50 p-3 sm:p-6">
                  <div className="prose prose-sm mx-auto max-w-2xl rounded-sm bg-white px-7 py-9 shadow-[0_2px_14px_rgba(0,0,0,0.09)] ring-1 ring-black/5 text-foreground/90 dark:bg-zinc-900 dark:ring-white/10 [&_a]:text-primary [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:font-semibold [&_li]:ml-4 [&_p]:my-3">
                    {values.content.trim() ? (
                      <ReactMarkdown>{values.content}</ReactMarkdown>
                    ) : (
                      <p className="italic text-muted-foreground">
                        {t('Rien à prévisualiser pour le moment.')}
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* Status bar */}
              <div className="flex items-center justify-between border-t bg-secondary/50 px-3 py-1.5 text-[11px] text-muted-foreground">
                <span className="tabular-nums">
                  {words} {t('mots')} · {values.content.length} {t('caractères')}
                </span>
                <span>{t('Markdown : ## titre, **gras**, listes, paragraphes.')}</span>
              </div>
            </div>
          </div>

          {/* ---------- Cover image: upload OR url ---------- */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="mb-0">{t('Image de couverture')}</Label>
              <div
                role="tablist"
                aria-label={t('Source de l’image')}
                className="grid grid-cols-2 gap-1 rounded-full bg-secondary p-1"
              >
                {(['upload', 'url'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={imageMode === mode}
                    onClick={() => setImageMode(mode)}
                    className={cn(
                      'flex h-8 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors motion-reduce:transition-none',
                      imageMode === mode
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {mode === 'upload' ? (
                      <Upload className="size-3.5" />
                    ) : (
                      <Link2 className="size-3.5" />
                    )}
                    {mode === 'upload' ? t('Téléverser') : t('URL')}
                  </button>
                ))}
              </div>
            </div>

            {imageMode === 'upload' ? (
              <label
                htmlFor="n-image"
                className={cn(
                  'flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-input bg-card px-4 py-6 text-center transition-colors focus-within:border-primary hover:border-primary/60 motion-reduce:transition-none',
                  uploadingImage && 'pointer-events-none opacity-60'
                )}
              >
                {uploadingImage ? (
                  <Loader2 className="size-5 animate-spin text-primary" aria-hidden="true" />
                ) : (
                  <Upload className="size-5 text-primary" aria-hidden="true" />
                )}
                <span className="text-sm font-medium">
                  {uploadingImage
                    ? t('Téléversement de l’image...')
                    : t('Choisissez une image (10 Mo maximum)')}
                </span>
                <span className="text-xs text-muted-foreground">
                  JPEG · PNG · WebP · AVIF
                </span>
                <input
                  id="n-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/avif"
                  className="sr-only"
                  disabled={uploadingImage}
                  onChange={uploadImage}
                />
              </label>
            ) : (
              <Input
                type="url"
                value={isExternalUrl(values.image) ? values.image : ''}
                onChange={(e) => set('image', e.target.value.trim())}
                placeholder="https://exemple.com/image.jpg"
              />
            )}

            {values.image && (
              <div className="relative aspect-video max-w-sm overflow-hidden rounded-xl border bg-muted">
                <Image
                  fill
                  unoptimized
                  src={previewSrc(values.image)}
                  alt={t('Image de l’article')}
                  className="object-cover"
                />
                <Button
                  type="button"
                  variant="destructive"
                  size="icon"
                  className="absolute right-2 top-2"
                  aria-label={t('Retirer cette image')}
                  onClick={() => set('image', '')}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3 pb-1">
            <Switch
              id="n-published"
              checked={values.published}
              onCheckedChange={(c) => set('published', c)}
            />
            <Label htmlFor="n-published" className="mb-0 text-sm">
              {t('Publier maintenant')}
            </Label>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={saving || uploadingImage}
            >
              {t('Annuler')}
            </Button>
            <Button type="submit" disabled={saving || uploadingImage}>
              {(saving || uploadingImage) && (
                <Loader2 className="size-4 animate-spin" />
              )}
              {t(initial?.id ? 'Enregistrer' : 'Créer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}