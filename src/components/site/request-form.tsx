'use client'

import { useState } from 'react'
import { Loader2, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useTranslation } from '@/lib/i18n'

interface RequestFormProps {
  propertyId?: string | null
  compact?: boolean
  autoFocus?: boolean
  onDone?: () => void
}

export function RequestForm({
  propertyId,
  compact,
  autoFocus = false,
  onDone,
}: RequestFormProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [website, setWebsite] = useState('')
  const [message, setMessage] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name || !email || !phone || !message) {
      toast.error(t('Veuillez remplir tous les champs obligatoires.'))
      return
    }
    setSubmitting(true)
    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: propertyId || null,
          name,
          email,
          website,
          phone,
          message,
        }),
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(t(err.error || 'Erreur'))
      }
      toast.success(t('Votre demande a bien été envoyée. Nous vous contacterons rapidement.'))
      setName('')
      setEmail('')
      setPhone('')
      setMessage('')
      onDone?.()
    } catch (error) {
      toast.error(
        error instanceof Error ? t(error.message) : t('Une erreur est survenue.')
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className={compact ? 'space-y-3' : 'space-y-4'}>
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
  <label>
    Ne pas remplir
    <input tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
  </label>
</div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="rq-name" className="text-xs">
            {t('Nom complet')} *
          </Label>
          <Input
            id="rq-name"
            autoFocus={autoFocus}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Jean Kamga"
            required
          />
        </div>
        <div>
          <Label htmlFor="rq-phone" className="text-xs">
            {t('Téléphone')} *
          </Label>
          <Input
            id="rq-phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+237 6 99 00 00 00"
            required
          />
        </div>
      </div>
      <div>
        <Label htmlFor="rq-email" className="text-xs">
          {t('Email')} *
        </Label>
        <Input
          id="rq-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="vous@exemple.com"
          required
        />
      </div>
      <div>
        <Label htmlFor="rq-message" className="text-xs">
          {t('Message')} *
        </Label>
        <Textarea
          id="rq-message"
          rows={compact ? 3 : 5}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={
            propertyId
              ? t('Je suis intéressé par ce bien, merci de me recontacter.')
              : t('Décrivez le bien que vous recherchez : type, ville, quartier, budget...')
          }
          required
        />
      </div>
      <Button type="submit" disabled={submitting} className="w-full sm:w-auto">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            {t('Envoi...')}
          </>
        ) : (
          <>
            <Send className="h-4 w-4" />
            {t('Envoyer ma demande')}
          </>
        )}
      </Button>
    </form>
  )
}
