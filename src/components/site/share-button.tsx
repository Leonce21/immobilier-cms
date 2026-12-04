'use client'

import { Facebook, Link2, MessageCircle, Share2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { copyText } from '@/lib/contact'
import { useTranslation } from '@/lib/i18n'

export function ShareButton({ path, title }: { path: string; title: string }) {
  const { t } = useTranslation()
  const absolute = () => `${window.location.origin}${path}`
  const open = (href: string) => window.open(href, '_blank', 'noopener,noreferrer')

  const copy = () =>
    copyText(absolute(), t('Lien copié dans le presse-papiers.'), t('Le lien n’a pas pu être copié.'))

  const share = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title, url: absolute() })
        return
      } catch (error) {
        if (error instanceof DOMException && error.name === 'AbortError') return
      }
    }
    await copy()
  }

  return (
    <div role="group" aria-label={t('Partager ce bien')} className="mt-5 flex flex-wrap items-center gap-2">
      <Button type="button" variant="outline" size="sm" className="h-9 rounded-full px-3.5" onClick={() => void share()}>
        <Share2 /> {t('Partager')}
      </Button>
      <Button type="button" variant="outline" size="sm" className="h-9 rounded-full px-3.5"
        onClick={() => open(`https://wa.me/?text=${encodeURIComponent(`${title} — ${absolute()}`)}`)}>
        <MessageCircle /> WhatsApp
      </Button>
      <Button type="button" variant="outline" size="sm" className="h-9 rounded-full px-3.5"
        onClick={() => open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(absolute())}`)}>
        <Facebook /> Facebook
      </Button>
      <Button type="button" variant="outline" size="sm" className="h-9 rounded-full px-3.5" onClick={() => void copy()}>
        <Link2 /> {t('Copier le lien')}
      </Button>
    </div>
  )
}