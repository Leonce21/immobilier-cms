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
  NewsFormDialog,
  NewsFormValues,
} from '@/components/admin/news-form-dialog'
import { formatDate } from '@/lib/utils'
import { fetchApiJson } from '@/lib/api'
import { removeMediaFiles } from '@/lib/media'
import { useTranslation } from '@/lib/i18n'

interface NewsItem {
  id: string
  title: string
  excerpt: string
  content: string
  image: string
  published: boolean
  createdAt: string
}

async function fetchNews() {
  return fetchApiJson<NewsItem[]>('/api/news')
}

export function AdminNewsView() {
  const { t, locale } = useTranslation()
  const qc = useQueryClient()
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<NewsFormValues | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const { data, isLoading } = useQuery<NewsItem[]>({
    queryKey: ['admin-news'],
    queryFn: fetchNews,
  })

  const news = data ?? []

  const onNew = () => {
    setEditing(null)
    setDialogOpen(true)
  }
  const onEdit = (n: NewsItem) => {
    setEditing({
      id: n.id,
      title: n.title,
      excerpt: n.excerpt,
      content: n.content,
      image: n.image,
      published: n.published,
    })
    setDialogOpen(true)
  }

  const confirmDelete = async () => {
    if (!deletingId) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/news/${deletingId}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Erreur')
      const article = news.find((item) => item.id === deletingId)
      try {
        await removeMediaFiles(article?.image ? [article.image] : [])
      } catch (error) {
        console.error('Failed to remove deleted news image:', error)
        toast.warning(
          t('L’article est supprimé, mais son image reste dans le stockage.')
        )
      }
      toast.success(t('Article supprimé.'))
      qc.invalidateQueries({ queryKey: ['admin-news'] })
      qc.invalidateQueries({ queryKey: ['news-public'] })
      setDeletingId(null)
    } catch {
      toast.error(t('Erreur lors de la suppression.'))
    } finally {
      setDeleting(false)
    }
  }

  const columns: Column<NewsItem>[] = [
    {
      key: 'title',
      header: t('Titre'),
      cell: (n) => (
        <div className="max-w-[280px]">
          <div className="font-medium truncate">{n.title}</div>
          <div className="text-xs text-muted-foreground line-clamp-1">
            {n.excerpt}
          </div>
        </div>
      ),
    },
    {
      key: 'published',
      header: t('Statut'),
      cell: (n) =>
        n.published ? (
          <Badge className="bg-emerald-500 text-white">{t('Publié')}</Badge>
        ) : (
          <Badge variant="secondary">{t('Brouillon')}</Badge>
        ),
    },
    {
      key: 'createdAt',
      header: t('Date'),
      cell: (n) => (
        <span className="text-xs text-muted-foreground">
          {formatDate(n.createdAt, locale)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: t('Actions'),
      cell: (n) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(n)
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
              setDeletingId(n.id)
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
        title="Actualités"
        subtitle={
          locale === 'fr'
            ? `${news.length} article(s)`
            : `${news.length} articles`
        }
      />
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        <div className="mb-4 flex justify-end">
          <Button onClick={onNew}>
            <Plus className="h-4 w-4" />
            {t('Nouvel article')}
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
            data={news}
            emptyText={t('Aucun article.')}
          />
        )}
      </div>

      <NewsFormDialog
        key={`${dialogOpen}-${editing?.id ?? 'new'}`}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        initial={editing}
        onSaved={() => {
          qc.invalidateQueries({ queryKey: ['admin-news'] })
          qc.invalidateQueries({ queryKey: ['news-public'] })
        }}
      />

      <AlertDialog
        open={!!deletingId}
        onOpenChange={(o) => !o && setDeletingId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('Supprimer cet article ?')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('Cette action est irréversible.')}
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
