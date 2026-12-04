import type { MetadataRoute } from 'next'
import { createSupabasePublicClient } from '@/lib/supabase/public'
import { newsShareUrl, propertyShareUrl, siteUrl } from '@/lib/seo'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    { url: siteUrl(), changeFrequency: 'daily', priority: 1 },
  ]
  try {
    const supabase = createSupabasePublicClient()
    const [properties, news] = await Promise.all([
      supabase.from('properties').select('slug, updated_at').in('status', ['AVAILABLE', 'RESERVED']).limit(5000),
      supabase.from('news').select('slug, updated_at').eq('published', true).limit(1000),
    ])
    for (const p of properties.data ?? []) {
      entries.push({ url: propertyShareUrl(p.slug), lastModified: p.updated_at, changeFrequency: 'weekly', priority: 0.8 })
    }
    for (const n of news.data ?? []) {
      entries.push({ url: newsShareUrl(n.slug), lastModified: n.updated_at, changeFrequency: 'monthly', priority: 0.5 })
    }
  } catch (error) {
    console.error('[sitemap] failed to load dynamic entries:', error)
  }
  return entries
}