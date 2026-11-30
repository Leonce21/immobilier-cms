'use client'

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowUp,
  ChevronLeft,
  Loader2,
  Mail,
  MessageCircle,
  Phone,
  Search,
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'
import { enUS, fr } from 'date-fns/locale'
import { toast } from 'sonner'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { Sheet, SheetContent, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { fetchApiJson } from '@/lib/api'
import { getDialDigits } from '@/lib/contact'
import { useTranslation } from '@/lib/i18n'
import { cn, formatDateTime } from '@/lib/utils'
import { useAppStore, type Locale } from '@/store/app-store'

type MessageFilter = 'ALL' | 'NEW' | 'REPLIED'
type Translate = (text: string) => string
type Tr = (fr: string, en: string) => string

interface MessageItem {
  id: string
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  readAt: string | null
  repliedAt: string | null
  replyBody: string | null
  createdAt: string
}

interface ReplySettings {
  contactName: string
  contactEmail: string
  resendFrom: string
  resendApiKeyConfigured: boolean
}

interface SendVariables {
  id: string
  subject: string
  body: string
}

const DESKTOP_QUERY = '(min-width: 1024px)'

function useIsDesktop() {
  return useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(DESKTOP_QUERY)
      media.addEventListener('change', onChange)
      return () => media.removeEventListener('change', onChange)
    },
    () => window.matchMedia(DESKTOP_QUERY).matches,
    () => false
  )
}

const fetchMessages = () => fetchApiJson<MessageItem[]>('/api/messages')
const fetchReplySettings = () => fetchApiJson<ReplySettings>('/api/settings')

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

function relativeTime(date: string, locale: Locale) {
  const parsed = new Date(date)
  if (Number.isNaN(parsed.getTime())) return ''
  return formatDistanceToNow(parsed, {
    addSuffix: true,
    locale: locale === 'fr' ? fr : enUS,
  })
}

function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

function Avatar({ name, locale, className }: { name: string; locale: Locale; className?: string }) {
  return (
    <span
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full bg-gradient-to-b from-[#a1a1a6] to-[#7c7c80] font-semibold text-white',
        className
      )}
    >
      {getInitials(name, locale)}
    </span>
  )
}

interface ThreadPanelProps {
  message: MessageItem
  locale: Locale
  t: Translate
  tr: Tr
  resendReady: boolean
  settingsLoading: boolean
  sending: boolean
  onSend: (variables: SendVariables, onDone: () => void) => void
  onBack?: () => void
  onOpenSettings: () => void
}

function ThreadPanel({
  message,
  locale,
  t,
  tr,
  resendReady,
  settingsLoading,
  sending,
  onSend,
  onBack,
  onOpenSettings,
}: ThreadPanelProps) {
  const [draft, setDraft] = useState('')
  const endRef = useRef<HTMLDivElement>(null)
  const canMail = isValidEmail(message.email)
  const digits = getDialDigits(message.phone)
  const firstName = message.name.trim().split(/\s+/)[0] ?? ''
  const subject = `${t('Re:')} ${message.subject}`.slice(0, 200)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [message.id, message.repliedAt])

  const templates = [
    tr(
      `Bonjour ${firstName}, merci pour votre message. Nous revenons vers vous très vite.`,
      `Hello ${firstName}, thank you for your message. We will get back to you shortly.`
    ),
    tr(
      `Bonjour ${firstName}, pouvons-nous vous appeler pour en discuter ?`,
      `Hello ${firstName}, may we call you to discuss this?`
    ),
  ]

  const send = () => {
    const body = draft.trim()
    if (!body || !resendReady || sending || !canMail) return
    onSend({ id: message.id, subject, body }, () => setDraft(''))
  }

  const mailtoHref = `mailto:${message.email}?subject=${encodeURIComponent(
    subject
  )}&body=${encodeURIComponent(draft)}`
  const iconButton =
    'flex size-9 items-center justify-center rounded-full bg-secondary text-primary transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20'

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex shrink-0 items-center gap-3 border-b bg-card/80 px-3 py-3 backdrop-blur-xl sm:px-5">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={tr('Retour', 'Back')}
            className="flex size-9 items-center justify-center rounded-full text-primary hover:bg-muted lg:hidden"
          >
            <ChevronLeft className="size-6" />
          </button>
        )}
        <Avatar name={message.name} locale={locale} className="size-10 text-sm" />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-semibold leading-tight">
            {message.name}
          </h2>
          <p className="truncate text-xs text-muted-foreground">
            {[message.email, message.phone].filter(Boolean).join(' · ')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {digits && (
            <>
              <a href={`tel:+${digits}`} className={iconButton} aria-label={t('Appeler')} title={t('Appeler')}>
                <Phone className="size-4" />
              </a>
              <a
                href={`https://wa.me/${digits}`}
                target="_blank"
                rel="noopener noreferrer"
                className={iconButton}
                aria-label="WhatsApp"
                title="WhatsApp"
              >
                <MessageCircle className="size-4" />
              </a>
            </>
          )}
          {canMail && (
            <a href={`mailto:${message.email}`} className={iconButton} aria-label={t('E-mail')} title={t('E-mail')}>
              <Mail className="size-4" />
            </a>
          )}
        </div>
      </header>

      <div className="scroll-soft min-h-0 flex-1 space-y-4 overflow-y-auto bg-background px-4 py-6 sm:px-6">
        <p className="text-center text-xs text-muted-foreground">
          {formatDateTime(message.createdAt, locale)}
        </p>

        <div className="flex flex-col items-start gap-1">
          <p className="max-w-[85%] px-1 text-xs font-semibold text-muted-foreground">
            {message.subject}
          </p>
          <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-[20px] rounded-bl-md bg-secondary px-4 py-2.5 text-[15px] leading-6 text-foreground">
            {message.message}
          </div>
        </div>

        {message.repliedAt && message.replyBody && (
          <div className="flex flex-col items-end gap-1">
            <div className="max-w-[85%] whitespace-pre-wrap break-words rounded-[20px] rounded-br-md bg-primary px-4 py-2.5 text-[15px] leading-6 text-primary-foreground">
              {message.replyBody}
            </div>
            <p className="px-1 text-[11px] text-muted-foreground">
              {tr('Envoyé', 'Delivered')} · {formatDateTime(message.repliedAt, locale)}
            </p>
          </div>
        )}
        <div ref={endRef} />
      </div>

      <footer className="shrink-0 space-y-2 border-t bg-card/80 p-3 backdrop-blur-xl sm:px-5">
        {!settingsLoading && !resendReady && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-900 dark:text-amber-200"
          >
            <span>{t('Resend n’est pas configuré.')}</span>
            <span className="flex items-center gap-3 font-medium">
              <button type="button" onClick={onOpenSettings} className="hover:underline">
                {t('Configurer Resend dans les paramètres.')}
              </button>
              {canMail && (
                <a href={mailtoHref} className="hover:underline">
                  {t('Ouvrir dans ma messagerie')}
                </a>
              )}
            </span>
          </div>
        )}

        {!message.repliedAt && draft === '' && canMail && (
          <div className="flex gap-2 overflow-x-auto pb-0.5">
            {templates.map((template) => (
              <button
                key={template}
                type="button"
                onClick={() => setDraft(template)}
                className="shrink-0 rounded-full border bg-card px-3 py-1.5 text-xs text-foreground/80 transition-colors hover:bg-muted"
              >
                {template.length > 44 ? `${template.slice(0, 44)}…` : template}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2 rounded-[22px] border border-input bg-card py-1.5 pl-4 pr-1.5 transition-shadow focus-within:border-primary/60 focus-within:ring-4 focus-within:ring-primary/15">
          <textarea
            rows={1}
            value={draft}
            maxLength={5000}
            disabled={!canMail}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (
                event.key === 'Enter' &&
                !event.shiftKey &&
                !event.nativeEvent.isComposing
              ) {
                event.preventDefault()
                send()
              }
            }}
            aria-label={t('Votre réponse')}
            placeholder={
              canMail
                ? tr(`Répondre à ${firstName}…`, `Reply to ${firstName}…`)
                : t('Adresse e-mail indisponible')
            }
            className="max-h-40 min-h-9 flex-1 resize-none bg-transparent py-1.5 text-[15px] outline-none [field-sizing:content] placeholder:text-muted-foreground"
          />
          <button
            type="button"
            onClick={send}
            disabled={!draft.trim() || !resendReady || sending || !canMail}
            aria-label={t('Envoyer')}
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground transition-colors disabled:bg-muted disabled:text-muted-foreground/60"
          >
            {sending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <ArrowUp className="size-5" strokeWidth={2.5} />
            )}
          </button>
        </div>
        <p className="hidden px-2 text-[11px] text-muted-foreground sm:block">
          {tr(
            'Entrée pour envoyer · Maj + Entrée pour un retour à la ligne',
            'Enter to send · Shift + Enter for a new line'
          )}
        </p>
      </footer>
    </div>
  )
}

export function AdminMessagesView() {
  const { t, locale } = useTranslation()
  const tr: Tr = (frText, enText) => (locale === 'fr' ? frText : enText)
  const queryClient = useQueryClient()
  const setView = useAppStore((state) => state.setView)
  const isDesktop = useIsDesktop()
  const [filter, setFilter] = useState<MessageFilter>('ALL')
  const [search, setSearch] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const markedRef = useRef<Set<string>>(new Set())

  const messagesQuery = useQuery<MessageItem[]>({
    queryKey: ['messages'],
    queryFn: fetchMessages,
  })
  const settingsQuery = useQuery<ReplySettings>({
    queryKey: ['settings'],
    queryFn: fetchReplySettings,
  })

  const messages = useMemo(() => messagesQuery.data ?? [], [messagesQuery.data])
  const newCount = messages.filter((m) => !m.readAt).length
  const repliedCount = messages.filter((m) => m.repliedAt).length

  const visibleMessages = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale)
    return messages.filter((m) => {
      if (filter === 'NEW' && m.readAt) return false
      if (filter === 'REPLIED' && !m.repliedAt) return false
      if (!query) return true
      return [m.name, m.subject, m.message].some((value) =>
        value.toLocaleLowerCase(locale).includes(query)
      )
    })
  }, [filter, locale, messages, search])

  // On desktop the first conversation is open by default, like Apple Messages.
  const selectedMessage =
    messages.find((m) => m.id === selectedId) ??
    (isDesktop ? visibleMessages[0] ?? null : null)

  const markRead = useMutation<MessageItem, Error, string, { previous?: MessageItem[] }>({
    mutationFn: (id) =>
      fetchApiJson<MessageItem>(`/api/messages/${id}`, { method: 'PATCH' }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['messages'] })
      const previous = queryClient.getQueryData<MessageItem[]>(['messages'])
      queryClient.setQueryData<MessageItem[]>(['messages'], (current) =>
        current?.map((m) =>
          m.id === id ? { ...m, readAt: new Date().toISOString() } : m
        )
      )
      return { previous }
    },
    onError: (error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(['messages'], context.previous)
      toast.error(t(error.message))
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ['messages'] })
      void queryClient.invalidateQueries({ queryKey: ['stats'] })
    },
  })
  const { mutate: markReadMutate } = markRead

  // Mark the open conversation as read (once per message)
  useEffect(() => {
    if (!selectedMessage || selectedMessage.readAt) return
    if (markedRef.current.has(selectedMessage.id)) return
    markedRef.current.add(selectedMessage.id)
    markReadMutate(selectedMessage.id)
  }, [selectedMessage, markReadMutate])

  const sendReply = useMutation<MessageItem, Error, SendVariables>({
    mutationFn: ({ id, subject, body }) =>
      fetchApiJson<MessageItem>(`/api/messages/${id}/reply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, body }),
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData<MessageItem[]>(['messages'], (current) =>
        current?.map((m) => (m.id === updated.id ? updated : m))
      )
      void queryClient.invalidateQueries({ queryKey: ['messages'] })
      toast.success(t('Réponse envoyée.'))
    },
    onError: (error) => toast.error(t(error.message)),
  })

  const resendReady = Boolean(
    settingsQuery.data?.resendApiKeyConfigured &&
      settingsQuery.data.resendFrom.trim() &&
      settingsQuery.data.contactEmail.trim()
  )

  const openMessage = (message: MessageItem) => {
    setSelectedId(message.id)
    if (!isDesktop) setMobileOpen(true)
  }

  const goSettings = () => {
    setMobileOpen(false)
    setView('admin-settings')
  }

  const threadProps = (message: MessageItem, onBack?: () => void): ThreadPanelProps => ({
    message,
    locale,
    t,
    tr,
    resendReady,
    settingsLoading: settingsQuery.isLoading,
    sending: sendReply.isPending && sendReply.variables?.id === message.id,
    onSend: (variables, onDone) =>
      sendReply.mutate(variables, { onSuccess: onDone }),
    onBack,
    onOpenSettings: goSettings,
  })

  const tabs: { value: MessageFilter; label: string; count: number }[] = [
    { value: 'ALL', label: 'Tous', count: messages.length },
    { value: 'NEW', label: 'Nouveaux', count: newCount },
    { value: 'REPLIED', label: 'Répondus', count: repliedCount },
  ]

  return (
    <div>
      <AdminTopbar
        title={t('Messages')}
        subtitle={t('{count} messages reçus').replace('{count}', String(messages.length))}
      />
      <div className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <div className="grid h-[calc(100dvh-11rem)] min-h-[520px] overflow-hidden rounded-3xl bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_40px_rgba(0,0,0,0.05)] ring-1 ring-black/5 dark:ring-white/10 lg:grid-cols-[360px_minmax(0,1fr)]">
          {/* Conversation list */}
          <section className="flex min-h-0 flex-col border-r">
            <div className="shrink-0 space-y-3 p-4 pb-3">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t('Rechercher...')}
                  aria-label={t('Rechercher...')}
                  className="h-10 w-full rounded-xl bg-secondary pl-9 pr-3 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-4 focus-visible:ring-primary/20"
                />
              </div>
              <div
                role="tablist"
                aria-label={t('Filtrer les messages')}
                className="grid grid-cols-3 gap-1 rounded-xl bg-secondary p-1"
              >
                {tabs.map((tab) => (
                  <button
                    key={tab.value}
                    type="button"
                    role="tab"
                    aria-selected={filter === tab.value}
                    onClick={() => setFilter(tab.value)}
                    className={cn(
                      'flex h-8 items-center justify-center gap-1.5 rounded-lg text-[13px] font-medium transition-all motion-reduce:transition-none',
                      filter === tab.value
                        ? 'bg-card text-foreground shadow-sm'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    {t(tab.label)}
                    <span className="text-[11px] tabular-nums text-muted-foreground">
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="scroll-soft min-h-0 flex-1 overflow-y-auto">
              {messagesQuery.isLoading ? (
                <div className="space-y-1 p-2" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, index) => (
                    <div key={index} className="flex gap-3 rounded-xl p-3">
                      <Skeleton className="size-11 shrink-0 rounded-full" />
                      <div className="flex-1 space-y-2 pt-1">
                        <Skeleton className="h-4 w-2/5" />
                        <Skeleton className="h-3 w-4/5" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : messagesQuery.isError && !messagesQuery.data ? (
                <div className="space-y-3 p-6 text-center">
                  <p className="text-sm text-destructive">
                    {t('Les messages n’ont pas pu être chargés.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => void messagesQuery.refetch()}
                    className="rounded-full border px-4 py-2 text-sm font-medium hover:bg-muted"
                  >
                    {t('Réessayer')}
                  </button>
                </div>
              ) : visibleMessages.length === 0 ? (
                <div className="flex h-full min-h-48 flex-col items-center justify-center gap-3 p-6 text-center">
                  <Mail className="size-8 text-muted-foreground/60" />
                  <p className="text-sm text-muted-foreground">
                    {filter === 'NEW'
                      ? t('Aucun nouveau message.')
                      : filter === 'REPLIED'
                        ? t('Aucun message répondu.')
                        : t('Aucun message.')}
                  </p>
                </div>
              ) : (
                <ul className="px-2 pb-2">
                  {visibleMessages.map((message) => {
                    const selected = selectedMessage?.id === message.id
                    const unread = !message.readAt
                    return (
                      <li key={message.id}>
                        <button
                          type="button"
                          aria-current={selected ? 'true' : undefined}
                          onClick={() => openMessage(message)}
                          className={cn(
                            'relative flex w-full items-start gap-3 rounded-xl py-3 pl-5 pr-3 text-left outline-none transition-colors focus-visible:ring-4 focus-visible:ring-primary/20 motion-reduce:transition-none',
                            selected && isDesktop
                              ? 'bg-primary text-primary-foreground'
                              : 'hover:bg-muted/60'
                          )}
                        >
                          {unread && (
                            <span
                              aria-label={t('Nouveau message')}
                              className={cn(
                                'absolute left-1.5 top-1/2 size-2.5 -translate-y-1/2 rounded-full',
                                selected && isDesktop ? 'bg-white' : 'bg-primary'
                              )}
                            />
                          )}
                          <Avatar name={message.name} locale={locale} className="size-11 text-sm" />
                          <span className="min-w-0 flex-1">
                            <span className="flex items-baseline justify-between gap-2">
                              <span className={cn('truncate text-[15px]', unread ? 'font-semibold' : 'font-medium')}>
                                {message.name}
                              </span>
                              <time
                                dateTime={message.createdAt}
                                title={formatDateTime(message.createdAt, locale)}
                                className={cn(
                                  'shrink-0 text-xs',
                                  selected && isDesktop
                                    ? 'text-primary-foreground/80'
                                    : 'text-muted-foreground'
                                )}
                              >
                                {relativeTime(message.createdAt, locale)}
                              </time>
                            </span>
                            <span className="block truncate text-sm">{message.subject}</span>
                            <span
                              className={cn(
                                'line-clamp-1 text-[13px]',
                                selected && isDesktop
                                  ? 'text-primary-foreground/80'
                                  : 'text-muted-foreground'
                              )}
                            >
                              {message.repliedAt ? `↩ ${message.replyBody ?? ''}` : message.message}
                            </span>
                          </span>
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          </section>

          {/* Conversation (desktop) */}
          <section className="hidden min-h-0 lg:block">
            {selectedMessage ? (
              <ThreadPanel key={selectedMessage.id} {...threadProps(selectedMessage)} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
                <Mail className="size-10 text-muted-foreground/50" />
                <p className="text-sm text-muted-foreground">
                  {t('Sélectionnez un message pour le lire.')}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Conversation (mobile / tablet) */}
        <Sheet open={mobileOpen && !isDesktop} onOpenChange={setMobileOpen}>
          <SheetContent
            side="right"
            showCloseButton={false}
            className="h-dvh w-full max-w-[100vw] gap-0 p-0 data-[side=right]:sm:max-w-lg"
          >
            {selectedMessage && (
              <>
                <SheetTitle className="sr-only">{selectedMessage.subject}</SheetTitle>
                <ThreadPanel
                  key={selectedMessage.id}
                  {...threadProps(selectedMessage, () => setMobileOpen(false))}
                />
              </>
            )}
          </SheetContent>
        </Sheet>
      </div>
    </div>
  )
}