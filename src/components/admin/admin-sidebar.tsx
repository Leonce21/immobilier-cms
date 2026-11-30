'use client'

import {
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  Newspaper,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  type LucideIcon,
  Banknote, Building2, MapPin, Shapes,
  X,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import {
  type ReactElement,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { fetchApiJson } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useAppStore, type View } from '@/store/app-store'
import { useTranslation } from '@/lib/i18n'
import { useAuth } from '@/components/providers/providers'
import { createSupabaseBrowserClient } from '@/lib/supabase/client'
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from '@/components/ui/sheet'
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip'

interface RequestNotice {
  id: string
  name: string
  status: string
}

interface MessageNotice {
  id: string
  name: string
}

const SIDEBAR_STORAGE_KEY = 'immobilier-admin-sidebar-collapsed'
const SIDEBAR_CHANGE_EVENT = 'immobilier-admin-sidebar-change'
let fallbackCollapsedPreference = false
let storageWarningLogged = false

const NAV: { label: string; view: View; icon: LucideIcon }[] = [
  { label: 'Tableau de bord', view: 'admin-dashboard', icon: LayoutDashboard },
  { label: 'Biens', view: 'admin-properties', icon: Building2 },
  { label: 'Demandes', view: 'admin-requests', icon: Inbox },
  { label: 'Actualités', view: 'admin-news', icon: Newspaper },
  { label: 'Messages', view: 'admin-messages', icon: Mail },
  { label: 'Paramètres', view: 'admin-settings', icon: Settings },
]

const REFERENCE_ITEMS = [
  { view: 'admin-categories', label: 'Catégories', icon: Shapes },
  { view: 'admin-types', label: 'Types de bien', icon: Building2 },
  { view: 'admin-cities', label: 'Villes', icon: MapPin },
  { view: 'admin-price-ranges', label: 'Tranches de prix', icon: Banknote },
] as const

function getCollapsedPreference() {
  try {
    fallbackCollapsedPreference =
      window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true'
  } catch (error) {
    if (!storageWarningLogged) {
      console.warn('Could not access the admin sidebar preference.', error)
      storageWarningLogged = true
    }
  }

  return fallbackCollapsedPreference
}

function getServerCollapsedPreference() {
  return false
}

function subscribeToCollapsedPreference(onChange: () => void) {
  window.addEventListener('storage', onChange)
  window.addEventListener(SIDEBAR_CHANGE_EVENT, onChange)

  return () => {
    window.removeEventListener('storage', onChange)
    window.removeEventListener(SIDEBAR_CHANGE_EVENT, onChange)
  }
}

function saveCollapsedPreference(collapsed: boolean) {
  fallbackCollapsedPreference = collapsed
  try {
    window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(collapsed))
  } catch (error) {
    if (!storageWarningLogged) {
      console.warn('Could not save the admin sidebar preference.', error)
      storageWarningLogged = true
    }
  }

  window.dispatchEvent(new Event(SIDEBAR_CHANGE_EVENT))
}

interface TooltipButtonProps {
  enabled: boolean
  label: string
  children: ReactElement
}

function TooltipButton({ enabled, label, children }: TooltipButtonProps) {
  if (!enabled) return children

  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side="right">{label}</TooltipContent>
    </Tooltip>
  )
}

interface SidebarContentsProps {
  collapsed: boolean
  navigationId: string
  currentView: View
  pendingCount: number
  messageCount: number
  userName: string
  userEmail: string
  userInitials: string
  signingOut: boolean
  onNavigate: (view: View) => void
  onViewSite: () => void
  onSignOut: () => void
  onToggleCollapsed?: () => void
  onCloseMobile?: () => void
}

function SidebarContents({
  collapsed,
  navigationId,
  currentView,
  pendingCount,
  messageCount,
  userName,
  userEmail,
  userInitials,
  signingOut,
  onNavigate,
  onViewSite,
  onSignOut,
  onToggleCollapsed,
  onCloseMobile,
}: SidebarContentsProps) {
  const { t } = useTranslation()

  return (
    <div className="flex h-full min-h-0 flex-col gap-1 p-3">
      <div
        className={cn(
          'flex min-h-14 w-full items-center justify-between gap-2',
          collapsed && 'md:flex-col md:justify-start'
        )}
      >
        <div
          className={cn(
            'flex min-w-0 items-center gap-3',
            collapsed && 'md:justify-center'
          )}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sidebar-primary text-sidebar-primary-foreground">
            <Building2 className="h-5 w-5" />
          </div>
          <div className={cn('min-w-0', collapsed && 'md:hidden')}>
            <div className="truncate text-sm font-bold tracking-tight">
              Immobilier.cm
            </div>
            <div className="text-[11px] text-sidebar-foreground/65">
              {t('Espace administration')}
            </div>
          </div>
        </div>

        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={t(
              collapsed
                ? 'Développer la barre latérale'
                : 'Réduire la barre latérale'
            )}
            aria-expanded={!collapsed}
            aria-controls="admin-primary-navigation"
            aria-keyshortcuts="Control+B Meta+B"
            title={t(
              collapsed
                ? 'Développer la barre latérale'
                : 'Réduire la barre latérale'
            )}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-5 w-5" />
            ) : (
              <PanelLeftClose className="h-5 w-5" />
            )}
          </button>
        )}

        {onCloseMobile && (
          <SheetClose
            render={
              <button
                type="button"
                aria-label={t('Fermer le menu')}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring"
              />
            }
          >
            <X className="h-5 w-5" />
          </SheetClose>
        )}
      </div>

      <div
        className={cn(
          'mt-4 px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-sidebar-foreground/55',
          collapsed && 'md:hidden'
        )}
      >
        {t('Administration')}
      </div>

      <nav
        id={navigationId}
        aria-label={t('Navigation principale')}
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <ul className="flex flex-col gap-1">
          {NAV.map((item) => {
            const Icon = item.icon
            const active = currentView === item.view
            const badgeCount =
              item.view === 'admin-requests'
                ? pendingCount
                : item.view === 'admin-messages'
                  ? messageCount
                  : 0
            const countLabel =
              item.view === 'admin-requests'
                ? t('{count} demandes en attente').replace(
                    '{count}',
                    String(badgeCount)
                  )
                : t('{count} messages').replace(
                    '{count}',
                    String(badgeCount)
                  )
            const itemButton = (
              <button
                type="button"
                onClick={() => onNavigate(item.view)}
                aria-label={t(item.label)}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative flex h-11 w-full items-center justify-between gap-2 rounded-xl px-3 text-left text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
                  collapsed && 'md:justify-center md:px-0',
                  active
                    ? 'bg-amber-400/20 text-foreground before:absolute before:bottom-2 before:left-0 before:top-2 before:w-1 before:rounded-r-full before:bg-amber-500 hover:bg-amber-400/25 dark:text-amber-100'
                    : 'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                )}
              >
                <span
                  className={cn(
                    'flex min-w-0 items-center gap-3',
                    collapsed && 'md:justify-center md:gap-0'
                  )}
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  <span className={cn('truncate', collapsed && 'md:hidden')}>
                    {t(item.label)}
                  </span>
                </span>
                {badgeCount > 0 && (
                  <span
                    aria-label={countLabel}
                    aria-live="polite"
                    className={cn(
                      'inline-flex min-w-5 items-center justify-center rounded-full bg-amber-400/20 px-1.5 py-0.5 text-[10px] font-bold leading-none text-amber-900 dark:text-amber-100',
                      collapsed &&
                        'md:absolute md:-right-1 md:-top-1 md:min-w-4 md:px-1'
                    )}
                  >
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </button>
            )

            return (
              <li key={item.view}>
                <TooltipButton enabled={collapsed} label={t(item.label)}>
                  {itemButton}
                </TooltipButton>
              </li>
            )
          })}
        </ul>
      </nav>

      <div className="mt-auto flex flex-col gap-1 pt-4">
        <TooltipButton enabled={collapsed} label={t('Voir le site')}>
          <button
            type="button"
            onClick={onViewSite}
            aria-label={t('Voir le site')}
            className={cn(
              'flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring',
              collapsed && 'md:justify-center md:px-0'
            )}
          >
            <ExternalLink className="h-5 w-5 shrink-0" />
            <span className={cn(collapsed && 'md:hidden')}>
              {t('Voir le site')}
            </span>
          </button>
        </TooltipButton>

        <div
          className={cn(
            'flex min-w-0 items-center gap-2 rounded-xl border border-sidebar-border p-2',
            collapsed && 'md:flex-col md:gap-2 md:border-transparent md:p-0'
          )}
        >
          <div
            role="img"
            aria-label={userName}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sidebar-primary/15 text-sm font-semibold text-sidebar-primary"
          >
            {userInitials}
          </div>
          <div className={cn('min-w-0 flex-1', collapsed && 'md:hidden')}>
            <div className="truncate text-xs font-semibold">{userName}</div>
            <div className="truncate text-[11px] text-sidebar-foreground/60">
              {userEmail}
            </div>
          </div>
          <TooltipButton enabled={collapsed} label={t('Déconnexion')}>
            <button
              type="button"
              onClick={onSignOut}
              disabled={signingOut}
              aria-label={t('Déconnexion')}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring disabled:pointer-events-none disabled:opacity-60"
            >
              {signingOut ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : (
                <LogOut className="h-5 w-5" />
              )}
            </button>
          </TooltipButton>
        </div>
      </div>
    </div>
  )
}

function getUserInitials(name: string, email: string) {
  const source = name.trim() || email.trim()
  const initials = source
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase())
    .join('')

  return initials || 'A'
}

export function AdminSidebar() {
  const view = useAppStore((state) => state.view)
  const setView = useAppStore((state) => state.setView)
  const mobileOpen = useAppStore((state) => state.adminMenuOpen)
  const setMobileOpen = useAppStore((state) => state.setAdminMenuOpen)
  const { t } = useTranslation()
  const router = useRouter()
  const { user } = useAuth()
  const collapsed = useSyncExternalStore(
    subscribeToCollapsedPreference,
    getCollapsedPreference,
    getServerCollapsedPreference
  )
  const [animateWidth, setAnimateWidth] = useState(false)
  const [signingOut, setSigningOut] = useState(false)
  const { data: requests } = useQuery<RequestNotice[]>({
    queryKey: ['requests'],
    queryFn: () => fetchApiJson<RequestNotice[]>('/api/requests'),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })
  const { data: messages } = useQuery<MessageNotice[]>({
    queryKey: ['messages'],
    queryFn: () => fetchApiJson<MessageNotice[]>('/api/messages'),
    refetchInterval: 15_000,
    refetchOnWindowFocus: true,
  })
  const seenRequestIds = useRef<Set<string> | null>(null)
  const seenMessageIds = useRef<Set<string> | null>(null)
  const pendingCount =
    requests?.filter((request) => request.status === 'PENDING').length ?? 0
  const messageCount = messages?.length ?? 0
  const userName =
    user?.user_metadata?.name?.trim() || user?.email || t('Administrateur')
  const userEmail = user?.email ?? ''
  const userInitials = getUserInitials(
    user?.user_metadata?.name ?? '',
    userEmail
  )

  const toggleCollapsed = useCallback(() => {
    const next = !collapsed
    saveCollapsedPreference(next)
    setAnimateWidth(true)
  }, [collapsed])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.key.toLowerCase() !== 'b' ||
        (!event.metaKey && !event.ctrlKey) ||
        event.altKey
      ) {
        return
      }

      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable ||
          target.closest('input, textarea, select, [role="textbox"]'))
      ) {
        return
      }

      event.preventDefault()
      toggleCollapsed()
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [toggleCollapsed])

  useEffect(() => {
    if (!requests) return
    const newRequest = seenRequestIds.current
      ? requests.find(
          (request) =>
            request.status === 'PENDING' &&
            !seenRequestIds.current?.has(request.id)
        )
      : undefined
    if (newRequest) {
      toast.info(t('Nouvelle demande reçue'), {
        description: t('{name} vient d’envoyer une demande.').replace(
          '{name}',
          newRequest.name
        ),
        action: {
          label: t('Voir'),
          onClick: () => setView('admin-requests'),
        },
      })
    }
    seenRequestIds.current = new Set(requests.map((request) => request.id))
  }, [requests, setView, t])

  useEffect(() => {
    if (!messages) return
    const newMessage = seenMessageIds.current
      ? messages.find((message) => !seenMessageIds.current?.has(message.id))
      : undefined
    if (newMessage) {
      toast.info(t('Nouveau message reçu'), {
        description: t('{name} vient de vous écrire.').replace(
          '{name}',
          newMessage.name
        ),
        action: {
          label: t('Voir'),
          onClick: () => setView('admin-messages'),
        },
      })
    }
    seenMessageIds.current = new Set(messages.map((message) => message.id))
  }, [messages, setView, t])

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      const { error } = await createSupabaseBrowserClient().auth.signOut()
      if (error) {
        toast.error(t('La déconnexion a échoué. Veuillez réessayer.'))
        return
      }

      setMobileOpen(false)
      setView('home')
      router.replace('/')
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t('Une erreur est survenue.')
      )
    } finally {
      setSigningOut(false)
    }
  }

  const navigate = (nextView: View) => {
    setView(nextView)
    setMobileOpen(false)
  }

  const viewSite = () => {
    setMobileOpen(false)
    router.push('/')
  }

  const sidebarContentsProps: Omit<
    SidebarContentsProps,
    | 'collapsed'
    | 'navigationId'
    | 'currentView'
    | 'onToggleCollapsed'
    | 'onCloseMobile'
  > = {
    pendingCount,
    messageCount,
    userName,
    userEmail,
    userInitials,
    signingOut,
    onNavigate: navigate,
    onViewSite: viewSite,
    onSignOut: handleSignOut,
  }

  return (
    <TooltipProvider>
      <aside
        className={cn(
          'hidden h-screen shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground md:sticky md:top-0 md:flex md:flex-col',
          animateWidth
            ? 'transition-[width] duration-200 ease-out'
            : 'transition-none',
          collapsed ? 'md:w-[76px]' : 'md:w-[264px]'
        )}
      >
        <SidebarContents
          {...sidebarContentsProps}
          collapsed={collapsed}
          navigationId="admin-primary-navigation"
          currentView={view}
          onToggleCollapsed={toggleCollapsed}
        />
      </aside>

      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent
          side="left"
          showCloseButton={false}
          className="w-[264px] max-w-[85vw] gap-0 border-sidebar-border bg-sidebar p-0 text-sidebar-foreground sm:max-w-[85vw]"
        >
          <SheetTitle className="sr-only">{t('Menu d’administration')}</SheetTitle>
          <SidebarContents
            {...sidebarContentsProps}
            collapsed={false}
            navigationId="admin-mobile-navigation"
            currentView={view}
            onCloseMobile={() => setMobileOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </TooltipProvider>
  )
}
