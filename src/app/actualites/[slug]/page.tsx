import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/site/app-shell'
import { PublicPageSkeleton } from '@/components/site/content-skeletons'
import { getAgencyProfile, getNewsBySlug } from '@/lib/seo-data'
import {
  DEFAULT_OG_IMAGE,
  buildNewsJsonLd,
  jsonLdString,
  newsPath,
  publicMediaUrl,
} from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const n = await getNewsBySlug(slug)
  if (!n) return { title: 'Article introuvable', robots: { index: false, follow: false } }
  const image = n.image_path ? publicMediaUrl(n.image_path) : DEFAULT_OG_IMAGE
  const description = (n.excerpt || n.content).replace(/\s+/g, ' ').trim().slice(0, 160)
  return {
    title: n.title,
    description,
    alternates: { canonical: newsPath(n.slug) },
    openGraph: {
      type: 'article',
      locale: 'fr_CM',
      url: newsPath(n.slug),
      title: n.title,
      description,
      publishedTime: n.created_at,
      images: [{ url: image, alt: n.title }],
    },
    twitter: { card: 'summary_large_image', title: n.title, description, images: [image] },
  }
}

async function NewsPageContent({ params }: Props) {
  const { slug } = await params
  const [article, agency] = await Promise.all([getNewsBySlug(slug), getAgencyProfile()])
  if (!article) notFound()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(buildNewsJsonLd(article, agency)) }}
      />
      <AppShell newsId={article.id} />
    </>
  )
}

export default function NewsPage(props: Props) {
  return (
    <Suspense fallback={<PublicPageSkeleton />}>
      <NewsPageContent params={props.params} />
    </Suspense>
  )
}