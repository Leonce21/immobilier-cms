'use client'

import Image from 'next/image'
import { useQuery } from '@tanstack/react-query'
import ReactMarkdown from 'react-markdown'
import { ArrowLeft, Calendar, Tag } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'
import { fetchApiJson } from '@/lib/api'
import { getPublicMediaUrl } from '@/lib/media'
import { useTranslation } from '@/lib/i18n'

async function fetchNews(id: string) {
  return fetchApiJson<NewsItem>(`/api/news/${id}`)
}

interface NewsItem {
  id: string
  title: string
  excerpt: string
  content: string
  image: string
  createdAt: string
}

export function NewsDetailView() {
  const { currentNewsId, setView } = useAppStore()
  const { t, locale } = useTranslation()
  const { data: news, isLoading } = useQuery({
    queryKey: ['news', currentNewsId],
    queryFn: () => fetchNews(currentNewsId!),
    enabled: !!currentNewsId,
  })

  if (isLoading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="aspect-[16/9] animate-pulse rounded-2xl bg-muted" />
      </div>
    )
  }

  if (!news) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 text-center sm:px-6">
        <h2 className="text-lg font-semibold">{t('Article introuvable')}</h2>
        <Button className="mt-4" onClick={() => setView('news')}>
          {t('Voir toutes les actualités')}
        </Button>
      </div>
    )
  }

  return (
    <article className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setView('news')}
        className="mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Retour aux actualités')}
      </Button>

      <div className="relative aspect-[16/9] overflow-hidden rounded-2xl">
        <Image
          fill
          unoptimized
          sizes="(max-width: 768px) 100vw, 768px"
          src={
  news.image
    ? /^https?:\/\//i.test(news.image)
      ? news.image
      : getPublicMediaUrl(news.image)
    : 'https://images.unsplash.com/photo-1484154218934-219a5f05a5b0?w=1200&q=80'
}
          alt={news.title}
          className="object-cover"
        />
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Badge variant="outline" className="gap-1">
          <Tag className="h-3 w-3" />
          {t('Actualité')}
        </Badge>
        <span className="flex items-center gap-1">
          <Calendar className="h-3 w-3" />
          {formatDate(news.createdAt, locale)}
        </span>
      </div>

      <h1 className="mt-3 text-2xl font-bold sm:text-3xl">{news.title}</h1>
      <p className="mt-3 text-base text-muted-foreground">{news.excerpt}</p>

      <div className="prose prose-sm mt-6 max-w-none text-foreground/90 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h3]:mt-4 [&_h3]:font-semibold [&_li]:ml-4 [&_p]:my-3 [&_a]:text-primary">
        <ReactMarkdown>{news.content}</ReactMarkdown>
      </div>
    </article>
  )
}
