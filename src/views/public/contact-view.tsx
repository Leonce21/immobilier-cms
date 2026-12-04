// src/views/public/contact-view.tsx
'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import {
  CheckCircle2,
  ChevronRight,
  Loader2,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useSiteSettings } from '@/hooks/use-site-settings'
import { useTranslation } from '@/lib/i18n'

const surface =
  'rounded-3xl bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_40px_rgba(0,0,0,0.05)] ring-1 ring-black/5 dark:ring-white/10'

interface ContactRowProps {
  icon: ReactNode
  tint: string
  label: string
  value: string
  href: string
  external?: boolean
}

function ContactRow({ icon, tint, label, value, href, external }: ContactRowProps) {
  return (
    <a
      href={href}
      target={external ? '_blank' : undefined}
      rel={external ? 'noopener noreferrer' : undefined}
      className="group flex items-center gap-4 px-5 py-4 outline-none transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 motion-reduce:transition-none"
    >
      <span
        className={`flex size-10 shrink-0 items-center justify-center rounded-[11px] text-white ${tint}`}
      >
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs text-muted-foreground">{label}</span>
        <span className="block truncate text-[15px] font-medium">{value}</span>
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" />
    </a>
  )
}

export function ContactView() {
  const { t, locale } = useTranslation()
  const tr = (fr: string, en: string) => (locale === 'fr' ? fr : en)
  const settings = useSiteSettings()
  const whatsappNumber = settings.contactWhatsapp.replace(/\D/g, '')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  const submit = async (event: FormEvent) => {
    event.preventDefault()
    if (!name.trim() || !email.trim() || !subject.trim() || !message.trim()) {
      toast.error(t('Veuillez remplir tous les champs.'))
      return
    }
    setSubmitting(true)
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject,website, message }),
      })
      if (!response.ok) throw new Error('request failed')

      const payload: { whatsappUrl?: unknown } | null = await response
        .json()
        .catch(() => null)

      const whatsappUrl =
        typeof payload?.whatsappUrl === 'string' ? payload.whatsappUrl : null

      setName('')
      setEmail('')
      setPhone('')
      setSubject('')
      setMessage('')

      // WhatsApp channel ON → open chat immediately (no extra button)
      if (whatsappUrl) {
        window.location.assign(whatsappUrl)
        return
      }

      // WhatsApp channel OFF → local success screen only
      setSent(true)
    } catch {
      toast.error(t('Une erreur est survenue. Veuillez réessayer.'))
    } finally {
      setSubmitting(false)
    }
  }

  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    settings.contactAddress
  )}`

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-20 pt-12 sm:px-6 sm:pt-16">
      <header className="mx-auto max-w-2xl text-center">
        <h1 className="font-display text-4xl leading-[1.05] sm:text-5xl">
          {t('Contactez-nous')}
        </h1>
        <p className="mt-4 text-lg leading-7 text-muted-foreground">
          {t('Une question, un projet immobilier ? Notre équipe vous répond.')}
        </p>
      </header>

      <div className="mt-12 grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <section className={`${surface} p-6 sm:p-9`}>
          {sent ? (
            <div
              role="status"
              className="flex min-h-[420px] flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-300"
            >
              <span className="flex size-16 items-center justify-center rounded-full bg-primary/10 text-primary">
                <CheckCircle2 className="size-8" />
              </span>
              <h2 className="mt-6 text-2xl font-semibold tracking-tight">
                {tr('Message envoyé', 'Message sent')}
              </h2>
              <p className="mt-2 max-w-xs text-[15px] leading-6 text-muted-foreground">
                {t('Nous reviendrons vers vous sous 24h.')}
              </p>
              <Button
                variant="outline"
                className="mt-6 h-11 rounded-full px-6"
                onClick={() => setSent(false)}
              >
                {tr('Envoyer un autre message', 'Send another message')}
              </Button>
            </div>
          ) : (
            <>
              <h2 className="text-2xl font-semibold tracking-tight">
                {t('Envoyez un message')}
              </h2>
              <form onSubmit={submit} className="mt-6 space-y-5">
                <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
  <label>
    Ne pas remplir
    <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
  </label>
</div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="c-name">{t('Nom')} *</Label>
                    <Input
                      id="c-name"
                      autoComplete="name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      maxLength={100}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="c-email">{t('Email')} *</Label>
                    <Input
                      id="c-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      maxLength={254}
                      required
                    />
                  </div>
                </div>
                <div>
                  <Label htmlFor="c-phone">{t('Téléphone (facultatif)')}</Label>
                  <Input
                    id="c-phone"
                    type="tel"
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    maxLength={40}
                    placeholder="+237 6 99 00 00 00"
                  />
                </div>
                <div>
                  <Label htmlFor="c-subject">{t('Sujet')} *</Label>
                  <Input
                    id="c-subject"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    maxLength={200}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="c-message">{t('Message')} *</Label>
                  <Textarea
                    id="c-message"
                    rows={5}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={5000}
                    className="min-h-36"
                    required
                  />
                </div>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-12 w-full rounded-full text-[15px] font-semibold"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" />
                      {t('Envoi...')}
                    </>
                  ) : (
                    <>
                      <Send className="size-4" />
                      {t('Envoyer le message')}
                    </>
                  )}
                </Button>
              </form>
            </>
          )}
        </section>

        <aside className={`${surface} overflow-hidden`}>
          <div className="px-5 pb-3 pt-6 sm:px-6">
            <h2 className="text-2xl font-semibold tracking-tight">
              {settings.contactName}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {t('Nous reviendrons vers vous sous 24h.')}
            </p>
          </div>
          <div className="divide-y border-t">
            <ContactRow
              icon={<Phone className="size-5" />}
              tint="bg-[#34c759]"
              label={t('Téléphone')}
              value={settings.contactPhone}
              href={`tel:${settings.contactPhone.replace(/[^\d+]/g, '')}`}
            />
            {whatsappNumber && (
              <ContactRow
                icon={<MessageCircle className="size-5" />}
                tint="bg-[#25d366]"
                label="WhatsApp"
                value={settings.contactWhatsapp}
                href={`https://wa.me/${whatsappNumber}`}
                external
              />
            )}
            <ContactRow
              icon={<Mail className="size-5" />}
              tint="bg-[#0a84ff]"
              label={t('Email')}
              value={settings.contactEmail}
              href={`mailto:${settings.contactEmail}`}
            />
            <ContactRow
              icon={<MapPin className="size-5" />}
              tint="bg-[#ff3b30]"
              label={t('Adresse')}
              value={settings.contactAddress}
              href={mapsHref}
              external
            />
          </div>
        </aside>
      </div>
    </div>
  )
}