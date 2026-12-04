import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/site/app-shell'
import { getAgencyProfile, getPropertyBySlug } from '@/lib/seo-data'
import {
  DEFAULT_OG_IMAGE,
  buildPropertyJsonLd,
  firstImageUrl,
  jsonLdString,
  propertyPath,
} from '@/lib/seo'
import { categoryLabel, typeLabel } from '@/lib/constants'
import { formatPrice } from '@/lib/utils'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = await getPropertyBySlug(slug)
  if (!p) return { title: 'Bien introuvable', robots: { index: false, follow: false } }

  const where = [p.neighborhood, p.city].filter(Boolean).join(', ')
  const title = `${p.title} — ${where}`
  const description = (
    p.description.replace(/\s+/g, ' ').trim() ||
    `${typeLabel(p.type)} · ${categoryLabel(p.category)} · ${formatPrice(p.price, p.category === 'FOR_SALE', 'fr')} à ${where}`
  ).slice(0, 160)
  const image = firstImageUrl(p.images) ?? DEFAULT_OG_IMAGE

  return {
    title,
    description,
    alternates: { canonical: propertyPath(p.slug) },
    openGraph: {
      type: 'website',
      locale: 'fr_CM',
      url: propertyPath(p.slug),
      title,
      description,
      images: [{ url: image, alt: p.title }],
    },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  }
}

export default async function PropertyPage({ params }: Props) {
  const { slug } = await params
  const [property, agency] = await Promise.all([getPropertyBySlug(slug), getAgencyProfile()])
  if (!property) notFound()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdString(buildPropertyJsonLd(property, agency)) }}
      />
      <AppShell propertyId={property.id} />
    </>
  )
}