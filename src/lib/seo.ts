import type { PropertyRow, NewsRow } from '@/types/database'
import { getActiveSocialNetworks, type PublicSiteSettings } from '@/lib/site-settings'

export const SITE_NAME = 'Immobilier.cm' // fallback only: the real name comes from Settings
export const SITE_TAGLINE = 'Biens immobiliers à Yaoundé — location et vente au Cameroun'
export const DEFAULT_OG_IMAGE =
  'https://images.unsplash.com/photo-1560518883-ce09059eeffa?w=1200&q=80'
/** Edit to match the agency's real service area. */
export const SERVICE_CITIES = ['Yaoundé', 'Douala']

export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL ?? 'https://immobilier.cm').replace(/\/$/, '')
}

const isVideo = (path: string) => /\.(mp4|webm)$/i.test(path)

/** Server-safe public URL of a stored media path (external URLs pass through). */
export function publicMediaUrl(path: string): string {
  if (!path) return ''
  if (/^https?:\/\//i.test(path)) return path
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL ?? '').replace(/\/$/, '')
  const encoded = path.split('/').map(encodeURIComponent).join('/')
  return `${base}/storage/v1/object/public/property-media/${encoded}`
}

export const propertyPath = (slug: string) => `/biens/${slug}`
export const newsPath = (slug: string) => `/actualites/${slug}`
export const propertyShareUrl = (slug: string, origin?: string) =>
  `${origin ?? siteUrl()}${propertyPath(slug)}`
export const newsShareUrl = (slug: string, origin?: string) =>
  `${origin ?? siteUrl()}${newsPath(slug)}`

export function firstImageUrl(images: string[]): string | null {
  const first = images.find((p) => !isVideo(p))
  return first ? publicMediaUrl(first) : null
}

/** JSON-LD must be escaped so a "</script>" in user content cannot break out. */
export function jsonLdString(data: unknown) {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export function buildOrganizationJsonLd(agency: PublicSiteSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateAgent',
    name: agency.contactName,
    url: siteUrl(),
    telephone: agency.contactPhone,
    email: agency.contactEmail,
    logo: agency.logoPath ? publicMediaUrl(agency.logoPath) : undefined,
    address: {
      '@type': 'PostalAddress',
      streetAddress: agency.contactAddress,
      addressCountry: 'CM',
    },
    areaServed: SERVICE_CITIES.map((name) => ({ '@type': 'City', name })),
    sameAs: getActiveSocialNetworks(agency).map((n) => n.href),
  }
}

export function buildWebsiteJsonLd(agency: PublicSiteSettings) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: agency.contactName,
    url: siteUrl(),
    inLanguage: 'fr',
  }
}

export function buildPropertyJsonLd(p: PropertyRow, agency: PublicSiteSettings) {
  const forSale = p.category === 'FOR_SALE'
  const url = propertyShareUrl(p.slug)
  return {
    '@context': 'https://schema.org',
    '@type': 'RealEstateListing',
    '@id': url,
    url,
    name: p.title,
    description: p.description || p.title,
    datePosted: p.created_at,
    image: p.images.filter((x) => !isVideo(x)).slice(0, 5).map(publicMediaUrl),
    address: {
      '@type': 'PostalAddress',
      streetAddress: p.address || undefined,
      addressLocality: p.neighborhood ? `${p.neighborhood}, ${p.city}` : p.city,
      addressCountry: 'CM',
    },
    offeredBy: {
      '@type': 'RealEstateAgent',
      name: agency.contactName,
      telephone: agency.contactPhone,
      url: siteUrl(),
    },
    offers: {
      '@type': 'Offer',
      price: p.price,
      priceCurrency: 'XAF',
      availability:
        p.status === 'AVAILABLE' ? 'https://schema.org/InStock' : 'https://schema.org/SoldOut',
      businessFunction: forSale
        ? 'http://purl.org/goodrelations/v1#Sell'
        : 'http://purl.org/goodrelations/v1#LeaseOut',
      ...(forSale
        ? {}
        : {
            priceSpecification: {
              '@type': 'UnitPriceSpecification',
              price: p.price,
              priceCurrency: 'XAF',
              unitCode: 'MON',
            },
          }),
    },
  }
}

export function buildNewsJsonLd(n: NewsRow, agency: PublicSiteSettings) {
  const url = newsShareUrl(n.slug)
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: n.title,
    description: n.excerpt,
    image: n.image_path ? [publicMediaUrl(n.image_path)] : [DEFAULT_OG_IMAGE],
    datePublished: n.created_at,
    dateModified: n.updated_at,
    mainEntityOfPage: url,
    publisher: {
      '@type': 'Organization',
      name: agency.contactName,
      logo: agency.logoPath ? publicMediaUrl(agency.logoPath) : undefined,
    },
  }
}