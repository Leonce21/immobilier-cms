'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  ALLOWED_STATUS_TRANSITIONS,
  PROPERTY_STATUS_LABELS,
  type PropertyStatus,
} from '@/lib/property-status'
import { useTranslation } from '@/lib/i18n'

export function PropertyStatusDialog({
  propertyId,
  title,
  status,
  onUpdated,
}: {
  propertyId: string
  title: string
  status: PropertyStatus
  onUpdated: () => void
}) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState<PropertyStatus | null>(null)
  const [availabilityDate, setAvailabilityDate] = useState('')
  const [note, setNote] = useState('')
  const [notifyAlerts, setNotifyAlerts] = useState(true)
  const [saving, setSaving] = useState(false)

  const allowed = ALLOWED_STATUS_TRANSITIONS[status] ?? []

  const submit = async () => {
    if (!target) return
    setSaving(true)
    try {
      const response = await fetch(`/api/properties/${propertyId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: target,
          availabilityDate: availabilityDate || null,
          note: note.trim() || undefined,
          notifyAlerts: target === 'AVAILABLE' ? notifyAlerts : undefined,
        }),
      })
      const payload = await response.json().catch(() => null)
      if (!response.ok) {
        throw new Error(payload?.error ?? t('Échec du changement de statut.'))
      }
      const alerts = typeof payload?.alertsSent === 'number' ? payload.alertsSent : 0
      toast.success(
        alerts > 0
          ? t('Statut mis à jour — {count} alerte(s) envoyée(s).').replace(
              '{count}',
              String(alerts)
            )
          : t('Statut mis à jour.')
      )
      setOpen(false)
      setTarget(null)
      setAvailabilityDate('')
      setNote('')
      onUpdated()
    } catch (error) {
      toast.error(
        error instanceof Error ? t(error.message) : t('Une erreur est survenue.')
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="rounded-full"
        onClick={(event) => {
          event.stopPropagation()
          setOpen(true)
        }}
      >
        {t('Statut')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('Changer le statut')}</DialogTitle>
            <DialogDescription className="line-clamp-1">{title}</DialogDescription>
          </DialogHeader>
          <div className="flex flex-wrap gap-2">
            {allowed.map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setTarget(option)}
                className={`h-10 rounded-full border px-4 text-sm font-medium transition-colors ${
                  target === option
                    ? 'border-transparent bg-primary text-primary-foreground shadow-sm'
                    : 'border-input bg-card hover:bg-muted'
                }`}
              >
                {t(PROPERTY_STATUS_LABELS[option])}
              </button>
            ))}
          </div>
          {target === 'RENTED' || target === 'RESERVED' ? (
            <div className="space-y-1.5">
              <Label htmlFor="availability-date">{t('Remise en location prévue (optionnel)')}</Label>
              <Input
                id="availability-date"
                type="date"
                value={availabilityDate}
                onChange={(event) => setAvailabilityDate(event.target.value)}
              />
            </div>
          ) : null}
          <div className="space-y-1.5">
            <Label htmlFor="status-note">{t('Note interne (optionnel)')}</Label>
            <Input
              id="status-note"
              placeholder={t('Ex. : locataire part en décembre')}
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </div>
          {target === 'AVAILABLE' ? (
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={notifyAlerts}
                onChange={(event) => setNotifyAlerts(event.target.checked)}
                className="size-4 rounded"
              />
              {t('Notifier les personnes inscrites aux alertes')}
            </label>
          ) : null}
          <DialogFooter className="gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('Annuler')}
            </Button>
            <Button
              className="rounded-full"
              disabled={!target || saving}
              onClick={() => void submit()}
            >
              {saving && <Loader2 className="mr-2 size-4 animate-spin" />}
              {t('Appliquer')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}