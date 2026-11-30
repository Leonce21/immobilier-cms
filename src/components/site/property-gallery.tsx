'use client'

import Image from 'next/image'
import { createPortal } from 'react-dom'
import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Expand, Play, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { getPublicMediaUrl, isVideoMediaPath } from '@/lib/media'
import { useTranslation } from '@/lib/i18n'

interface PropertyGalleryProps {
  images: string[]
  alt: string
}

const FALLBACK =
  'https://images.unsplash.com/photo-1568605114967-8130fde4f5f5?w=1200&q=80'

const mediaUrl = (path: string) =>
  path.startsWith('http') ? path : getPublicMediaUrl(path)

const arrowClass =
  'flex h-11 w-11 items-center justify-center rounded-full bg-background/80 text-foreground shadow-md backdrop-blur transition hover:bg-background active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-reduce:transition-none'

export function PropertyGallery({ images, alt }: PropertyGalleryProps) {
  const { t } = useTranslation()
  const list = images && images.length > 0 ? images : [FALLBACK]
  const count = list.length
  const [index, setIndex] = useState(0)
  const [lightbox, setLightbox] = useState(false)
  const pointerStart = useRef<number | null>(null)
  const stripRef = useRef<HTMLDivElement>(null)

  const active = Math.min(index, count - 1)
  const current = list[active]
  const currentIsVideo = isVideoMediaPath(current)

  const go = useCallback(
    (direction: 1 | -1) =>
      setIndex((value) => (value + direction + count) % count),
    [count]
  )

  // Keep the active thumbnail centred inside the strip (without scrolling the page)
  useEffect(() => {
    const strip = stripRef.current
    const el = strip?.children[active] as HTMLElement | undefined
    if (!strip || !el) return
    strip.scrollTo({
      left: el.offsetLeft - (strip.clientWidth - el.clientWidth) / 2,
      behavior: 'smooth',
    })
  }, [active])

  // Lightbox: Escape / arrows + body scroll lock
  useEffect(() => {
    if (!lightbox) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setLightbox(false)
      if (event.key === 'ArrowLeft') go(-1)
      if (event.key === 'ArrowRight') go(1)
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [lightbox, go])

  const isControl = (target: EventTarget) =>
    target instanceof HTMLElement && !!target.closest('button, video')

  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={alt}
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft') go(-1)
          if (event.key === 'ArrowRight') go(1)
        }}
        onPointerDown={(event) => {
          pointerStart.current = isControl(event.target) ? null : event.clientX
        }}
        onPointerUp={(event) => {
          if (pointerStart.current === null) return
          const dx = event.clientX - pointerStart.current
          pointerStart.current = null
          if (Math.abs(dx) > 48 && count > 1) go(dx < 0 ? 1 : -1)
          else if (Math.abs(dx) <= 8 && !currentIsVideo) setLightbox(true)
        }}
        onPointerCancel={() => {
          pointerStart.current = null
        }}
        className="group relative aspect-[4/3] w-full touch-pan-y select-none overflow-hidden rounded-[2rem] bg-muted shadow-xl shadow-black/5 ring-1 ring-black/5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div key={current} className="absolute inset-0 animate-in fade-in duration-300">
          {currentIsVideo ? (
            <video
              src={mediaUrl(current)}
              controls
              playsInline
              preload="metadata"
              className="h-full w-full bg-black object-contain"
              aria-label={`${alt} — ${t('Vidéo')}`}
            />
          ) : (
            <>
              <Image
                fill
                unoptimized
                aria-hidden="true"
                alt=""
                src={mediaUrl(current)}
                className="scale-125 object-cover opacity-70 blur-2xl"
              />
              <Image
                fill
                unoptimized
                priority
                sizes="(max-width: 1024px) 100vw, 60vw"
                src={mediaUrl(current)}
                alt={`${alt} ${active + 1}`}
                className="object-contain"
              />
            </>
          )}
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(-1)}
              aria-label={t('Image précédente')}
              className={cn(
                arrowClass,
                'absolute left-3 top-1/2 -translate-y-1/2 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100'
              )}
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(1)}
              aria-label={t('Image suivante')}
              className={cn(
                arrowClass,
                'absolute right-3 top-1/2 -translate-y-1/2 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100'
              )}
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}

        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          {count > 1 && (
            <span
              aria-live="polite"
              className="rounded-full bg-background/80 px-3 py-1.5 text-xs font-semibold tabular-nums shadow-sm backdrop-blur"
            >
              {active + 1} / {count}
            </span>
          )}
          <button
            type="button"
            onClick={() => setLightbox(true)}
            aria-label={t('Plein écran')}
            className={cn(arrowClass, 'h-9 w-9')}
          >
            <Expand className="h-4 w-4" />
          </button>
        </div>
      </div>

      {count > 1 && (
        <div
          ref={stripRef}
          className="relative flex snap-x snap-mandatory gap-2 overflow-x-auto px-1 py-1.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {list.map((path, i) => (
            <button
              key={path}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${t('Afficher le média')} ${i + 1}`}
              aria-current={active === i}
              className={cn(
                'relative h-16 w-20 shrink-0 snap-center overflow-hidden rounded-xl bg-muted transition motion-reduce:transition-none',
                active === i
                  ? 'ring-2 ring-primary ring-offset-2 ring-offset-background'
                  : 'opacity-60 hover:opacity-100'
              )}
            >
              {isVideoMediaPath(path) ? (
                <>
                  <video
                    src={mediaUrl(path)}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white">
                    <Play className="h-4 w-4 fill-current" />
                  </span>
                </>
              ) : (
                <Image
                  fill
                  unoptimized
                  sizes="80px"
                  src={mediaUrl(path)}
                  alt=""
                  className="object-cover"
                />
              )}
            </button>
          ))}
        </div>
      )}

      {lightbox &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={alt}
            onClick={() => setLightbox(false)}
            className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 backdrop-blur-xl animate-in fade-in duration-200"
          >
            <button
              type="button"
              onClick={() => setLightbox(false)}
              aria-label={t('Fermer')}
              className="absolute right-4 top-4 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>

            <div
              className="relative h-[82vh] w-[92vw] max-w-6xl"
              onClick={(event) => event.stopPropagation()}
            >
              {currentIsVideo ? (
                <video
                  src={mediaUrl(current)}
                  controls
                  autoPlay
                  playsInline
                  className="h-full w-full object-contain"
                />
              ) : (
                <Image
                  fill
                  unoptimized
                  sizes="92vw"
                  src={mediaUrl(current)}
                  alt={`${alt} ${active + 1}`}
                  className="object-contain"
                />
              )}
            </div>

            {count > 1 && (
              <>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    go(-1)
                  }}
                  aria-label={t('Image précédente')}
                  className="absolute left-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation()
                    go(1)
                  }}
                  aria-label={t('Image suivante')}
                  className="absolute right-4 top-1/2 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white backdrop-blur transition hover:bg-white/20"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
                <span className="absolute bottom-5 left-1/2 -translate-x-1/2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold tabular-nums text-white backdrop-blur">
                  {active + 1} / {count}
                </span>
              </>
            )}
          </div>,
          document.body
        )}
    </div>
  )
}