'use client'

import { useState } from 'react'
import { BellRing, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PROPERTY_STATUS_LABELS, type PropertyStatus } from '@/lib/property-status'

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
        <p className="mt-3 font-medium">C’est noté.</p>
        <p className="mt-1 text-sm text-muted-foreground">Vous serez alerté à {email} dès que ce bien redevient disponible.</p>
      </div>
    )
  }

  return (
    <form onSubmit={submit} className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm">
      <p className="font-display text-lg font-semibold tracking-tight">
        {HEADLINES[status] ?? `Ce bien est ${PROPERTY_STATUS_LABELS[status].toLowerCase()}.`}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">
        Laissez votre e-mail pour être alerté dès sa remise en location ou sa remise en vente.
      </p>
      <div className="mt-4 flex gap-2">
        <Input
          type="email" required placeholder="vous@exemple.cm"
          value={email} onChange={(e) => setEmail(e.target.value)}
          className="rounded-full"
        />
        <Button type="submit" disabled={state === 'loading'} className="shrink-0 rounded-full">
          {state === 'loading' ? <Loader2 className="h-4 w-4 animate-spin" /> : 'M’alerter'}
        </Button>
      </div>
      {state === 'error' ? <p className="mt-2 text-sm text-destructive">{message}</p> : null}
    </form>
  )
}