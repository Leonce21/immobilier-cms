import type { Metadata } from 'next'
import { DM_Serif_Display, Geist } from 'next/font/google'
import './globals.css'
import { Providers } from '@/components/providers/providers'
import {
  DEFAULT_OG_IMAGE,
  SITE_TAGLINE,
  buildOrganizationJsonLd,
  buildWebsiteJsonLd,
  jsonLdString,
  siteUrl,
} from '@/lib/seo'
import { getAgencyProfile } from '@/lib/seo-data'

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] })
const displayFont = DM_Serif_Display({
  variable: '--font-display-family',
  weight: '400',
  subsets: ['latin'],
})

export async function generateMetadata(): Promise<Metadata> {
  const agency = await getAgencyProfile()
  const name = agency.contactName
  const description =
    'Maisons, appartements, terrains et locaux commerciaux à louer ou à vendre à Yaoundé. Visitez en ligne, envoyez une demande, nous vous répondons rapidement.'
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: `${name} — ${SITE_TAGLINE}`, template: `%s | ${name}` },
    description,
    keywords: [
      'Immobilier Yaoundé', 'Immobilier Cameroun', 'Location appartement Yaoundé',
      'Louer maison Yaoundé', 'Acheter maison Cameroun', 'Terrain à vendre Yaoundé',
      'Bastos', 'Mvan', 'Biyem-Assi', 'Essos',
    ],
    authors: [{ name }],
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'fr_CM',
      url: siteUrl(),
      siteName: name,
      title: `${name} — ${SITE_TAGLINE}`,
      description,
      images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: name }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${name} — ${SITE_TAGLINE}`,
      description,
      images: [DEFAULT_OG_IMAGE],
    },
    robots: {
      index: true,
      follow: true,
      googleBot: { index: true, follow: true, 'max-image-preview': 'large' },
    },
    verification: process.env.GOOGLE_SITE_VERIFICATION
      ? { google: process.env.GOOGLE_SITE_VERIFICATION }
      : undefined,
  }
}

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const agency = await getAgencyProfile()
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${displayFont.variable} antialiased bg-background text-foreground`}
      >
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLdString([buildOrganizationJsonLd(agency), buildWebsiteJsonLd(agency)]),
          }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}