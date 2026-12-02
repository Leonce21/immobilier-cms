'use client'

import Image from 'next/image'
import { Building2 } from 'lucide-react'
import { useSiteSettings } from '@/hooks/use-site-settings'
import { getPublicMediaUrl } from '@/lib/media'
import { cn } from '@/lib/utils'

/** Admin-managed logo; falls back to the building icon when none is uploaded. */
export function BrandLogo({ className }: { className?: string }) {
  const { logoPath } = useSiteSettings()
  const src = logoPath ? getPublicMediaUrl(logoPath) : null

  return (
    <span
      className={cn(
        'flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-lg',
        src
          ? 'bg-card ring-1 ring-border'
          : 'bg-primary text-primary-foreground shadow-sm',
        className
      )}
    >
      {src ? (
        <Image
          src={src}
          alt=""
          width={80}
          height={80}
          unoptimized
          className="size-full object-contain p-0.5"
        />
      ) : (
        <Building2 className="size-5" aria-hidden="true" />
      )}
    </span>
  )
}