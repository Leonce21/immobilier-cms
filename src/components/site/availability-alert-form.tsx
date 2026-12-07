'use client'

import { useState } from 'react'
import { BellRing, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PROPERTY_STATUS_LABELS, type PropertyStatus } from '@/lib/property-status'
import { useTranslation } from '@/lib/i18n'

const HEADLINES: Partial<Record<PropertyStatus, string>> = {
  RESERVED: 'Ce bien est actuellement sous offre.',
  RENTED: 'Ce bien est actuellement loué.',
  SOLD: 'Ce bien a été vendu.',
}

export function AvailabilityAlertForm({
  propertyId, status,
}: {
  propertyId: string
  status: PropertyStatus
}) {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [state, setState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [message, setMessage] = useState('')

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setState('loading')
    try {
      const res = await fetch('/api/availability-alerts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ propertyId, email }),
      })
      const payload = await res.json().catch(() => null)
      if (!res.ok) throw new Error(payload?.error ?? 'Erreur')
      setState('done')
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Erreur inconnue')
      setState('error')
    }
  }

  if (state === 'done') {
    return (
      <div className="rounded-3xl border border-border/60 bg-card p-6 text-center shadow-sm">
        <BellRing className="mx-auto h-6 w-6 text-primary" />
        <p className="mt-3 font-medium">{t('C’est noté.')}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {t('Vous serez alerté à {email} dès que ce bien redevient disponible.').replace(
            '{email}',
            email
          )}
        </p>
      </div>
    )
  }

  const headline =
    HEADLINES[status] ??
    t('Ce bien est actuellement {status}.').replace(
      '{status}',
      t(PROPERTY_STATUS_LABELS[status])
    )

  return (
    <form onSubmit={submit} className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm">
      <p className="font-display text-lg font-semibold tracking-tight">
        {t(headline)}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        {t('Laissez votre e-mail pour être alerté dès sa remise en location ou sa remise en vente.')}
      </p>
      <div className="mt-4 flex gap-2">
        <Input
          type="email" required placeholder={t('Adresse e-mail')}
          value={email} onChange={(e) => setEmail(e.target.value)}
          className="rounded-full"
        />
        <Button type="submit" disabled={state === 'loading'} className="shrink-0 rounded-full">
          {state === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : t('M’alerter')}
        </Button>
      </div>
      {state === 'error' ? <p className="mt-2 text-sm text-destructive">{t(message)}</p> : null}
    </form>
  )
}