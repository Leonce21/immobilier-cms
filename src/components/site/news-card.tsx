// src/components/site/news-card.tsx
'use client'

import Image from 'next/image'
import { ArrowUpRight, CalendarDays, Sparkles } from 'lucide-react'
import { formatDate } from '@/lib/utils'
import { getPublicMediaUrl, MEDIA_BLUR_DATA_URL } from '@/lib/media'
import { useTranslation } from '@/lib/i18n'

export interface NewsItem {
  id: string
  title: string
  slug: string
  excerpt: string
  content: string
  image: string
  published: boolean
  createdAt: string
}

const FALLBACK =
  'https://images.unsplash.com/photo-1484154218934-219a5f05a5b0?w=800&q=80'

const srcOf = (image: string) =>
  image ? (/^https?:\/\//i.test(image) ? image : getPublicMediaUrl(image)) : FALLBACK

interface NewsCardProps {
  news: NewsItem
  variant?: 'default' | 'wide'
}

export function NewsCard({ news, variant = 'default' }: NewsCardProps) {
  const { locale, t } = useTranslation()
  const src = srcOf(news.image)

  if (variant === 'wide') {
    return (
      <article className="group grid overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:ring-white/10 md:grid-cols-2">
        <div className="relative aspect-[16/10] overflow-hidden md:aspect-auto md:min-h-[340px]">
          <Image
            fill
            unoptimized
            sizes="(max-width: 768px) 100vw, 50vw"
            src={src}
            alt={news.title}
            placeholder="blur"
            blurDataURL={MEDIA_BLUR_DATA_URL}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/45 via-black/5 to-transparent" />
          <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-amber-200 backdrop-blur-md">
            <Sparkles className="size-3" />
            {t('À la une')}
          </span>
        </div>
        <div className="flex flex-col justify-center gap-3.5 p-6 sm:p-9">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5 text-primary" />
            {formatDate(news.createdAt, locale)}
          </div>
          <h2 className="font-display line-clamp-3 text-2xl leading-tight tracking-tight sm:text-3xl">
            {news.title}
          </h2>
          <p className="line-clamp-3 text-sm leading-6 text-muted-foreground sm:text-base sm:leading-7">
            {news.excerpt}
          </p>
          <span className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
            {t('Lire l’article')}
            <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </span>
        </div>
      </article>
    )
  }

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-3xl bg-card shadow-sm ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0 dark:ring-white/10">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          fill
          unoptimized
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          src={src}
          alt={news.title}
          placeholder="blur"
          blurDataURL={MEDIA_BLUR_DATA_URL}
          className="object-cover transition-transform duration-500 group-hover:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent" />
        <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-black/35 px-3 py-1 text-[11px] font-medium text-white backdrop-blur-md">
          {formatDate(news.createdAt, locale)}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5 p-5">
        <h3 className="font-display line-clamp-2 text-xl leading-snug tracking-tight">
          {news.title}
        </h3>
        <p className="line-clamp-2 text-sm leading-6 text-muted-foreground">
          {news.excerpt}
        </p>
        <span className="mt-auto inline-flex items-center gap-1.5 pt-2 text-sm font-semibold text-primary">
          {t('Lire l’article')}
          <ArrowUpRight className="size-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </span>
      </div>
    </article>
  )
}