'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Inbox,
  Loader2,
  Mail,
  Newspaper,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { enUS, fr } from 'date-fns/locale'
import { toast } from 'sonner'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { StatsCard } from '@/components/admin/stats-card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { REQUEST_STATUS_LABELS, MESSAGE_STATUS_LABELS } from '@/lib/constants'
import { fetchApiJson } from '@/lib/api'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/lib/utils'
import { useAppStore, type Locale, type View } from '@/store/app-store'

interface Stats {
  properties: number
  requests: number
  pendingRequests: number
  news: number
  messages: number
  unreadMessages: number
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

interface MessageItem {
  id: string
  name: string
  email: string
  subject: string
  message: string
  readAt: string | null
  createdAt: string
}

interface MarkReadContext {
  previousMessages: MessageItem[] | undefined
  previousStats: Stats | undefined
}

async function fetchStats() {
  return fetchApiJson<Stats>('/api/stats')
}

async function fetchRequests() {
  return fetchApiJson<RequestItem[]>('/api/requests')
}

async function fetchMessages() {
  return fetchApiJson<MessageItem[]>('/api/messages')
}

function getInitials(name: string, locale: Locale) {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase(locale === 'fr' ? 'fr-FR' : 'en-US'))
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
  if (status === 'CLOSED') {
    return 'border-transparent bg-muted text-muted-foreground'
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
        <div
          key={index}
          className="flex items-center gap-3 rounded-xl border p-3"
        >
          <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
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
      <Button
        type="button"
        variant="outline"
        onClick={onRetry}
        className="h-10 rounded-xl"
      >
        {retryLabel}
      </Button>
    </div>
  )
}

export function AdminDashboardView() {
  const { t, locale } = useTranslation()
  const setView = useAppStore((state) => state.setView)
  const queryClient = useQueryClient()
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
  const messagesQ = useQuery<MessageItem[]>({
    queryKey: ['messages'],
    queryFn: fetchMessages,
  })

  const requests = reqQ.data ?? []
  const pendingRequests = requests.filter(
    (request) => request.status === 'PENDING'
  )
  const recent = requests.slice(0, 5)
  const messages = messagesQ.data ?? []
  const unreadMessages = messages.filter((message) => message.readAt === null)
  const pendingRequestCount =
    statsQ.data?.pendingRequests ?? pendingRequests.length
  const unreadMessageCount =
    statsQ.data?.unreadMessages ?? unreadMessages.length

  const markMessageRead = useMutation<
    MessageItem,
    Error,
    string,
    MarkReadContext
  >({
    mutationFn: (id) =>
      fetchApiJson<MessageItem>(`/api/messages/${id}`, { method: 'PATCH' }),
    onMutate: async (id) => {
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ['messages'] }),
        queryClient.cancelQueries({ queryKey: ['stats'] }),
      ])
      const previousMessages =
        queryClient.getQueryData<MessageItem[]>(['messages'])
      const previousStats = queryClient.getQueryData<Stats>(['stats'])
      const wasUnread =
        previousMessages?.some(
          (message) => message.id === id && message.readAt === null
        ) ?? false

      queryClient.setQueryData<MessageItem[]>(['messages'], (current) =>
        current?.map((message) =>
          message.id === id
            ? { ...message, readAt: new Date().toISOString() }
            : message
        )
      )
      queryClient.setQueryData<Stats>(['stats'], (current) =>
        current && wasUnread
          ? {
              ...current,
              unreadMessages: Math.max(0, current.unreadMessages - 1),
            }
          : current
      )

      return { previousMessages, previousStats }
    },
    onError: (error, _id, context) => {
      if (context?.previousMessages !== undefined) {
        queryClient.setQueryData(['messages'], context.previousMessages)
      }
      if (context?.previousStats !== undefined) {
        queryClient.setQueryData(['stats'], context.previousStats)
      }
      toast.error(
        error instanceof Error
          ? t(error.message)
          : t('Une erreur est survenue.')
      )
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages'] })
      void queryClient.invalidateQueries({ queryKey: ['stats'] })
      toast.success(t('Message marqué comme lu.'))
      setView('admin-messages')
    },
  })

  const goTo = (view: View) => () => setView(view)
  const fullDate = (date: string) => formatDateTime(date, locale)
  const relativeTime = (date: string) =>
    getRelativeTime(date, locale) ?? t('Date inconnue')

  const noPendingItems =
    !reqQ.isLoading &&
    !messagesQ.isLoading &&
    !reqQ.isError &&
    !messagesQ.isError &&
    pendingRequests.length === 0 &&
    unreadMessages.length === 0

  return (
    <div>
      <AdminTopbar
        title="Tableau de bord"
        subtitle="Vue d'ensemble de l'activité immobilière"
      />
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 md:px-8">
        {statsQ.isError && (
          <ErrorState
            message={t('Impossible de charger les statistiques.')}
            retryLabel={t('Réessayer')}
            onRetry={() => void statsQ.refetch()}
          />
        )}

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatsCard
            label={t('Biens')}
            value={statsQ.data?.properties ?? '—'}
            hint={t('Total biens immobiliers')}
            icon={Building2}
            loading={statsQ.isLoading}
            onClick={goTo('admin-properties')}
            iconClassName="bg-primary/10 text-primary"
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
            iconClassName="bg-amber-500/15 text-amber-800 dark:text-amber-300"
          />
          <StatsCard
            label={t('Articles')}
            value={statsQ.data?.news ?? '—'}
            hint={t('Total actualités')}
            icon={Newspaper}
            loading={statsQ.isLoading}
            onClick={goTo('admin-news')}
            iconClassName="bg-secondary text-secondary-foreground"
          />
          <StatsCard
            label={t('Messages')}
            value={statsQ.data?.messages ?? '—'}
            hint={t('{count} non lus').replace(
              '{count}',
              String(unreadMessageCount)
            )}
            icon={Mail}
            loading={statsQ.isLoading}
            onClick={goTo('admin-messages')}
            iconClassName="bg-emerald-500/10 text-emerald-800 dark:text-emerald-300"
          />
        </div>

        <section aria-labelledby="dashboard-todo-title" className="space-y-3">
          <h2
            id="dashboard-todo-title"
            className="text-lg font-semibold tracking-tight"
          >
            {t('À traiter')}
          </h2>

          {noPendingItems ? (
            <Card className="flex min-h-36 flex-col items-center justify-center gap-2 rounded-2xl p-6 text-center shadow-sm">
              <CheckCircle2 className="h-7 w-7 text-primary" aria-hidden="true" />
              <p className="font-medium">{t('Tout est à jour')}</p>
            </Card>
          ) : reqQ.isLoading || messagesQ.isLoading ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="space-y-4 rounded-2xl p-5 shadow-sm">
                <Skeleton className="h-5 w-40" />
                <LoadingRows />
              </Card>
              <Card className="space-y-4 rounded-2xl p-5 shadow-sm">
                <Skeleton className="h-5 w-36" />
                <LoadingRows />
              </Card>
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <Card className="h-full rounded-2xl p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{t('Demandes en attente')}</h3>
                  <span className="rounded-full bg-amber-500/15 px-2.5 py-1 text-xs font-semibold text-amber-900 dark:text-amber-200">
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
                        className="flex min-w-0 items-center gap-3 rounded-xl border p-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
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
                          <ArrowRight className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>

              <Card className="h-full rounded-2xl p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <h3 className="font-semibold">{t('Messages non lus')}</h3>
                  <span className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
                    {unreadMessageCount}
                  </span>
                </div>
                {messagesQ.isError && !messagesQ.data ? (
                  <ErrorState
                    message={t('Impossible de charger les messages.')}
                    retryLabel={t('Réessayer')}
                    onRetry={() => void messagesQ.refetch()}
                  />
                ) : unreadMessages.length === 0 ? (
                  <p className="py-2 text-sm text-muted-foreground">
                    {t('Aucun message non lu.')}
                  </p>
                ) : (
                  <ul className="space-y-2">
                    {unreadMessages.slice(0, 3).map((message) => (
                      <li
                        key={message.id}
                        className="flex min-w-0 items-center gap-3 rounded-xl border p-3"
                      >
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-500/10 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                          {getInitials(message.name, locale)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 items-center gap-2">
                            <span className="truncate text-sm font-medium">
                              {message.name}
                            </span>
                            <Badge className="shrink-0 border-transparent bg-primary/10 text-primary">
                              {t(MESSAGE_STATUS_LABELS.unread)}
                            </Badge>
                          </div>
                          <div className="truncate text-xs text-muted-foreground">
                            {message.subject}
                          </div>
                          <time
                            dateTime={message.createdAt}
                            title={fullDate(message.createdAt)}
                            className="mt-1 block text-[11px] text-muted-foreground"
                          >
                            {relativeTime(message.createdAt)}
                          </time>
                        </div>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={markMessageRead.isPending}
                          onClick={() => markMessageRead.mutate(message.id)}
                          className="h-10 shrink-0 rounded-xl px-3"
                        >
                          {markMessageRead.isPending &&
                          markMessageRead.variables === message.id ? (
                            <Loader2
                              className="h-4 w-4 animate-spin"
                              aria-hidden="true"
                            />
                          ) : (
                            <>
                              {t('Ouvrir')}
                              <ArrowRight
                                className="h-4 w-4"
                                aria-hidden="true"
                              />
                            </>
                          )}
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </div>
          )}
        </section>

        <section aria-labelledby="dashboard-recent-title" className="space-y-3">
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
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>

          {reqQ.isLoading ? (
            <Card className="space-y-3 rounded-2xl p-4 shadow-sm">
              {Array.from({ length: 5 }, (_, index) => (
                <div
                  key={index}
                  className="flex items-center gap-3 border-b pb-3 last:border-0 last:pb-0"
                >
                  <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="hidden h-3 w-16 sm:block" />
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
            <Card className="flex flex-col items-center gap-3 rounded-2xl p-8 text-center shadow-sm">
              <Inbox className="h-8 w-8 text-muted-foreground" aria-hidden="true" />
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
            <Card className="rounded-2xl p-4 shadow-sm">
              <ul className="divide-y">
                {recent.map((request) => (
                  <li
                    key={request.id}
                    className="flex min-w-0 items-center gap-3 py-3 first:pt-0 last:pb-0"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                      {getInitials(request.name, locale)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium">
                          {request.name}
                        </span>
                        <RequestStatusBadge status={request.status} t={t} />
                      </div>
                      <p className="truncate text-xs text-muted-foreground">
                        {request.property?.title ?? t('Demande générale')}
                      </p>
                    </div>
                    <time
                      dateTime={request.createdAt}
                      title={fullDate(request.createdAt)}
                      className="shrink-0 text-xs text-muted-foreground"
                    >
                      {relativeTime(request.createdAt)}
                    </time>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </section>
      </div>
    </div>
  )
}
