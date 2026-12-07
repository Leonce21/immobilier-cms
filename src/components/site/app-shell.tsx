'use client'

import { Suspense, useEffect, useRef } from 'react'
import { usePathname, useRouter } from 'next/navigation'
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
  const router = useRouter()
  const pathname = usePathname()
  const view = useAppStore((s) => s.view)
  const currentPropertyId = useAppStore((s) => s.currentPropertyId)
  const currentNewsId = useAppStore((s) => s.currentNewsId)
  const hasSynced = useRef(false)
  const leaving = useRef(false)

  const deepView: View | null = propertyId
    ? 'property-detail'
    : newsId
      ? 'news-detail'
      : null

  const synced =
    !deepView ||
    (view === deepView &&
      (propertyId
        ? currentPropertyId === propertyId
        : currentNewsId === newsId))

  // Deep link (shared URL): put the SPA store into the matching view — once.
  useEffect(() => {
    if (!deepView || leaving.current) return
    const state = useAppStore.getState()
    if (propertyId) state.setCurrentPropertyId(propertyId)
    if (newsId) state.setCurrentNewsId(newsId)
    if (state.view !== deepView) state.setView(deepView)
    hasSynced.current = true
  }, [deepView, propertyId, newsId])

  // User left the deep-linked view (header, back button…): leave the deep URL.
  useEffect(() => {
    if (!hasSynced.current || !deepView || leaving.current) return
    if (view === deepView) return

    leaving.current = true
    // Clear detail ids so a remount on "/" cannot re-open the detail view.
    const state = useAppStore.getState()
    if (deepView === 'news-detail') state.setCurrentNewsId(null)
    if (deepView === 'property-detail') state.setCurrentPropertyId(null)

    // replace avoids trapping the browser back button on the stuck detail URL
    router.replace('/')
  }, [deepView, view, router])

  // Safety: if we somehow land on "/" with a stale detail view + no deep props,
  // keep showing the requested list view (already handled by PUBLIC_VIEWS[view]).

  // When pathname is already "/", reset the leaving flag for future deep links.
  useEffect(() => {
    if (pathname === '/') {
      leaving.current = false
      hasSynced.current = false
    }
  }, [pathname])

  const Active = PUBLIC_VIEWS[view] ?? HomeView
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