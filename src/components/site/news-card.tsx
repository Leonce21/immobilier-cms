'use client'

import Image from 'next/image'
import { Calendar } from 'lucide-react'
import { Card } from '@/components/ui/card'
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

export function NewsCard({ news }: { news: NewsItem }) {
  const { locale } = useTranslation()
  return (
    <Card className="group cursor-pointer gap-0 overflow-hidden rounded-3xl border p-0 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-xl motion-reduce:transition-none motion-reduce:hover:translate-y-0">
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          fill
          unoptimized
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          src={
            (news.image && getPublicMediaUrl(news.image)) ||
            'https://images.unsplash.com/photo-1484154218934-219a5f05a5b0?w=800&q=80'
          }
          alt={news.title}
          placeholder="blur"
          blurDataURL={MEDIA_BLUR_DATA_URL}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
      </div>
      <div className="flex flex-col gap-2 p-4">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5 text-primary" />
          {formatDate(news.createdAt, locale)}
        </div>
        <h3 className="line-clamp-2 font-display text-xl leading-tight">
          {news.title}
        </h3>
        <p className="line-clamp-2 text-sm text-muted-foreground">
          {news.excerpt}
        </p>
      </div>
    </Card>
  )
}
