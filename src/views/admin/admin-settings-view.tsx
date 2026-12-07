'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import Image from 'next/image'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Bell,
  Building2,
  Check,
  ImagePlus,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Palette,
  Send,
  Share2,
  Trash2,
  TriangleAlert,
  type LucideIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { Button, buttonVariants } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { fetchApiJson } from '@/lib/api'
import { useTranslation } from '@/lib/i18n'
import { getPublicMediaUrl, removeMediaFiles, uploadMediaFiles } from '@/lib/media'
import { toWhatsappDigits } from '@/lib/whatsapp'
import { cn } from '@/lib/utils'

interface SettingsValues {
  contactName: string
  contactEmail: string
  contactPhone: string
  contactAddress: string
  contactWhatsapp: string
  logoPath: string
  notificationEmail: string
  notificationWhatsapp: string
  emailNotificationsEnabled: boolean
  whatsappNotificationsEnabled: boolean
  socialFacebook: string
  socialInstagram: string
  socialTwitter: string
  socialLinkedin: string
  socialYoutube: string
  socialTiktok: string
}

/** What GET /api/settings returns: the values + read-only .env status. */
interface SettingsResponse extends SettingsValues {
  emailConfigured: boolean
  smtpHost: string
  emailFrom: string
}

type SectionId = 'brand' | 'contact' | 'notifications' | 'socials'

const EMPTY_SETTINGS: SettingsValues = {
  contactName: 'Immobilier.cm',
  contactEmail: 'contact@immobilier.cm',
  contactPhone: '+237 6 99 00 00 00',
  contactAddress: 'Boulevard de la Liberté, Douala',
  contactWhatsapp: '',
  logoPath: '',
  notificationEmail: '',
  notificationWhatsapp: '',
  emailNotificationsEnabled: false,
  whatsappNotificationsEnabled: false,
  socialFacebook: '',
  socialInstagram: '',
  socialTwitter: '',
  socialLinkedin: '',
  socialYoutube: '',
  socialTiktok: '',
}

const SETTINGS_KEYS = Object.keys(EMPTY_SETTINGS) as (keyof SettingsValues)[]

const SECTIONS: {
  id: SectionId
  fr: string
  en: string
  icon: LucideIcon
  tint: string
}[] = [
  { id: 'brand', fr: 'Marque', en: 'Brand', icon: Palette, tint: 'bg-[#5856d6]' },
  { id: 'contact', fr: 'Coordonnées', en: 'Contact details', icon: MapPin, tint: 'bg-[#0a84ff]' },
  { id: 'notifications', fr: 'Notifications', en: 'Notifications', icon: Bell, tint: 'bg-[#ff9500]' },
  { id: 'socials', fr: 'Réseaux sociaux', en: 'Social networks', icon: Share2, tint: 'bg-[#af52de]' },
]

const SOCIALS = [
  ['socialFacebook', 'Facebook', 'https://facebook.com/…'],
  ['socialInstagram', 'Instagram', 'https://instagram.com/…'],
  ['socialTwitter', 'X (Twitter)', 'https://x.com/…'],
  ['socialLinkedin', 'LinkedIn', 'https://linkedin.com/company/…'],
  ['socialYoutube', 'YouTube', 'https://youtube.com/@…'],
  ['socialTiktok', 'TikTok', 'https://tiktok.com/@…'],
] as const

async function fetchSettings() {
  return fetchApiJson<SettingsResponse>('/api/settings')
}

function Group({ children }: { children: ReactNode }) {
  return (
    <div className="divide-y overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/5 dark:ring-white/10">
      {children}
    </div>
  )
}

function Row({
  label,
  hint,
  htmlFor,
  children,
}: {
  label: string
  hint?: string
  htmlFor?: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-2 px-5 py-4 sm:grid-cols-[210px_minmax(0,1fr)] sm:items-start sm:gap-6">
      <div className="sm:pt-3">
        <Label htmlFor={htmlFor} className="mb-0 text-sm text-foreground">
          {label}
        </Label>
        {hint && <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{hint}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function SectionTitle({ title, description }: { title: string; description: string }) {
  return (
    <div className="px-1">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-1 max-w-prose text-sm text-muted-foreground">{description}</p>
    </div>
  )
}

function StatusPill({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium',
        ok
          ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
          : 'bg-amber-500/10 text-amber-700 dark:text-amber-400'
      )}
    >
      {ok ? <Check className="size-3" aria-hidden="true" /> : <TriangleAlert className="size-3" aria-hidden="true" />}
      {children}
    </span>
  )
}

/** One notification channel: header with ON/OFF switch, fields revealed only when ON. */
function ChannelCard({
  icon: Icon,
  tint,
  switchId,
  title,
  description,
  status,
  checked,
  onChange,
  children,
}: {
  icon: LucideIcon
  tint: string
  switchId: string
  title: string
  description: string
  status: ReactNode
  checked: boolean
  onChange: (checked: boolean) => void
  children: ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-black/5 dark:ring-white/10">
      <div className="flex items-center gap-4 px-5 py-4">
        <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl text-white', tint)}>
          <Icon className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Label htmlFor={switchId} className="mb-0 text-[15px] font-semibold text-foreground">
              {title}
            </Label>
            {status}
          </div>
          <p className="mt-1 text-xs leading-5 text-muted-foreground">{description}</p>
        </div>
        <Switch id={switchId} checked={checked} onCheckedChange={onChange} />
      </div>
      {checked && <div className="divide-y border-t">{children}</div>}
    </section>
  )
}

export function AdminSettingsView() {
  const { t, locale } = useTranslation()
  const tr = (fr: string, en: string) => (locale === 'fr' ? fr : en)
  const queryClient = useQueryClient()
  const [section, setSection] = useState<SectionId>('brand')
  const [draft, setDraft] = useState<SettingsValues | null>(null)
  const [saving, setSaving] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadedLogos, setUploadedLogos] = useState<string[]>([])
  const [testing, setTesting] = useState(false)

  const settingsQuery = useQuery({ queryKey: ['site-settings'], queryFn: fetchSettings })
  const saved = settingsQuery.data
  const emailConfigured = saved?.emailConfigured ?? false

  const values: SettingsValues = draft ?? { ...EMPTY_SETTINGS, ...saved }
  const dirty = draft !== null

  const set = <Key extends keyof SettingsValues>(key: Key, value: SettingsValues[Key]) =>
    setDraft((current) => ({ ...(current ?? values), [key]: value }))

  const whatsappDigits = toWhatsappDigits(values.notificationWhatsapp)
  const whatsappFilled = values.notificationWhatsapp.trim() !== ''
  const emailMissing = values.emailNotificationsEnabled && !values.notificationEmail.trim()
  const whatsappInvalid =
    (values.whatsappNotificationsEnabled && !whatsappDigits) || (whatsappFilled && !whatsappDigits)
  const invalid = emailMissing || whatsappInvalid

  const logoSrc = values.logoPath ? getPublicMediaUrl(values.logoPath) : null

  const uploadLogo = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    setUploadingLogo(true)
    try {
      const [path] = await uploadMediaFiles([file], 'branding')
      set('logoPath', path)
      setUploadedLogos((current) => [...current, path])
    } catch (error) {
      console.error('Failed to upload logo:', error)
      toast.error(error instanceof Error ? t(error.message) : t('Le téléversement a échoué.'))
    } finally {
      setUploadingLogo(false)
    }
  }

  const discard = () => {
    if (uploadedLogos.length > 0) {
      void removeMediaFiles(uploadedLogos).catch((error: unknown) => {
        console.error('Failed to remove discarded logo uploads:', error)
      })
      setUploadedLogos([])
    }
    setDraft(null)
  }

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!dirty || invalid || saving || uploadingLogo) return
    setSaving(true)
    try {
      const body = Object.fromEntries(SETTINGS_KEYS.map((key) => [key, values[key]]))
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error || 'Les paramètres n’ont pas été enregistrés.')
      }

      // Delete the previous logo + any abandoned uploads (never the one now in use).
      const stale = [saved?.logoPath ?? '', ...uploadedLogos].filter(
        (path) => path && path !== values.logoPath
      )
      try {
        await removeMediaFiles([...new Set(stale)])
      } catch (error) {
        console.error('Failed to remove replaced logo:', error)
        toast.warning(tr('Paramètres enregistrés, mais l’ancien logo reste dans le stockage.', 'Settings saved, but the old logo remains in storage.'))
      }
      setUploadedLogos([])

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['site-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['public-site-settings'] }),
      ])
      setDraft(null)
      toast.success(t('Paramètres enregistrés.'))
    } catch (error) {
      toast.error(error instanceof Error ? t(error.message) : t('Une erreur est survenue.'))
    } finally {
      setSaving(false)
    }
  }

  const sendTestEmail = async () => {
    setTesting(true)
    try {
      const result = await fetchApiJson<{ to: string }>('/api/settings/test-email', { method: 'POST' })
      toast.success(tr(`E-mail de test envoyé à ${result.to}.`, `Test email sent to ${result.to}.`))
    } catch (error) {
      toast.error(error instanceof Error ? t(error.message) : t('Une erreur est survenue.'))
    } finally {
      setTesting(false)
    }
  }

  const topbar = <AdminTopbar title="Paramètres" subtitle="Coordonnées du site et notifications" />

  if (settingsQuery.isLoading) {
    return (
      <div>
        {topbar}
        <div className="mx-auto max-w-5xl px-4 py-16 text-center text-sm text-muted-foreground sm:px-6">
          <Loader2 className="mx-auto mb-2 size-5 animate-spin" />
          {t('Chargement des paramètres...')}
        </div>
      </div>
    )
  }

  if (settingsQuery.isError) {
    return (
      <div>
        {topbar}
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
          <div role="alert" className="rounded-2xl bg-card p-6 text-sm ring-1 ring-black/5">
            {t('Impossible de charger les paramètres. Actualisez la page pour réessayer.')}
          </div>
        </div>
      </div>
    )
  }

  const canSendTest = !dirty && !testing && emailConfigured && !!saved?.notificationEmail

  return (
    <div>
      {topbar}
      <form onSubmit={submit} className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
        <div className="grid gap-6 md:grid-cols-[210px_minmax(0,1fr)] md:gap-8">
          <nav
            aria-label={t('Paramètres')}
            className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 md:sticky md:top-24 md:mx-0 md:flex-col md:self-start md:px-0"
          >
            {SECTIONS.map(({ id, fr, en, icon: Icon, tint }) => {
              const active = section === id
              return (
                <button
                  key={id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => setSection(id)}
                  className={cn(
                    'flex h-11 shrink-0 items-center gap-3 rounded-xl px-3 text-sm font-medium outline-none transition-colors focus-visible:ring-4 focus-visible:ring-primary/20 motion-reduce:transition-none',
                    active
                      ? 'bg-card shadow-sm ring-1 ring-black/5 dark:ring-white/10'
                      : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                  )}
                >
                  <span className={cn('flex size-7 items-center justify-center rounded-lg text-white', tint)}>
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  {tr(fr, en)}
                </button>
              )
            })}
          </nav>

          <div className="min-w-0 space-y-4 pb-6">
            {/* ------------------------------ BRAND ------------------------------ */}
            {section === 'brand' && (
              <>
                <SectionTitle
                  title={tr('Marque', 'Brand')}
                  description={tr(
                    'Le logo remplace l’icône dans l’en-tête, le pied de page et le menu d’administration.',
                    'The logo replaces the icon in the header, the footer and the admin menu.'
                  )}
                />
                <Group>
                  <Row
                    label="Logo"
                    hint={tr(
                      'PNG, JPEG, WebP ou AVIF — 10 Mo max. Un logo carré ou compact sur fond transparent donne le meilleur rendu.',
                      'PNG, JPEG, WebP or AVIF — 10 MB max. A square or compact logo on a transparent background looks best.'
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex size-24 items-center justify-center overflow-hidden rounded-2xl border bg-muted">
                        {uploadingLogo ? (
                          <Loader2 className="size-6 animate-spin text-primary" aria-hidden="true" />
                        ) : logoSrc ? (
                          <Image
                            src={logoSrc}
                            alt={tr('Logo actuel', 'Current logo')}
                            width={96}
                            height={96}
                            unoptimized
                            className="size-full object-contain p-2"
                          />
                        ) : (
                          <ImagePlus className="size-7 text-muted-foreground" aria-hidden="true" />
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label
                          htmlFor="brand-logo"
                          className={cn(
                            buttonVariants({ variant: 'outline' }),
                            'h-11 cursor-pointer rounded-full px-5 focus-within:ring-3 focus-within:ring-ring/50',
                            uploadingLogo && 'pointer-events-none opacity-60'
                          )}
                        >
                          <ImagePlus aria-hidden="true" />
                          {logoSrc ? tr('Changer le logo', 'Change logo') : tr('Téléverser un logo', 'Upload a logo')}
                          <input
                            id="brand-logo"
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/avif"
                            className="sr-only"
                            disabled={uploadingLogo}
                            onChange={uploadLogo}
                          />
                        </label>
                        {values.logoPath && (
                          <Button
                            type="button"
                            variant="ghost"
                            className="h-11 rounded-full px-4 text-destructive hover:text-destructive"
                            onClick={() => set('logoPath', '')}
                          >
                            <Trash2 aria-hidden="true" />
                            {tr('Retirer', 'Remove')}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Row>
                  <Row label={tr('Aperçu', 'Preview')} hint={tr('Tel qu’affiché dans l’en-tête du site.', 'As shown in the site header.')}>
                    <div className="inline-flex items-center gap-2.5 rounded-xl border bg-background px-3 py-2">
                      <span
                        className={cn(
                          'flex size-9 items-center justify-center overflow-hidden rounded-lg',
                          logoSrc ? 'bg-card ring-1 ring-border' : 'bg-primary text-primary-foreground'
                        )}
                      >
                        {logoSrc ? (
                          <Image src={logoSrc} alt="" width={72} height={72} unoptimized className="size-full object-contain p-0.5" />
                        ) : (
                          <Building2 className="size-5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="text-base font-bold tracking-tight">{values.contactName}</span>
                    </div>
                  </Row>
                </Group>
              </>
            )}

            {/* ----------------------------- CONTACT ----------------------------- */}
            {section === 'contact' && (
              <>
                <SectionTitle
                  title={t('Coordonnées publiques')}
                  description={t('Les coordonnées ci-dessous sont affichées aux visiteurs sur les pages Contact, détail d’un bien et dans le pied de page.')}
                />
                <Group>
                  <Row label={t('Nom de l’agence')} htmlFor="contact-name">
                    <Input id="contact-name" value={values.contactName} onChange={(e) => set('contactName', e.target.value)} required />
                  </Row>
                  <Row label={t('Adresse e-mail')} htmlFor="contact-email">
                    <Input id="contact-email" type="email" value={values.contactEmail} onChange={(e) => set('contactEmail', e.target.value)} required />
                  </Row>
                  <Row label={t('Téléphone')} htmlFor="contact-phone">
                    <Input id="contact-phone" type="tel" value={values.contactPhone} onChange={(e) => set('contactPhone', e.target.value)} required />
                  </Row>
                  <Row label="WhatsApp" hint={tr('Facultatif — affiché publiquement sur la page Contact.', 'Optional — shown publicly on the Contact page.')} htmlFor="contact-whatsapp">
                    <Input id="contact-whatsapp" type="tel" value={values.contactWhatsapp} onChange={(e) => set('contactWhatsapp', e.target.value)} placeholder="+237 6 99 00 00 00" />
                  </Row>
                  <Row label={t('Adresse')} htmlFor="contact-address">
                    <Input id="contact-address" value={values.contactAddress} onChange={(e) => set('contactAddress', e.target.value)} />
                  </Row>
                </Group>
              </>
            )}

            {/* -------------------------- NOTIFICATIONS -------------------------- */}
            {section === 'notifications' && (
              <>
                <SectionTitle
                  title={tr('Notifications', 'Notifications')}
                  description={tr(
                    'Choisissez où recevoir les nouveaux messages de contact. Activez un canal, un deux, ou aucun.',
                    'Choose where to receive new contact messages. Turn on one channel, both, or none.'
                  )}
                />

                <ChannelCard
                  icon={Mail}
                  tint="bg-[#ff9500]"
                  switchId="email-notifications"
                  title={tr('Alertes par e-mail', 'Email alerts')}
                  description={tr(
                    'Un e-mail à chaque nouveau message de contact ou nouvelle demande de bien.',
                    'An email for every new contact message or property request.'
                  )}
                  status={
                    <StatusPill ok={emailConfigured}>
                      {emailConfigured
                        ? tr('Brevo SMTP prêt', 'Brevo SMTP ready')
                        : tr('SMTP non configuré dans .env', 'SMTP not configured in .env')}
                    </StatusPill>
                  }
                  checked={values.emailNotificationsEnabled}
                  onChange={(checked) => set('emailNotificationsEnabled', checked)}
                >
                  <Row label={t('E-mail qui reçoit les alertes')} htmlFor="notification-email">
                    <Input
                      id="notification-email"
                      type="email"
                      value={values.notificationEmail}
                      onChange={(e) => set('notificationEmail', e.target.value)}
                      placeholder="admin@votre-agence.cm"
                      aria-invalid={emailMissing || undefined}
                      aria-describedby={emailMissing ? 'notification-email-error' : undefined}
                    />
                    {emailMissing && (
                      <p id="notification-email-error" className="mt-2 text-xs text-destructive">
                        {tr('Indiquez une adresse pour activer ce canal.', 'Enter an address to turn this channel on.')}
                      </p>
                    )}
                  </Row>
                  <Row
                    label={tr('Expéditeur et test', 'Sender and test')}
                    hint={
                      emailConfigured
                        ? tr('Défini dans .env (EMAIL_FROM).', 'Defined in .env (EMAIL_FROM).')
                        : tr('Renseignez SMTP_HOST, SMTP_USER, SMTP_PASS et EMAIL_FROM dans .env puis redéployez.', 'Set SMTP_HOST, SMTP_USER, SMTP_PASS and EMAIL_FROM in .env, then redeploy.')
                    }
                  >
                    {emailConfigured && (
                      <p className="mb-3 break-words text-sm text-muted-foreground">
                        {saved?.emailFrom} · {saved?.smtpHost}
                      </p>
                    )}
                    <Button type="button" variant="outline" className="h-11 rounded-full px-5" disabled={!canSendTest} onClick={() => void sendTestEmail()}>
                      {testing ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Send aria-hidden="true" />}
                      {tr('Envoyer un e-mail de test', 'Send a test email')}
                    </Button>
                    {dirty && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        {tr('Enregistrez d’abord vos modifications.', 'Save your changes first.')}
                      </p>
                    )}
                  </Row>
                </ChannelCard>

                <ChannelCard
                  icon={MessageCircle}
                  tint="bg-[#25d366]"
                  switchId="whatsapp-notifications"
                  title={tr('Messages WhatsApp', 'WhatsApp messages')}
                  description={tr(
                    'Après l’envoi du formulaire de contact, le visiteur peut vous écrire sur WhatsApp avec son message déjà rempli.',
                    'After submitting the contact form, the visitor can message you on WhatsApp with their message pre-filled.'
                  )}
                  status={<StatusPill ok>{tr('Aucune clé requise', 'No API key needed')}</StatusPill>}
                  checked={values.whatsappNotificationsEnabled}
                  onChange={(checked) => set('whatsappNotificationsEnabled', checked)}
                >
                  <Row
                    label={tr('Numéro WhatsApp qui reçoit les messages', 'WhatsApp number that receives messages')}
                    hint={tr('Format international, ex. +237 6 99 00 00 00', 'International format, e.g. +237 6 99 00 00 00')}
                    htmlFor="notification-whatsapp"
                  >
                    <Input
                      id="notification-whatsapp"
                      type="tel"
                      inputMode="tel"
                      autoComplete="off"
                      value={values.notificationWhatsapp}
                      onChange={(e) => set('notificationWhatsapp', e.target.value)}
                      placeholder="+237 6 99 00 00 00"
                      aria-invalid={whatsappInvalid || undefined}
                      aria-describedby="notification-whatsapp-help"
                    />
                    <p
                      id="notification-whatsapp-help"
                      aria-live="polite"
                      className={cn('mt-2 text-xs', whatsappInvalid ? 'text-destructive' : 'text-muted-foreground')}
                    >
                      {whatsappDigits
                        ? `wa.me/${whatsappDigits}`
                        : whatsappInvalid
                          ? tr('Numéro invalide : indiquez l’indicatif pays, ex. +237…', 'Invalid number: include the country code, e.g. +237…')
                          : tr('Saisissez le numéro pour voir le lien généré.', 'Enter the number to preview the generated link.')}
                    </p>
                  </Row>
                  <div className="px-5 py-4 text-xs leading-5 text-muted-foreground">
                    {tr(
                      'Comment ça marche : WhatsApp ne permet pas d’envoyer un message à votre place sans API payante. Le visiteur voit donc un bouton « Envoyer aussi sur WhatsApp » qui ouvre une conversation avec vous (wa.me) ; il doit appuyer sur Envoyer. Le message reste de toute façon enregistré dans Messages.',
                      'How it works: WhatsApp cannot send a message on your behalf without a paid API. The visitor sees a “Also send on WhatsApp” button that opens a chat with you (wa.me); they must tap Send. The message is always saved in Messages anyway.'
                    )}
                  </div>
                </ChannelCard>
              </>
            )}

            {/* ------------------------------ SOCIALS ---------------------------- */}
            {section === 'socials' && (
              <>
                <SectionTitle
                  title={t('Réseaux sociaux')}
                  description={tr(
                    'Affichés en bas de chaque page du site. Laissez vide pour masquer un réseau.',
                    'Shown at the bottom of every page. Leave empty to hide a network.'
                  )}
                />
                <Group>
                  {SOCIALS.map(([key, label, placeholder]) => (
                    <Row key={key} label={label} htmlFor={key}>
                      <Input id={key} type="url" placeholder={placeholder} value={values[key]} onChange={(e) => set(key, e.target.value)} />
                    </Row>
                  ))}
                </Group>
              </>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 -mx-4 border-t bg-background/80 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground" aria-live="polite">
              {dirty
                ? invalid
                  ? tr('Corrigez les champs en rouge pour enregistrer.', 'Fix the highlighted fields to save.')
                  : tr('Modifications non enregistrées', 'Unsaved changes')
                : tr('Les identifiants e-mail sont définis dans .env, jamais en base.', 'Email credentials live in .env, never in the database.')}
            </p>
            <div className="flex items-center gap-2">
              {dirty && (
                <Button type="button" variant="ghost" className="h-11 rounded-full px-4" disabled={saving} onClick={discard}>
                  {tr('Annuler', 'Discard')}
                </Button>
              )}
              <Button type="submit" className="h-11 rounded-full px-6 font-semibold" disabled={saving || uploadingLogo || !dirty || invalid}>
                {saving && <Loader2 className="size-4 animate-spin" aria-hidden="true" />}
                {saving ? t('Enregistrement...') : t('Enregistrer')}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}