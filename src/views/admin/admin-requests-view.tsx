'use client'

import { useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  AlertCircle,
  Building2,
  Copy,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { Badge } from '@/components/ui/badge'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useAppStore } from '@/store/app-store'
import { cn, formatDateTime, formatPrice } from '@/lib/utils'
import { copyText, getDialDigits } from '@/lib/contact'
import { fetchApiJson } from '@/lib/api'
import { REQUEST_STATUS_LABELS } from '@/lib/constants'
import { useTranslation } from '@/lib/i18n'

type RequestStatus = 'PENDING' | 'CONTACTED' | 'CLOSED'
type RequestFilter = RequestStatus | 'ALL'
type Translate = (text: string) => string
type Tr = (fr: string, en: string) => string

interface RequestProperty {
  id: string
  title: string
  city: string
  neighborhood: string
  price: number
  category: string
}

interface RequestItem {
  id: string
  name: string
  email: string
  phone: string
  message: string
  status: RequestStatus
  createdAt: string
  property: RequestProperty | null
}

interface StatusVariables {
  id: string
  status: RequestStatus
  showUndo?: boolean
  isUndo?: boolean
}

const REQUEST_FILTER_LABELS: Record<RequestFilter, string> = {
  ALL: 'Toutes',
  PENDING: 'Nouvelles',
  CONTACTED: 'Contactées',
  CLOSED: 'Clôturées',
}

const EMPTY_REQUESTS: RequestItem[] = []

const fetchRequests = () => fetchApiJson<RequestItem[]>('/api/requests')

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('')
}

function getRelativeTime(value: string, locale: 'fr' | 'en', t: Translate) {
  const timestamp = new Date(value).getTime()
  if (!Number.isFinite(timestamp)) return t('Date inconnue')

  const diff = (timestamp - Date.now()) / 1000
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31_536_000],
    ['month', 2_592_000],
    ['week', 604_800],
    ['day', 86_400],
    ['hour', 3_600],
    ['minute', 60],
    ['second', 1],
  ]
  const formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto', style: 'short' })
  const [unit, seconds] =
    units.find(([, size]) => Math.abs(diff) >= size) ?? units[units.length - 1]
  return formatter.format(Math.round(diff / seconds), unit)
}

function RequestStatusBadge({ status, t }: { status: RequestStatus; t: Translate }) {
  const colors: Record<RequestStatus, string> = {
    PENDING: 'border-transparent bg-amber-500/15 text-amber-800 dark:text-amber-300',
    CONTACTED: 'border-transparent bg-primary/10 text-primary',
    CLOSED: 'border-transparent bg-muted text-muted-foreground',
  }
  return <Badge className={colors[status]}>{t(REQUEST_STATUS_LABELS[status])}</Badge>
}

/** Visible phone + email, tap to copy */
function ContactInfo({ request, tr }: { request: RequestItem; tr: Tr }) {
  const copy = (value: string, label: string) =>
    void copyText(
      value,
      tr(`${label} copié`, `${label} copied`),
      tr('Copie impossible', 'Could not copy')
    )
  const base =
    'group inline-flex max-w-full items-center gap-2 rounded-lg px-2 py-1.5 -mx-2 text-left text-sm outline-none transition-colors hover:bg-muted focus-visible:ring-4 focus-visible:ring-primary/20'

  return (
    <div className="min-w-0 space-y-0.5">
      <button
        type="button"
        onClick={() => copy(request.phone, tr('Numéro', 'Number'))}
        className={base}
        title={tr('Copier le numéro', 'Copy number')}
      >
        <Phone className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate font-medium tabular-nums">{request.phone}</span>
        <Copy className="size-3.5 shrink-0 text-muted-foreground/60 group-hover:text-primary" />
      </button>
      <br />
      <button
        type="button"
        onClick={() => copy(request.email, tr('E-mail', 'Email'))}
        className={base}
        title={tr('Copier l’e-mail', 'Copy email')}
      >
        <Mail className="size-4 shrink-0 text-muted-foreground" />
        <span className="truncate">{request.email}</span>
        <Copy className="size-3.5 shrink-0 text-muted-foreground/60 group-hover:text-primary" />
      </button>
    </div>
  )
}

function ContactButtons({
  request,
  t,
  onContact,
}: {
  request: RequestItem
  t: Translate
  onContact: (request: RequestItem) => void
}) {
  const digits = getDialDigits(request.phone)
  const propertyTitle = request.property?.title ?? t('Demande générale')
  const greeting = t('Bonjour {name}, nous avons reçu votre demande concernant {property}.')
    .replace('{name}', () => request.name)
    .replace('{property}', () => propertyTitle)
  const mailto = `mailto:${request.email}?${new URLSearchParams({
    subject: `${t('Demande immobilière')} — ${propertyTitle}`,
    body: greeting,
  }).toString()}`
  const pill = cn(buttonVariants({ variant: 'outline', size: 'sm' }), 'h-9 rounded-full px-3.5')

  return (
    <div className="flex flex-wrap items-center gap-2">
      {digits ? (
        <>
          <a href={`tel:+${digits}`} onClick={() => onContact(request)} className={pill}>
            <Phone /> {t('Appeler')}
          </a>
          <a
            href={`https://wa.me/${digits}?text=${encodeURIComponent(greeting)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onContact(request)}
            className={pill}
          >
            <MessageCircle /> WhatsApp
          </a>
        </>
      ) : (
        <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
          {t('Numéro à vérifier')}
        </span>
      )}
      <a href={mailto} onClick={() => onContact(request)} className={pill}>
        <Mail /> {t('E-mail')}
      </a>
    </div>
  )
}

export function AdminRequestsView() {
  const { t, locale } = useTranslation()
  const tr: Tr = (fr, en) => (locale === 'fr' ? fr : en)
  const queryClient = useQueryClient()
  const { setView, setCurrentPropertyId } = useAppStore()
  const router = useRouter()
  const [filter, setFilter] = useState<RequestFilter>('ALL')
  const [search, setSearch] = useState('')
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null)

  const requestsQuery = useQuery<RequestItem[]>({
    queryKey: ['requests'],
    queryFn: fetchRequests,
  })
  const requests = requestsQuery.data ?? EMPTY_REQUESTS
  const counts: Record<RequestFilter, number> = {
    ALL: requests.length,
    PENDING: requests.filter((r) => r.status === 'PENDING').length,
    CONTACTED: requests.filter((r) => r.status === 'CONTACTED').length,
    CLOSED: requests.filter((r) => r.status === 'CLOSED').length,
  }

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale)
    return requests.filter((request) => {
      if (filter !== 'ALL' && request.status !== filter) return false
      if (!query) return true
      return [
        request.name,
        request.phone,
        request.email,
        request.property?.title ?? t('Demande générale'),
      ].some((value) => value.toLocaleLowerCase(locale).includes(query))
    })
  }, [filter, locale, requests, search, t])

  const selectedRequest = requests.find((r) => r.id === selectedRequestId) ?? null

  const statusMutation = useMutation<void, Error, StatusVariables, { previous?: RequestItem[] }>({
    mutationFn: async ({ id, status }) => {
      await fetchApiJson<unknown>(`/api/requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
    },
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ['requests'] })
      const previous = queryClient.getQueryData<RequestItem[]>(['requests'])
      queryClient.setQueryData<RequestItem[]>(['requests'], (current) =>
        current?.map((r) => (r.id === id ? { ...r, status } : r))
      )
      return { previous }
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(['requests'], context.previous)
      toast.error(t('Erreur lors de la mise à jour.'))
    },
    onSuccess: (_data, variables) => {
      void queryClient.invalidateQueries({ queryKey: ['requests'] })
      void queryClient.invalidateQueries({ queryKey: ['stats'] })
      if (variables.showUndo) {
        toast.success(t('Demande marquée comme contactée.'), {
          action: {
            label: t('Annuler'),
            onClick: () =>
              statusMutation.mutate({ id: variables.id, status: 'PENDING', isUndo: true }),
          },
        })
      } else if (variables.isUndo) {
        toast.success(t('Modification annulée.'))
      } else {
        toast.success(t('Statut mis à jour.'))
      }
    },
  })

  const openProperty = (propertyId: string) => {
    setSelectedRequestId(null)
    setCurrentPropertyId(propertyId)
    setView('property-detail')
    router.push('/')
  }

  // Using any contact action on a new request marks it as contacted (with undo)
  const markContacted = (request: RequestItem) => {
    if (request.status === 'PENDING' && statusMutation.variables?.id !== request.id) {
      statusMutation.mutate({ id: request.id, status: 'CONTACTED', showUndo: true })
    }
  }

  const isSaving = (id: string) =>
    statusMutation.isPending && statusMutation.variables?.id === id

  const emptyMessage = search.trim()
    ? t('Aucune demande ne correspond à la recherche.')
    : t(
        filter === 'ALL'
          ? 'Aucune demande pour le moment.'
          : filter === 'PENDING'
            ? 'Aucune nouvelle demande.'
            : filter === 'CONTACTED'
              ? 'Aucune demande contactée.'
              : 'Aucune demande clôturée.'
      )

  return (
    <div>
      <AdminTopbar
        title={t('Demandes')}
        subtitle={t('{count} demandes au total').replace('{count}', String(requests.length))}
      />
      <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="tablist"
            aria-label={t('Filtrer les demandes par statut')}
            className="inline-flex w-full gap-1 overflow-x-auto rounded-xl bg-secondary p-1 sm:w-fit"
          >
            {(Object.keys(REQUEST_FILTER_LABELS) as RequestFilter[]).map((status) => (
              <button
                key={status}
                type="button"
                role="tab"
                aria-selected={filter === status}
                onClick={() => setFilter(status)}
                className={cn(
                  'flex h-9 shrink-0 items-center gap-2 rounded-lg px-3.5 text-sm font-medium transition-all motion-reduce:transition-none',
                  filter === status
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {t(REQUEST_FILTER_LABELS[status])}
                <span
                  className={cn(
                    'rounded-full px-1.5 text-xs tabular-nums',
                    status === 'PENDING' && counts.PENDING > 0
                      ? 'bg-destructive text-white'
                      : 'text-muted-foreground'
                  )}
                >
                  {counts[status]}
                </span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('Rechercher par nom, téléphone ou bien...')}
              aria-label={t('Rechercher par nom, téléphone ou bien...')}
              className="pl-10"
            />
          </div>
        </div>

        {requestsQuery.isError && !requestsQuery.data ? (
          <div role="alert" className="rounded-2xl bg-card p-10 text-center ring-1 ring-destructive/20">
            <AlertCircle className="mx-auto size-6 text-destructive" />
            <p className="mt-3 text-sm text-muted-foreground">
              {t('Les demandes n’ont pas pu être chargées.')}
            </p>
            <Button
              className="mt-4 rounded-full"
              variant="outline"
              onClick={() => void requestsQuery.refetch()}
              disabled={requestsQuery.isFetching}
            >
              {requestsQuery.isFetching && <Loader2 className="animate-spin" />}
              {t('Réessayer')}
            </Button>
          </div>
        ) : requestsQuery.isLoading ? (
          <div aria-label={t('Chargement des demandes...')} className="space-y-3">
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className="h-40 animate-pulse rounded-2xl bg-card ring-1 ring-black/5" />
            ))}
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
            <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
              <Search className="size-5" />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">{emptyMessage}</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {filteredRequests.map((request) => (
              <li
                key={request.id}
                className="rounded-2xl bg-card p-4 shadow-sm ring-1 ring-black/5 dark:ring-white/10 sm:p-5"
              >
                <button
                  type="button"
                  onClick={() => setSelectedRequestId(request.id)}
                  className="flex w-full items-start gap-3 rounded-xl text-left outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
                >
                  <span className="relative flex size-11 shrink-0 items-center justify-center rounded-full bg-secondary text-sm font-semibold">
                    {getInitials(request.name)}
                    {request.status === 'PENDING' && (
                      <span
                        aria-label={t('Nouvelle demande')}
                        className="absolute -right-0.5 -top-0.5 size-3 rounded-full border-2 border-card bg-destructive"
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="text-[15px] font-semibold">{request.name}</span>
                      <RequestStatusBadge status={request.status} t={t} />
                      <time
                        dateTime={request.createdAt}
                        title={formatDateTime(request.createdAt, locale)}
                        className="text-xs text-muted-foreground"
                      >
                        {getRelativeTime(request.createdAt, locale, t)}
                      </time>
                    </span>
                    <span className="mt-2 block">
                      <span className="block text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        {t(request.property ? 'Bien concerné' : 'Demande générale')}
                      </span>
                      {request.property && (
                        <>
                          <span className="mt-0.5 block truncate text-sm font-semibold text-primary">
                            {request.property.title}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {[request.property.neighborhood, request.property.city]
                              .map((part) => part.trim())
                              .filter(Boolean)
                              .join(', ')}
                            {' · '}
                            {formatPrice(
                              request.property.price,
                              request.property.category === 'FOR_SALE',
                              locale
                            )}
                          </span>
                        </>
                      )}
                    </span>
                    <span className="mt-1 block line-clamp-2 text-sm text-muted-foreground">
                      {request.message}
                    </span>
                  </span>
                </button>

                <div className="mt-4 flex flex-col gap-3 border-t pt-4 lg:flex-row lg:items-center lg:justify-between">
                  <ContactInfo request={request} tr={tr} />
                  <ContactButtons request={request} t={t} onContact={markContacted} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Sheet
        open={selectedRequestId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedRequestId(null)
        }}
      >
        <SheetContent side="right" className="w-full overflow-y-auto p-0 sm:max-w-lg">
          {selectedRequest && (
            <>
              <SheetHeader className="border-b px-6 py-5 pr-14">
                <div className="flex items-center gap-3">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-secondary font-semibold">
                    {getInitials(selectedRequest.name)}
                  </span>
                  <div className="min-w-0">
                    <SheetTitle className="truncate text-lg">{selectedRequest.name}</SheetTitle>
                    <SheetDescription>
                      {t('Reçue le')} {formatDateTime(selectedRequest.createdAt, locale)}
                    </SheetDescription>
                  </div>
                </div>
              </SheetHeader>

              <div className="space-y-6 p-6">
                <section className="space-y-3 rounded-2xl bg-secondary/60 p-4">
                  <h3 className="text-sm font-semibold">
                    {tr('Contacter le demandeur', 'Contact the requester')}
                  </h3>
                  <ContactInfo request={selectedRequest} tr={tr} />
                  <ContactButtons
                    request={selectedRequest}
                    t={t}
                    onContact={markContacted}
                  />
                </section>

                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">{t('Message')}</h3>
                  <p className="whitespace-pre-wrap rounded-2xl bg-secondary px-4 py-3 text-[15px] leading-6">
                    {selectedRequest.message}
                  </p>
                </section>

                {selectedRequest.property && (
                  <section className="space-y-2">
                    <h3 className="text-sm font-semibold">{t('Bien')}</h3>
                    <div className="rounded-2xl border bg-card p-4">
                      <div className="flex items-start gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                          <Building2 className="size-5" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{selectedRequest.property.title}</p>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {[selectedRequest.property.neighborhood, selectedRequest.property.city]
                              .map((part) => part.trim())
                              .filter(Boolean)
                              .join(', ')}
                          </p>
                          <p className="mt-2 text-sm font-semibold text-primary">
                            {formatPrice(
                              selectedRequest.property.price,
                              selectedRequest.property.category === 'FOR_SALE',
                              locale
                            )}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="link"
                        size="sm"
                        className="mt-2 px-0"
                        onClick={() => openProperty(selectedRequest.property!.id)}
                      >
                        {t('Voir l’annonce')}
                        <ExternalLink />
                      </Button>
                    </div>
                  </section>
                )}

                <section className="space-y-2">
                  <h3 className="text-sm font-semibold">{t('Statut')}</h3>
                  <div className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1">
                    {(Object.keys(REQUEST_STATUS_LABELS) as RequestStatus[]).map((status) => {
                      const saving = isSaving(selectedRequest.id)
                      const current = selectedRequest.status === status
                      return (
                        <button
                          key={status}
                          type="button"
                          disabled={saving || current}
                          onClick={() =>
                            statusMutation.mutate({
                              id: selectedRequest.id,
                              status,
                              showUndo:
                                selectedRequest.status === 'PENDING' && status === 'CONTACTED',
                            })
                          }
                          className={cn(
                            'flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-[13px] font-medium transition-all disabled:cursor-default',
                            current
                              ? 'bg-card text-foreground shadow-sm'
                              : 'text-muted-foreground hover:text-foreground'
                          )}
                        >
                          {saving && statusMutation.variables?.status === status && (
                            <Loader2 className="size-3.5 animate-spin" />
                          )}
                          {t(REQUEST_STATUS_LABELS[status])}
                        </button>
                      )
                    })}
                  </div>
                </section>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  )
}