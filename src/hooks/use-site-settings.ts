'use client'

import { useQuery } from '@tanstack/react-query'
import { fetchApiJson } from '@/lib/api'
import {
  DEFAULT_SITE_SETTINGS,
  type PublicSiteSettings,
} from '@/lib/site-settings'

export function useSiteSettings() {
  const { data } = useQuery({
    queryKey: ['public-site-settings'],
    queryFn: () =>
      fetchApiJson<PublicSiteSettings>('/api/settings/public'),
    staleTime: 30_000,
  })

  return data ?? DEFAULT_SITE_SETTINGS
}
