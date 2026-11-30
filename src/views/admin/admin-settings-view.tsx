'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Check,
  ExternalLink,
  Loader2,
  Mail,
  MapPin,
  MessageSquareText,
  type LucideIcon,
  Share2,
} from 'lucide-react'
import { toast } from 'sonner'
import { AdminTopbar } from '@/components/admin/admin-topbar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { fetchApiJson } from '@/lib/api'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/lib/utils'

interface SettingsValues {
  contactName: string
  contactEmail: string
  contactPhone: string
  contactAddress: string
  contactWhatsapp: string
  notificationEmail: string
  notificationPhone: string
  emailNotificationsEnabled: boolean
  smsNotificationsEnabled: boolean
  resendFrom: string
  resendApiKeyConfigured: boolean
  resendApiKey: string
  clearResendApiKey: boolean
  relaykolaApiKeyConfigured: boolean
  relaykolaApiKey: string
  clearRelaykolaApiKey: boolean
  brevoApiKeyConfigured: boolean
  brevoApiKey: string
  clearBrevoApiKey: boolean
  supabaseEmailConfigured: boolean
  emailProvider: 'supabase' | 'resend' | 'brevo'
  socialFacebook: string
  socialInstagram: string
  socialTwitter: string
  socialLinkedin: string
  socialYoutube: string
  socialTiktok: string
}

type SectionId = 'contact' | 'email' | 'sms' | 'socials'
type EmailProviderId = SettingsValues['emailProvider']

const EMPTY_SETTINGS: SettingsValues = {
  contactName: 'Immobilier.cm',
  contactEmail: 'contact@immobilier.cm',
  contactPhone: '+237 6 99 00 00 00',
  contactAddress: 'Boulevard de la Liberté, Douala',
  contactWhatsapp: '',
  notificationEmail: '',
  notificationPhone: '',
  emailNotificationsEnabled: false,
  smsNotificationsEnabled: false,
  resendFrom: '',
  resendApiKeyConfigured: false,
  resendApiKey: '',
  clearResendApiKey: false,
  relaykolaApiKeyConfigured: false,
  relaykolaApiKey: '',
  clearRelaykolaApiKey: false,
  brevoApiKeyConfigured: false,
  brevoApiKey: '',
  clearBrevoApiKey: false,
  supabaseEmailConfigured: false,
  emailProvider: 'resend',
  socialFacebook: '',
  socialInstagram: '',
  socialTwitter: '',
  socialLinkedin: '',
  socialYoutube: '',
  socialTiktok: '',
}

const SECTIONS: { id: SectionId; label: string; icon: LucideIcon; tint: string }[] = [
  { id: 'contact', label: 'Coordonnées', icon: MapPin, tint: 'bg-[#0a84ff]' },
  { id: 'email', label: 'E-mail', icon: Mail, tint: 'bg-[#ff9500]' },
  { id: 'sms', label: 'SMS', icon: MessageSquareText, tint: 'bg-[#34c759]' },
  { id: 'socials', label: 'Réseaux sociaux', icon: Share2, tint: 'bg-[#af52de]' },
]

const EMAIL_PROVIDERS: {
  id: EmailProviderId
  title: string
  descriptionFr: string
  descriptionEn: string
}[] = [
  {
    id: 'supabase',
    title: 'Supabase',
    descriptionFr: 'Intégré au projet, aucune clé API à gérer.',
    descriptionEn: 'Built into the project, no API key to manage.',
  },
  {
    id: 'resend',
    title: 'Resend',
    descriptionFr: '3 000 e-mails par mois inclus (forfait gratuit).',
    descriptionEn: '3,000 emails per month included (free plan).',
  },
  {
    id: 'brevo',
    title: 'Brevo',
    descriptionFr: '300 e-mails par jour inclus (forfait gratuit).',
    descriptionEn: '300 emails per day included (free plan).',
  },
]

async function fetchSettings() {
  return fetchApiJson<SettingsValues>('/api/settings')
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
        {hint && (
          <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{hint}</p>
        )}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

function ToggleRow({
  id,
  title,
  description,
  checked,
  onChange,
}: {
  id: string
  title: string
  description: string
  checked: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4">
      <div>
        <Label htmlFor={id} className="mb-0 text-sm text-foreground">
          {title}
        </Label>
        <p className="mt-1.5 text-xs text-muted-foreground">{description}</p>
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} />
    </div>
  )
}

function SecretField({
  id,
  value,
  configured,
  clear,
  placeholder,
  onValue,
  onClear,
  savedLabel,
  removeLabel,
  undoLabel,
  willRemoveLabel,
}: {
  id: string
  value: string
  configured: boolean
  clear: boolean
  placeholder: string
  onValue: (value: string) => void
  onClear: (clear: boolean) => void
  savedLabel: string
  removeLabel: string
  undoLabel: string
  willRemoveLabel: string
}) {
  return (
    <div>
      <Input
        id={id}
        type="password"
        autoComplete="new-password"
        value={value}
        disabled={clear}
        onChange={(event) => onValue(event.target.value)}
        placeholder={configured ? '••••••••••••••••' : placeholder}
      />
      {configured && (
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          {clear ? (
            <span className="text-destructive">{willRemoveLabel}</span>
          ) : (
            <span className="inline-flex items-center gap-1 font-medium text-emerald-600 dark:text-emerald-400">
              <Check className="size-3.5" />
              {savedLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => onClear(!clear)}
            className={cn(
              'font-medium hover:underline',
              clear ? 'text-primary' : 'text-destructive'
            )}
          >
            {clear ? undoLabel : removeLabel}
          </button>
        </div>
      )}
    </div>
  )
}

export function AdminSettingsView() {
  const { t, locale } = useTranslation()
  const tr = (fr: string, en: string) => (locale === 'fr' ? fr : en)
  const queryClient = useQueryClient()
  const [section, setSection] = useState<SectionId>('contact')
  const [draft, setDraft] = useState<SettingsValues | null>(null)
  const [saving, setSaving] = useState(false)
  const settingsQuery = useQuery({
    queryKey: ['site-settings'],
    queryFn: fetchSettings,
  })

  const values: SettingsValues = draft ?? {
    ...EMPTY_SETTINGS,
    ...settingsQuery.data,
    resendApiKey: '',
    relaykolaApiKey: '',
    brevoApiKey: '',
    clearResendApiKey: false,
    clearRelaykolaApiKey: false,
    clearBrevoApiKey: false,
  }
  const dirty = draft !== null

  const set = <Key extends keyof SettingsValues>(
    key: Key,
    value: SettingsValues[Key]
  ) => setDraft((current) => ({ ...(current ?? values), [key]: value }))

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!dirty) return
    setSaving(true)
    try {
      const response = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contactName: values.contactName,
          contactEmail: values.contactEmail,
          contactPhone: values.contactPhone,
          contactAddress: values.contactAddress,
          contactWhatsapp: values.contactWhatsapp,
          notificationEmail: values.notificationEmail,
          notificationPhone: values.notificationPhone,
          emailNotificationsEnabled: values.emailNotificationsEnabled,
          smsNotificationsEnabled: values.smsNotificationsEnabled,
          resendFrom: values.resendFrom,
          resendApiKey: values.resendApiKey,
          clearResendApiKey: values.clearResendApiKey,
          relaykolaApiKey: values.relaykolaApiKey,
          clearRelaykolaApiKey: values.clearRelaykolaApiKey,
          brevoApiKey: values.brevoApiKey,
          clearBrevoApiKey: values.clearBrevoApiKey,
          emailProvider: values.emailProvider,
          socialFacebook: values.socialFacebook,
          socialInstagram: values.socialInstagram,
          socialTwitter: values.socialTwitter,
          socialLinkedin: values.socialLinkedin,
          socialYoutube: values.socialYoutube,
          socialTiktok: values.socialTiktok,
        }),
      })
      if (!response.ok) {
        const result = await response.json().catch(() => ({}))
        throw new Error(result.error || 'Les paramètres n’ont pas été enregistrés.')
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['site-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['public-site-settings'] }),
      ])
      setDraft(null)
      toast.success(t('Paramètres enregistrés.'))
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : t('Une erreur est survenue.')
      )
    } finally {
      setSaving(false)
    }
  }

  const topbar = (
    <AdminTopbar title="Paramètres" subtitle="Coordonnées du site et notifications" />
  )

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
          <div
            role="alert"
            className="rounded-2xl bg-card p-6 text-sm ring-1 ring-black/5"
          >
            {t('Impossible de charger les paramètres. Actualisez la page pour réessayer.')}
          </div>
        </div>
      </div>
    )
  }

  const secretLabels = {
    savedLabel: tr('Clé enregistrée', 'Key saved'),
    removeLabel: t('Supprimer la clé enregistrée'),
    undoLabel: tr('Annuler la suppression', 'Undo removal'),
    willRemoveLabel: tr(
      'La clé sera supprimée à l’enregistrement.',
      'The key will be removed when you save.'
    ),
  }

  const providerReady: Record<EmailProviderId, boolean> = {
    supabase: values.supabaseEmailConfigured,
    resend: values.resendApiKeyConfigured,
    brevo: values.brevoApiKeyConfigured,
  }

  return (
    <div>
      {topbar}
      <form onSubmit={submit} className="mx-auto max-w-5xl px-4 pt-6 sm:px-6">
        <div className="grid gap-6 md:grid-cols-[210px_minmax(0,1fr)] md:gap-8">
          <nav
            aria-label={t('Paramètres')}
            className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-col md:self-start md:px-0 md:sticky md:top-24"
          >
            {SECTIONS.map(({ id, label, icon: Icon, tint }) => {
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
                  <span
                    className={cn(
                      'flex size-7 items-center justify-center rounded-lg text-white',
                      tint
                    )}
                  >
                    <Icon className="size-4" />
                  </span>
                  {t(label)}
                </button>
              )
            })}
          </nav>

          <div className="min-w-0 space-y-4 pb-6">
            {section === 'contact' && (
              <>
                <div className="px-1">
                  <h2 className="text-xl font-semibold tracking-tight">
                    {t('Coordonnées publiques')}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t('Les coordonnées ci-dessous sont affichées aux visiteurs sur les pages Contact, détail d’un bien et dans le pied de page.')}
                  </p>
                </div>
                <Group>
                  <Row label={t('Nom de l’agence')} htmlFor="contact-name">
                    <Input
                      id="contact-name"
                      value={values.contactName}
                      onChange={(e) => set('contactName', e.target.value)}
                      required
                    />
                  </Row>
                  <Row label={t('Adresse e-mail')} htmlFor="contact-email">
                    <Input
                      id="contact-email"
                      type="email"
                      value={values.contactEmail}
                      onChange={(e) => set('contactEmail', e.target.value)}
                      required
                    />
                  </Row>
                  <Row label={t('Téléphone')} htmlFor="contact-phone">
                    <Input
                      id="contact-phone"
                      type="tel"
                      value={values.contactPhone}
                      onChange={(e) => set('contactPhone', e.target.value)}
                      required
                    />
                  </Row>
                  <Row label="WhatsApp" hint={tr('Facultatif', 'Optional')} htmlFor="contact-whatsapp">
                    <Input
                      id="contact-whatsapp"
                      type="tel"
                      value={values.contactWhatsapp}
                      onChange={(e) => set('contactWhatsapp', e.target.value)}
                      placeholder="+237 6 99 00 00 00"
                    />
                  </Row>
                  <Row label={t('Adresse')} htmlFor="contact-address">
                    <Input
                      id="contact-address"
                      value={values.contactAddress}
                      onChange={(e) => set('contactAddress', e.target.value)}
                    />
                  </Row>
                </Group>
              </>
            )}

            {section === 'email' && (
              <>
                <div className="px-1">
                  <h2 className="text-xl font-semibold tracking-tight">
                    {tr('Notifications par e-mail', 'Email notifications')}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {tr(
                      'Choisissez le service qui envoie les e-mails du site, puis renseignez ses identifiants.',
                      'Choose the service that sends the site’s emails, then fill in its credentials.'
                    )}
                  </p>
                </div>

                <Group>
                  {EMAIL_PROVIDERS.map((provider) => {
                    const active = values.emailProvider === provider.id
                    return (
                      <button
                        key={provider.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => set('emailProvider', provider.id)}
                        className={cn(
                          'flex w-full items-start gap-4 px-5 py-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/40 motion-reduce:transition-none',
                          active ? 'bg-muted/50' : 'hover:bg-muted/30'
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors',
                            active
                              ? 'border-primary bg-primary text-primary-foreground'
                              : 'border-muted-foreground/30'
                          )}
                        >
                          {active && <Check className="size-3" strokeWidth={3} />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-medium text-foreground">
                              {provider.title}
                            </span>
                            {providerReady[provider.id] && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                                <Check className="size-3" />
                                {tr('Configuré', 'Configured')}
                              </span>
                            )}
                            {active &&
                              !providerReady[provider.id] &&
                              provider.id !== 'supabase' && (
                                <span className="rounded-full bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                                  {tr('Clé manquante', 'Key missing')}
                                </span>
                              )}
                          </span>
                          <span className="mt-1 block text-xs leading-5 text-muted-foreground">
                            {tr(provider.descriptionFr, provider.descriptionEn)}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </Group>

                <Group>
                  <ToggleRow
                    id="email-notifications"
                    title={t('Activer les alertes e-mail')}
                    description={t('Recevoir un e-mail lors d’une nouvelle demande.')}
                    checked={values.emailNotificationsEnabled}
                    onChange={(checked) => set('emailNotificationsEnabled', checked)}
                  />
                  <Row label={t('E-mail qui reçoit les alertes')} htmlFor="notification-email">
                    <Input
                      id="notification-email"
                      type="email"
                      value={values.notificationEmail}
                      onChange={(e) => set('notificationEmail', e.target.value)}
                      placeholder="admin@votre-agence.cm"
                    />
                  </Row>
                </Group>

                {values.emailProvider === 'supabase' && (
                  <div
                    role="status"
                    className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-black/5 dark:ring-white/10"
                  >
                    <p className="text-sm font-medium text-foreground">
                      {tr('Envoi via Supabase', 'Sending via Supabase')}
                    </p>
                    <p className="mt-1.5 text-sm leading-6 text-muted-foreground">
                      {values.supabaseEmailConfigured
                        ? tr(
                            'Supabase envoie les e-mails avec la configuration intégrée du projet. Aucune clé API n’est nécessaire.',
                            'Supabase sends the emails with the project’s built-in configuration. No API key needed.'
                          )
                        : tr(
                            'Configurez un expéditeur SMTP dans Supabase (Authentication → SMTP) pour un envoi fiable, sinon choisissez Resend ou Brevo.',
                            'Configure an SMTP sender in Supabase (Authentication → SMTP) for reliable delivery, otherwise pick Resend or Brevo.'
                          )}
                    </p>
                    <a
                      href="https://supabase.com/docs/guides/auth/auth-smtp"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      {tr('Documentation SMTP Supabase', 'Supabase SMTP docs')}
                      <ExternalLink className="size-3.5" />
                    </a>
                  </div>
                )}

                {values.emailProvider === 'resend' && (
                  <Group>
                    <Row
                      label={t('Adresse d’envoi vérifiée')}
                      hint={t('Vérifiez votre domaine dans Resend avant l’envoi en production.')}
                      htmlFor="resend-from"
                    >
                      <Input
                        id="resend-from"
                        type="email"
                        value={values.resendFrom}
                        onChange={(e) => set('resendFrom', e.target.value)}
                        placeholder="notifications@votre-domaine.cm"
                      />
                    </Row>
                    <Row label={t('Clé API Resend')} htmlFor="resend-key">
                      <SecretField
                        id="resend-key"
                        value={values.resendApiKey}
                        configured={values.resendApiKeyConfigured}
                        clear={values.clearResendApiKey}
                        placeholder="re_..."
                        onValue={(value) => set('resendApiKey', value)}
                        onClear={(clear) => set('clearResendApiKey', clear)}
                        {...secretLabels}
                      />
                      <a
                        href="https://resend.com/api-keys"
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      >
                        {t('Créer une clé Resend')}
                        <ExternalLink className="size-3.5" />
                      </a>
                    </Row>
                  </Group>
                )}

                {values.emailProvider === 'brevo' && (
                  <Group>
                    <Row
                      label={tr('Adresse d’expédition', 'Sender address')}
                      hint={tr(
                        'Vérifiez cette adresse comme expéditeur dans Brevo (Expéditeurs & IP) avant l’envoi en production.',
                        'Verify this address as a sender in Brevo (Senders & IP) before sending in production.'
                      )}
                      htmlFor="brevo-from"
                    >
                      <Input
                        id="brevo-from"
                        type="email"
                        value={values.resendFrom}
                        onChange={(e) => set('resendFrom', e.target.value)}
                        placeholder="notifications@votre-domaine.cm"
                      />
                    </Row>
                    <Row label={tr('Clé API Brevo', 'Brevo API key')} htmlFor="brevo-key">
                      <SecretField
                        id="brevo-key"
                        value={values.brevoApiKey}
                        configured={values.brevoApiKeyConfigured}
                        clear={values.clearBrevoApiKey}
                        placeholder="xkeysib-..."
                        onValue={(value) => set('brevoApiKey', value)}
                        onClear={(clear) => set('clearBrevoApiKey', clear)}
                        {...secretLabels}
                      />
                      <a
                        href="https://app.brevo.com/settings/keys/api"
                        target="_blank"
                        rel="noreferrer"
                        className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      >
                        {tr('Créer une clé Brevo', 'Create a Brevo key')}
                        <ExternalLink className="size-3.5" />
                      </a>
                    </Row>
                  </Group>
                )}
              </>
            )}

            {section === 'sms' && (
              <>
                <div className="px-1">
                  <h2 className="text-xl font-semibold tracking-tight">
                    {t('Notifications par SMS')}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t('Utilisez votre compte Relay Kola pour les alertes au Cameroun.')}
                  </p>
                </div>
                <Group>
                  <ToggleRow
                    id="sms-notifications"
                    title={t('Activer les alertes SMS')}
                    description={t('Recevoir un SMS lors d’une nouvelle demande.')}
                    checked={values.smsNotificationsEnabled}
                    onChange={(checked) => set('smsNotificationsEnabled', checked)}
                  />
                  <Row label={t('Numéro qui reçoit les alertes')} htmlFor="notification-phone">
                    <Input
                      id="notification-phone"
                      type="tel"
                      value={values.notificationPhone}
                      onChange={(e) => set('notificationPhone', e.target.value)}
                      placeholder="+237 6 99 00 00 00"
                    />
                  </Row>
                  <Row
                    label={t('Clé API Relay Kola')}
                    hint={t('Les SMS sont facturés par Relay Kola selon le solde de votre compte.')}
                    htmlFor="relaykola-key"
                  >
                    <SecretField
                      id="relaykola-key"
                      value={values.relaykolaApiKey}
                      configured={values.relaykolaApiKeyConfigured}
                      clear={values.clearRelaykolaApiKey}
                      placeholder={t('Saisissez la clé depuis votre compte Relay Kola')}
                      onValue={(value) => set('relaykolaApiKey', value)}
                      onClear={(clear) => set('clearRelaykolaApiKey', clear)}
                      {...secretLabels}
                    />
                    <a
                      href="https://www.relaykola.com/"
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                    >
                      {t('Ouvrir Relay Kola')}
                      <ExternalLink className="size-3.5" />
                    </a>
                  </Row>
                </Group>
              </>
            )}

            {section === 'socials' && (
              <>
                <div className="px-1">
                  <h2 className="text-xl font-semibold tracking-tight">
                    {t('Réseaux sociaux')}
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {t('Affichés en bas de chaque page du site. Laissez vide pour masquer un réseau.')}
                  </p>
                </div>
                <Group>
                  {(
                    [
                      ['socialFacebook', 'Facebook', 'https://facebook.com/…'],
                      ['socialInstagram', 'Instagram', 'https://instagram.com/…'],
                      ['socialTwitter', 'X (Twitter)', 'https://x.com/…'],
                      ['socialLinkedin', 'LinkedIn', 'https://linkedin.com/company/…'],
                      ['socialYoutube', 'YouTube', 'https://youtube.com/@…'],
                      ['socialTiktok', 'TikTok', 'https://tiktok.com/@…'],
                    ] as const
                  ).map(([key, label, placeholder]) => (
                    <Row key={key} label={label} htmlFor={key}>
                      <Input
                        id={key}
                        type="url"
                        placeholder={placeholder}
                        value={values[key]}
                        onChange={(event) => set(key, event.target.value)}
                      />
                    </Row>
                  ))}
                </Group>
              </>
            )}
          </div>
        </div>

        <div className="sticky bottom-0 -mx-4 border-t bg-background/80 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {dirty
                ? tr('Modifications non enregistrées', 'Unsaved changes')
                : t('Les clés API sont chiffrées avant leur stockage.')}
            </p>
            <div className="flex items-center gap-2">
              {dirty && (
                <Button
                  type="button"
                  variant="ghost"
                  className="h-10 rounded-full px-4"
                  disabled={saving}
                  onClick={() => setDraft(null)}
                >
                  {tr('Annuler', 'Discard')}
                </Button>
              )}
              <Button
                type="submit"
                className="h-10 rounded-full px-6 font-semibold"
                disabled={saving || !dirty}
              >
                {saving && <Loader2 className="size-4 animate-spin" />}
                {saving ? t('Enregistrement...') : t('Enregistrer')}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </div>
  )
}