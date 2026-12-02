// src/views/admin/admin-dashboard-view.tsx
'use client'

import { useQuery } from '@tanstack/react-query'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Inbox,
  Newspaper,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { enUS, fr } from 'date-fns/locale'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { StatsCard } from '@/components/admin/stats-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { REQUEST_STATUS_LABELS } from '@/lib/constants'
import { fetchApiJson } from '@/lib/api'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/lib/utils'
import { useAuth } from '@/components/providers/providers'
import { useAppStore, type Locale, type View } from '@/store/app-store'

interface Stats {
  properties: number
  requests: number
  pendingRequests: number
  news: number
}

interface RequestItem {
  id: string
  name: string
  email: string
  phone: string
  message: string
  status: string
  createdAt: string
  property?: { title: string; id: string } | null
}

async function fetchStats() {
  return fetchApiJson<Stats>('/api/stats')
}

async function fetchRequests() {
  return fetchApiJson<RequestItem[]>('/api/requests')
}

function getInitials(name: string, locale: Locale) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) =>
        part[0]?.toLocaleUpperCase(locale === 'fr' ? 'fr-FR' : 'en-US')
      )
      .join('') || '·'
  )
}

function getRelativeTime(date: string, locale: Locale) {
  const parsedDate = new Date(date)
  if (Number.isNaN(parsedDate.getTime())) return null
  return formatDistanceToNow(parsedDate, {
    addSuffix: true,
    locale: locale === 'fr' ? fr : enUS,
  })
}

function requestStatusClass(status: string) {
  if (status === 'PENDING') {
    return 'border-transparent bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200'
  }
  if (status === 'CONTACTED') {
    return 'border-transparent bg-primary/10 text-primary dark:bg-primary/20'
  }
  return 'border-transparent bg-muted text-muted-foreground'
}

function RequestStatusBadge({
  status,
  t,
}: {
  status: string
  t: (text: string) => string
}) {
  const label = REQUEST_STATUS_LABELS[status] ?? 'Statut inconnu'
  return <Badge className={requestStatusClass(status)}>{t(label)}</Badge>
}

function LoadingRows() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="flex items-center gap-3 rounded-xl border p-3">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1 space-y-2">
            <Skeleton className="h-4 w-2/5" />
            <Skeleton className="h-3 w-3/5" />
          </div>
          <Skeleton className="h-10 w-20 shrink-0 rounded-xl" />
        </div>
      ))}
    </div>
  )
}

function ErrorState({
  message,
  retryLabel,
  onRetry,
}: {
  message: string
  retryLabel: string
  onRetry: () => void
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-sm text-destructive">{message}</p>
      <Button type="button" variant="outline" onClick={onRetry} className="h-10 rounded-xl">
        {retryLabel}
      </Button>
    </div>
  )
}

export function AdminDashboardView() {
  const { t, locale } = useTranslation()
  const { user } = useAuth()
  const setView = useAppStore((state) => state.setView)

  const statsQ = useQuery<Stats>({
    queryKey: ['stats'],
    queryFn: fetchStats,
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })
  const reqQ = useQuery<RequestItem[]>({
    queryKey: ['requests'],
    queryFn: fetchRequests,
  })

  const requests = reqQ.data ?? []
  const pendingRequests = requests.filter((r) => r.status === 'PENDING')
  const recent = requests.slice(0, 5)
  const pendingRequestCount = statsQ.data?.pendingRequests ?? pendingRequests.length

  const goTo = (view: View) => () => setView(view)
  const fullDate = (date: string) => formatDateTime(date, locale)
  const relativeTime = (date: string) =>
    getRelativeTime(date, locale) ?? t('Date inconnue')

  const userName =
    user?.user_metadata?.name?.trim() ||
    user?.email?.split('@')[0] ||
    t('Administrateur')
  const hour = new Date().getHours()
  const greeting = hour < 18 ? t('Bonjour') : t('Bonsoir')
  const rawDate = new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
  const todayLabel = rawDate.charAt(0).toUpperCase() + rawDate.slice(1)

  const noPendingItems =
    !reqQ.isLoading && !reqQ.isError && pendingRequests.length === 0

  return (
    <div>
      <AdminTopbar
        title="Tableau de bord"
        subtitle="Vue d'ensemble de l'activité immobilière"
      />

      <div className="mx-auto max-w-7xl space-y-8 px-4 py-6 md:px-8">
        {statsQ.isError && (
          <ErrorState
            message={t('Impossible de charger les statistiques.')}
            retryLabel={t('Réessayer')}
            onRetry={() => void statsQ.refetch()}
          />
        )}

        {/* Greeting band */}
        <section className="relative overflow-hidden rounded-3xl bg-card p-6 shadow-sm ring-1 ring-black/5 dark:ring-white/10 sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 -top-24 size-64 rounded-full bg-primary/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-28 left-1/3 size-56 rounded-full bg-amber-400/10 blur-3xl"
          />
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">
                {todayLabel}
              </p>
              <h2 className="mt-2 font-display text-2xl tracking-tight sm:text-3xl">
                {greeting}, {userName}
              </h2>
              <p className="mt-2 text-sm text-muted-foreground">
                {t('Voici l’activité de votre agence aujourd’hui.')}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                className="rounded-full"
                onClick={goTo('admin-requests')}
              >
                <Inbox className="size-4" />
                {t('Demandes')}
              </Button>
            </div>
          </div>
        </section>

        {/* KPIs */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <StatsCard
            label={t('Biens')}
            value={statsQ.data?.properties ?? '—'}
            hint={t('Total biens immobiliers')}
            icon={Building2}
            loading={statsQ.isLoading}
            onClick={goTo('admin-properties')}
            iconClassName="bg-gradient-to-br from-blue-500 to-blue-700 text-white"
          />
          <StatsCard
            label={t('Demandes')}
            value={statsQ.data?.requests ?? '—'}
            hint={t('{count} en attente').replace(
              '{count}',
              String(pendingRequestCount)
            )}
            icon={Inbox}
            loading={statsQ.isLoading}
            onClick={goTo('admin-requests')}
            iconClassName="bg-gradient-to-br from-amber-400 to-orange-500 text-white"
          />
          <StatsCard
            label={t('Articles')}
            value={statsQ.data?.news ?? '—'}
            hint={t('Total actualités')}
            icon={Newspaper}
            loading={statsQ.isLoading}
            onClick={goTo('admin-news')}
            iconClassName="bg-gradient-to-br from-violet-500 to-purple-700 text-white"
          />
        </div>

        {/* To process */}
        <section aria-labelledby="dashboard-todo-title" className="space-y-4">
          <h2
            id="dashboard-todo-title"
            className="text-lg font-semibold tracking-tight"
          >
            {t('À traiter')}
          </h2>
          {noPendingItems ? (
            <Card className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl border-0 p-6 text-center shadow-sm ring-1 ring-black/5 dark:ring-white/10">
              <CheckCircle2 className="size-7 text-primary" aria-hidden="true" />
              <p className="font-medium">{t('Tout est à jour')}</p>
            </Card>
          ) : reqQ.isLoading ? (
            <Card className="space-y-4 rounded-2xl border-0 p-5 shadow-sm ring-1 ring-black/5 dark:ring-white/10">
              <Skeleton className="h-5 w-40" />
              <LoadingRows />
            </Card>
          ) : (
            <Card className="space-y-4 rounded-2xl border-0 p-5 shadow-sm ring-1 ring-black/5 dark:ring-white/10">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex size-8 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-300">
                    <Inbox className="size-4" />
                  </span>
                  <h3 className="font-semibold">{t('Demandes en attente')}</h3>
                </div>
                <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-amber-900 dark:text-amber-200">
                  {pendingRequestCount}
                </span>
              </div>
              {reqQ.isError && !reqQ.data ? (
                <ErrorState
                  message={t('Impossible de charger les demandes.')}
                  retryLabel={t('Réessayer')}
                  onRetry={() => void reqQ.refetch()}
                />
              ) : pendingRequests.length === 0 ? (
                <p className="py-2 text-sm text-muted-foreground">
                  {t('Aucune demande en attente.')}
                </p>
              ) : (
                <ul className="space-y-2">
                  {pendingRequests.slice(0, 3).map((request) => (
                    <li
                      key={request.id}
                      className="flex min-w-0 items-center gap-3 rounded-xl border p-3 transition-colors hover:border-primary/40 hover:bg-muted/40 motion-reduce:transition-none"
                    >
                      <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                        {getInitials(request.name, locale)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium">
                          {request.name}
                        </div>
                        <div className="truncate text-xs text-muted-foreground">
                          {request.property?.title ?? t('Demande générale')}
                        </div>
                        <time
                          dateTime={request.createdAt}
                          title={fullDate(request.createdAt)}
                          className="mt-1 block text-[11px] text-muted-foreground"
                        >
                          {relativeTime(request.createdAt)}
                        </time>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={goTo('admin-requests')}
                        className="h-10 shrink-0 rounded-xl px-3"
                      >
                        {t('Ouvrir')}
                        <ArrowRight className="size-4" aria-hidden="true" />
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          )}
        </section>

        {/* Recent requests — timeline */}
        <section aria-labelledby="dashboard-recent-title" className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2
              id="dashboard-recent-title"
              className="text-lg font-semibold tracking-tight"
            >
              {t('Demandes récentes')}
            </h2>
            <Button
              type="button"
              variant="ghost"
              onClick={goTo('admin-requests')}
              className="h-10 rounded-xl text-primary"
            >
              {t('Tout voir')}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Button>
          </div>
          {reqQ.isLoading ? (
            <Card className="space-y-3 rounded-2xl border-0 p-4 shadow-sm ring-1 ring-black/5 dark:ring-white/10">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 border-b pb-3 last:border-0 last:pb-0"
                >
                  <Skeleton className="size-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
              ))}
            </Card>
          ) : reqQ.isError && !reqQ.data ? (
            <ErrorState
              message={t('Impossible de charger les demandes récentes.')}
              retryLabel={t('Réessayer')}
              onRetry={() => void reqQ.refetch()}
            />
          ) : recent.length === 0 ? (
            <Card className="flex flex-col items-center gap-3 rounded-2xl border-0 p-8 text-center shadow-sm ring-1 ring-black/5 dark:ring-white/10">
              <Inbox
                className="size-8 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="text-sm text-muted-foreground">
                {t('Aucune demande pour le moment.')}
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={goTo('admin-requests')}
                className="h-10 rounded-xl"
              >
                {t('Tout voir')}
              </Button>
            </Card>
          ) : (
            <ol className="relative space-y-4 before:absolute before:bottom-5 before:left-[19px] before:top-5 before:w-px before:bg-border">
              {recent.map((request) => (
                <li key={request.id} className="relative flex gap-4">
                  <span className="relative z-10 flex size-10 shrink-0 items-center justify-center rounded-full bg-card text-xs font-semibold text-primary ring-1 ring-border">
                    {getInitials(request.name, locale)}
                  </span>
                  <div className="min-w-0 flex-1 rounded-2xl border bg-card p-4 shadow-sm transition-colors hover:border-primary/40 motion-reduce:transition-none">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-sm font-medium">
                        {request.name}
                      </span>
                      <RequestStatusBadge status={request.status} t={t} />
                      <time
                        dateTime={request.createdAt}
                        title={fullDate(request.createdAt)}
                        className="ml-auto shrink-0 text-xs text-muted-foreground"
                      >
                        {relativeTime(request.createdAt)}
                      </time>
                    </div>
                    <p className="mt-1 truncate text-xs text-muted-foreground">
                      {request.property?.title ?? t('Demande générale')}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </div>
  )
}