'use client'

import { ArrowLeft } from 'lucide-react'
import { useAppStore } from '@/store/app-store'
import { RequestForm } from '@/components/site/request-form'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { useTranslation } from '@/lib/i18n'

export function AddRequestView() {
  const { setView } = useAppStore()
  const { t } = useTranslation()
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setView('home')}
        className="mb-4"
      >
        <ArrowLeft className="h-4 w-4" />
        {t('Retour')}
      </Button>

      <Card className="rounded-2xl p-6 shadow-md sm:p-8">
        <h1 className="text-2xl font-bold">{t('Demander un bien')}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {t('Vous ne trouvez pas le bien que vous cherchez ? Décrivez votre besoin et notre équipe vous proposera des biens adaptés.')}
        </p>

        <div className="mt-6">
          <RequestForm propertyId={null} />
        </div>
      </Card>
    </div>
  )
}
