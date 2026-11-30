'use client'

import { Facebook, Instagram, Linkedin, Music2, Twitter, Youtube, type LucideIcon } from 'lucide-react'
import { useSiteSettings } from '@/hooks/use-site-settings'
import { getActiveSocialNetworks, type SocialNetworkKey } from '@/lib/site-settings'
import { cn } from '@/lib/utils'

const ICONS: Record<SocialNetworkKey, LucideIcon> = {
  socialFacebook: Facebook,
  socialInstagram: Instagram,
  socialTwitter: Twitter,
  socialLinkedin: Linkedin,
  socialYoutube: Youtube,
  socialTiktok: Music2,
}

export function SocialLinks({
  className,
  size = 'md',
  label,
}: {
  className?: string
  size?: 'sm' | 'md'
  label?: string
}) {
  const settings = useSiteSettings()
  const networks = getActiveSocialNetworks(settings)
  if (networks.length === 0) return null

  const dimension = size === 'sm' ? 'size-8' : 'size-9'
  const iconSize = size === 'sm' ? 'size-3.5' : 'size-4'

  return (
    <div className={className}>
      {label ? (
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          {label}
        </p>
      ) : null}
      <div className="flex items-center gap-2">
        {networks.map((network) => {
          const Icon = ICONS[network.key]
          return (
            <a
              key={network.key}
              href={network.href}
              target="_blank"
              rel="noopener noreferrer nofollow"
              aria-label={network.label}
              title={network.label}
              className={cn(
                'flex items-center justify-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:bg-accent hover:text-foreground',
                dimension
              )}
            >
              <Icon className={iconSize} />
            </a>
          )
        })}
      </div>
    </div>
  )
}