'use client'

import { useQuery } from '@tanstack/react-query'
import { ArrowRight } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { NewsCard, NewsItem } from '@/components/site/news-card'
import { Button } from '@/components/ui/button'
import { fetchApiJson } from '@/lib/api'
import { useTranslation } from '@/lib/i18n'

async function fetchNews() {
  return fetchApiJson<NewsItem[]>('/api/news')
}

export function NewsView() {
  const { setView, setCurrentNewsId } = useAppStore()
  const { t } = useTranslation()
  const { data, isLoading } = useQuery<NewsItem[]>({
    queryKey: ['news-public'],
    queryFn: fetchNews,
  })

  const news = data ?? []

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-6 text-center">
        <span className="text-xs font-semibold uppercase tracking-widest text-primary">
          Immobilier.cm
        </span>
        <h1 className="mt-2 text-2xl font-bold sm:text-3xl">{t('Actualités')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('Conseils, guides et actualités de l’immobilier au Cameroun.')}
        </p>
      </div>

      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <div
              key={i}
              className="aspect-[16/10] animate-pulse rounded-2xl bg-muted"
            />
          ))}
        </div>
      ) : news.length === 0 ? (
        <p className="text-center text-sm text-muted-foreground">
          {t('Aucun article pour le moment.')}
        </p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {news.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                setCurrentNewsId(n.id)
                setView('news-detail')
              }}
              className="cursor-pointer"
            >
              <NewsCard news={n} />
            </div>
          ))}
        </div>
      )}

      <div className="mt-8 text-center">
        <Button variant="outline" onClick={() => setView('home')}>
          {t('Retour à l’accueil')}
          <ArrowRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
