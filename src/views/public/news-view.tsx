// src/views/public/news-view.tsx
'use client'

import { useQuery } from '@tanstack/react-query'
import { ArrowRight, Newspaper } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { NewsCard, NewsItem } from '@/components/site/news-card'
import { NewsCardSkeleton } from '@/components/site/content-skeletons'
import { Button } from '@/components/ui/button'
import { fetchApiJson } from '@/lib/api'
import { useRouter } from 'next/navigation'
import { useTranslation } from '@/lib/i18n'

async function fetchNews() {
  return fetchApiJson<NewsItem[]>('/api/news')
}

export function NewsView() {
  const { setView, setCurrentNewsId } = useAppStore()
  const { t } = useTranslation()
  const router = useRouter()
  const { data, isLoading } = useQuery<NewsItem[]>({
    queryKey: ['news-public'],
    queryFn: fetchNews,
  })
  const news = data ?? []
  const [featured, ...rest] = news
  const openNews = (item: NewsItem) => {
  setCurrentNewsId(item.id)
  setView('news-detail')
  router.push(`/actualites/${item.slug}`)
}

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
      <header className="mx-auto max-w-2xl text-center">
        <span className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
          Immobilier.cm · {t('Journal')}
        </span>
        <h1 className="mt-3 font-display text-4xl leading-tight tracking-tight sm:text-5xl">
          {t('Actualités')}
        </h1>
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          {t('Conseils, guides et actualités de l’immobilier au Cameroun.')}
        </p>
      </header>

      {isLoading ? (
        <div className="mt-12 space-y-10">
          <div className="aspect-[16/7] animate-pulse rounded-3xl bg-muted" />
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <NewsCardSkeleton key={i} />
            ))}
          </div>
        </div>
      ) : news.length === 0 ? (
        <div className="mx-auto mt-14 flex max-w-md flex-col items-center gap-4 rounded-3xl border border-dashed bg-card p-10 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
            <Newspaper className="size-5" />
          </span>
          <p className="text-sm text-muted-foreground">
            {t('Aucun article pour le moment.')}
          </p>
        </div>
      ) : (
        <div className="mt-12 space-y-10">
          <div
            className="cursor-pointer"
            onClick={() => openNews(featured)}
          >
            <NewsCard news={featured} variant="wide" />
          </div>
          {rest.length > 0 && (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {rest.map((n) => (
                <div
                  key={n.id}
                  className="cursor-pointer"
                  onClick={() => openNews(n)}
                >
                  <NewsCard news={n} />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="mt-12 text-center">
        <Button variant="outline" className="rounded-full" onClick={() => setView('home')}>
          {t('Retour à l’accueil')}
          <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  )
}