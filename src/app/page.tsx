'use client'

import { Suspense } from 'react'
import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { useAppStore } from '@/store/app-store'
import { SiteHeader } from '@/components/site/site-header'
import { SiteFooter } from '@/components/site/site-footer'
import { PublicPageSkeleton } from '@/components/site/content-skeletons'
import { PropertyDetailSkeleton } from '@/components/site/content-skeletons'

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

export default function Page() {
  const view = useAppStore((s) => s.view)

  const PublicComp = PUBLIC_VIEWS[view] || HomeView

  const fade = {
    initial: { opacity: 0, y: 8 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
    transition: { duration: 0.25, ease: 'easeOut' as const },
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex min-h-screen flex-col bg-background">
        <SiteHeader />
        <main className="flex flex-1 flex-col">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              {...fade}
              className="flex flex-1 flex-col"
            >
              <Suspense
                fallback={
                  view === 'property-detail' ? (
                    <PropertyDetailSkeleton />
                  ) : (
                    <PublicPageSkeleton />
                  )
                }
              >
                <PublicComp />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </main>
        <SiteFooter />
      </div>
    </MotionConfig>
  )
}