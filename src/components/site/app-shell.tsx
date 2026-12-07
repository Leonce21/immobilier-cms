'use client'

import { Suspense, useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { useAppStore, type View } from '@/store/app-store'
import { SiteHeader } from '@/components/site/site-header'
import { SiteFooter } from '@/components/site/site-footer'
import {
  PropertyDetailSkeleton,
  PublicPageSkeleton,
} from '@/components/site/content-skeletons'
import { HomeView } from '@/views/public/home-view'
import { PropertiesView } from '@/views/public/properties-view'
import { PropertyDetailView } from '@/views/public/property-detail-view'
import { AddRequestView } from '@/views/public/add-request-view'
import { NewsView } from '@/views/public/news-view'
import { NewsDetailView } from '@/views/public/news-detail-view'
import { ContactView } from '@/views/public/contact-view'

const PUBLIC_VIEWS: Record<string, React.ComponentType> = {
  home: HomeView,
  properties: PropertiesView,
  'property-detail': PropertyDetailView,
  'add-request': AddRequestView,
  news: NewsView,
  'news-detail': NewsDetailView,
  contact: ContactView,
}

const fade = {
  initial: { opacity: 0, y: 8 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -8 },
  transition: { duration: 0.25, ease: 'easeOut' as const },
}

interface AppShellProps {
  /** Set by /biens/[slug] */
  propertyId?: string
  /** Set by /actualites/[slug] */
  newsId?: string
}

export function AppShell({ propertyId, newsId }: AppShellProps) {
  const pathname = usePathname()
  const view = useAppStore((s) => s.view)
  const currentPropertyId = useAppStore((s) => s.currentPropertyId)
  const currentNewsId = useAppStore((s) => s.currentNewsId)

  const deepView: View | null =
    propertyId && pathname?.startsWith('/biens/')
    ? 'property-detail'
    : newsId && pathname?.startsWith('/actualites/')
      ? 'news-detail'
      : null

  const synced =
    !deepView ||
    (view === deepView &&
      (propertyId
        ? currentPropertyId === propertyId
        : currentNewsId === newsId))

  // Sync only while the matching deep route is active. Cache Components can
  // preserve this shell after navigation, so props alone do not identify the
  // active route.
  useEffect(() => {
    if (!deepView) return
    const state = useAppStore.getState()
    if (propertyId) state.setCurrentPropertyId(propertyId)
    if (newsId) state.setCurrentNewsId(newsId)
    if (state.view !== deepView) state.setView(deepView)
  }, [deepView, propertyId, newsId])

  const activeView =
    !deepView && view === 'property-detail'
      ? 'properties'
      : !deepView && view === 'news-detail'
        ? 'news'
        : view
  const Active = PUBLIC_VIEWS[activeView] ?? HomeView
  const skeleton =
    deepView === 'property-detail' ? (
      <PropertyDetailSkeleton />
    ) : (
      <PublicPageSkeleton />
    )

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main className="flex flex-1 flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={synced ? view : 'syncing'}
              {...fade}
              className="flex flex-1 flex-col"
            >
              <Suspense fallback={skeleton}>
                {synced ? <Active /> : skeleton}
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        <SiteFooter />
      </div>
    </MotionConfig>
  )
}