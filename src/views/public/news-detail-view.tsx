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
import { useRouter } from 'next/navigation'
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
  const { currentNewsId, setCurrentNewsId, setView } = useAppStore()
  const router = useRouter()
  const { t, locale } = useTranslation()
  const { data: news, isLoading } = useQuery({
    queryKey: ['news', currentNewsId],
    queryFn: () => fetchNews(currentNewsId!),
    enabled: !!currentNewsId,
  })

  const backToNews = () => {
    setView('news')
    setCurrentNewsId(null)
    router.replace('/')
  }

  if (isLoading) {
    return (
      <div className="mx-auto w-full max-w-4xl px-4 py-10 sm:px-6">
        <div className="aspect-[16/9] animate-pulse rounded-3xl bg-muted" />
      </div>
    )
  }

  if (!news) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col items-center px-4 py-16 text-center sm:px-6">
        <h2 className="text-lg font-semibold">{t('Article introuvable')}</h2>
        <Button className="mt-5 rounded-full" onClick={backToNews}>
          {t('Voir toutes les actualités')}
        </Button>
      </div>
    )
  }

  return (
    <article className="mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-6 sm:pt-8">
      <Button
        variant="ghost"
        size="sm"
        onClick={backToNews}
        className="-ml-2 mb-5 rounded-full"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Retour aux actualités')}
      </Button>

      <div className="relative mx-auto aspect-[16/9] w-full max-w-4xl overflow-hidden rounded-3xl bg-muted shadow-sm ring-1 ring-black/5 dark:ring-white/10">
        <Image
          fill
          unoptimized
          sizes="(max-width: 896px) 100vw, 896px"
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

      <header className="mx-auto mt-8 max-w-3xl">
        <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
          <Badge variant="outline" className="gap-1.5 rounded-full px-3 py-1">
            <Tag className="size-3.5" />
            {t('Actualité')}
          </Badge>
          <span className="flex items-center gap-1.5">
            <Calendar className="size-4" />
            {formatDate(news.createdAt, locale)}
          </span>
        </div>

        <h1 className="mt-5 font-display text-3xl leading-tight tracking-tight sm:text-4xl lg:text-5xl">
          {news.title}
        </h1>
        {news.excerpt && (
          <p className="mt-4 max-w-2xl text-lg leading-8 text-muted-foreground">
            {news.excerpt}
          </p>
        )}
      </header>

      <div className="mx-auto mt-8 max-w-3xl text-[15px] leading-7 text-foreground/90 sm:text-base sm:leading-8 [&_a]:font-medium [&_a]:text-primary [&_blockquote]:my-8 [&_blockquote]:border-l-2 [&_blockquote]:border-primary [&_blockquote]:pl-5 [&_blockquote]:text-muted-foreground [&_h2]:mb-3 [&_h2]:mt-10 [&_h2]:font-display [&_h2]:text-2xl [&_h2]:tracking-tight [&_h3]:mb-2 [&_h3]:mt-8 [&_h3]:font-semibold [&_h3]:text-xl [&_li]:pl-1 [&_ol]:my-5 [&_ol]:list-decimal [&_p]:my-5 [&_ul]:my-5 [&_ul]:list-disc">
        <ReactMarkdown>{news.content}</ReactMarkdown>
      </div>
    </article>
  )
}
