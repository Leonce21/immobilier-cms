import type { Metadata } from 'next'
import { Suspense } from 'react'
import { notFound } from 'next/navigation'
import { AppShell } from '@/components/site/app-shell'
import { PropertyDetailSkeleton } from '@/components/site/content-skeletons'
import { getAgencyProfile, getPropertyBySlug } from '@/lib/seo-data'
import {
  DEFAULT_OG_IMAGE,
  buildPropertyJsonLd,
  jsonLdString,
  propertyPath,
  publicMediaUrl,
} from '@/lib/seo'

type Props = { params: Promise<{ slug: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const p = await getPropertyBySlug(slug)
  if (!p) return { title: 'Bien introuvable', robots: { index: false, follow: false } }

  const image = p.images?.[0] ? publicMediaUrl(p.images[0]) : DEFAULT_OG_IMAGE
  const description = (p.description || p.title).replace(/\s+/g, ' ').trim().slice(0, 160)
  const title = p.title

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

async function PropertyPageContent({ params }: Props) {
  const { slug } = await params
  const [property, agency] = await Promise.all([getPropertyBySlug(slug), getAgencyProfile()])
  if (!property) notFound()

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdString(buildPropertyJsonLd(property, agency)),
        }}
      />
      <AppShell propertyId={property.id} />
    </>
  )
}

export default function PropertyPage(props: Props) {
  return (
    <Suspense fallback={<PropertyDetailSkeleton />}>
      <PropertyPageContent params={props.params} />
    </Suspense>
  )
}