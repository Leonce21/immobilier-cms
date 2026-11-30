'use client'

import { useState } from 'react'
import Image from 'next/image'
import { Loader2, Trash2 } from 'lucide-react'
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
import { getPublicMediaUrl, removeMediaFiles, uploadMediaFiles } from '@/lib/media'
import { useTranslation } from '@/lib/i18n'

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

export function NewsFormDialog({ open, onOpenChange, initial, onSaved }: Props) {
  const { t } = useTranslation()
  const [values, setValues] = useState<NewsFormValues>(initial ?? empty)
  const [uploadedImages, setUploadedImages] = useState<string[]>([])
  const [uploadingImage, setUploadingImage] = useState(false)
  const [saving, setSaving] = useState(false)

  const set = <Key extends keyof NewsFormValues>(
    key: Key,
    value: NewsFormValues[Key]
  ) =>
    setValues((v) => ({ ...v, [key]: value }))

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
        error instanceof Error ? error.message : t('Le téléversement a échoué.')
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
      const removedImages = [...new Set([
        ...(initial?.image ? [initial.image] : []),
        ...uploadedImages,
      ])].filter((path) => path !== values.image)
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
        error instanceof Error ? error.message : t('Une erreur est survenue.')
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto scroll-soft">
        <DialogHeader>
          <DialogTitle>
            {t(initial?.id ? "Modifier l'article" : 'Nouvel article')}
          </DialogTitle>
          <DialogDescription>
            {t('Rédigez un article d’actualité immobilière.')}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={submit} className="space-y-4">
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
            <Textarea
              id="n-excerpt"
              rows={2}
              value={values.excerpt}
              onChange={(e) => set('excerpt', e.target.value)}
              required
            />
          </div>
          <div>
            <Label htmlFor="n-content">{t('Contenu (Markdown)')} *</Label>
            <Textarea
              id="n-content"
              rows={10}
              value={values.content}
              onChange={(e) => set('content', e.target.value)}
              className="font-mono text-sm"
              required
            />
            <p className="mt-1 text-xs text-muted-foreground">
              {t('Supporte le Markdown : ## titre, **gras**, listes, paragraphes.')}
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor="n-image">{t('Image (10 Mo maximum)')}</Label>
            <Input
              id="n-image"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif"
              disabled={uploadingImage}
              onChange={uploadImage}
            />
            {uploadingImage && (
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {t('Téléversement de l’image...')}
              </p>
            )}
            {values.image && (
              <div className="relative aspect-video max-w-sm overflow-hidden rounded-lg border">
                <Image
                  fill
                  unoptimized
                  src={getPublicMediaUrl(values.image)}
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
                  <Trash2 className="h-4 w-4" />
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
            <Label htmlFor="n-published" className="text-sm">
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
              {(saving || uploadingImage) && <Loader2 className="h-4 w-4 animate-spin" />}
              {t(initial?.id ? 'Enregistrer' : 'Créer')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
