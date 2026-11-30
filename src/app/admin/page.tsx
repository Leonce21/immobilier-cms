'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { useAuth } from '@/components/providers/providers'
import { AdminSidebar } from '@/components/admin/admin-sidebar'
import { Button } from '@/components/ui/button'
import { AdminDashboardView } from '@/views/admin/admin-dashboard-view'
import { AdminPropertiesView } from '@/views/admin/admin-properties-view'
import { AdminRequestsView } from '@/views/admin/admin-requests-view'
import { AdminNewsView } from '@/views/admin/admin-news-view'
import { AdminMessagesView } from '@/views/admin/admin-messages-view'
import { AdminSettingsView } from '@/views/admin/admin-settings-view'
import { AdminLoginView } from '@/views/admin/admin-login-view'
import { useAppStore, type View } from '@/store/app-store'
import { useTranslation } from '@/lib/i18n'
import { AdminCategoriesView } from '@/views/admin/admin-categories-view'
import { AdminTypesView } from '@/views/admin/admin-types-view'
import { AdminPriceRangesView } from '@/views/admin/admin-price-ranges-view'
import { AdminCitiesView } from '@/views/admin/admin-cities-view'

const ADMIN_VIEWS: Partial<Record<View, React.ComponentType>> = {
  'admin-dashboard': AdminDashboardView,
  'admin-properties': AdminPropertiesView,
  'admin-requests': AdminRequestsView,
  'admin-news': AdminNewsView,
  'admin-messages': AdminMessagesView,
  'admin-categories': AdminCategoriesView,
  'admin-types': AdminTypesView,
  'admin-cities': AdminCitiesView,
  'admin-price-ranges': AdminPriceRangesView,
  'admin-settings': AdminSettingsView,
}

export default function AdminPage() {
  const router = useRouter()
  const { t } = useTranslation()
  const { user, loading } = useAuth()
  const view = useAppStore((state) => state.view)
  const setView = useAppStore((state) => state.setView)

  useEffect(() => {
    if (!loading && user?.app_metadata?.role === 'ADMIN' && !ADMIN_VIEWS[view]) {
      setView('admin-dashboard')
    }
  }, [loading, setView, user, view])

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-5 w-5 animate-spin" />
      </main>
    )
  }

  if (!user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background">
        <AdminLoginView />
      </main>
    )
  }

  if (user.app_metadata?.role !== 'ADMIN') {
    return (
      <main className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-2xl font-bold">{t('Accès refusé')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('Cet espace est réservé à l’administration.')}
        </p>
        <Button className="mt-6" onClick={() => router.push('/')}>
          {t('Retour au site')}
        </Button>
      </main>
    )
  }

  const AdminView = ADMIN_VIEWS[view] ?? AdminDashboardView

  return (
    <main className="flex min-h-screen flex-col bg-background md:flex-row">
      <AdminSidebar />
      <div className="min-w-0 flex-1">
        <AdminView />
      </div>
    </main>
  )
}