// src/lib/site-settings.ts
export interface PublicSiteSettings {
  contactName: string
  contactEmail: string
  contactPhone: string
  contactAddress: string
  contactWhatsapp: string
  /** Storage path inside the property-media bucket ('' = use the default icon). */
  logoPath: string
  socialFacebook: string
  socialInstagram: string
  socialTwitter: string
  socialLinkedin: string
  socialYoutube: string
  socialTiktok: string
}

export const DEFAULT_SITE_SETTINGS: PublicSiteSettings = {
  contactName: 'Immobilier.cm',
  contactEmail: 'contact@immobilier.cm',
  contactPhone: '+237 6 99 00 00 00',
  contactAddress: 'Boulevard de la Liberté, Douala',
  contactWhatsapp: '',
  logoPath: '',
  socialFacebook: '',
  socialInstagram: '',
  socialTwitter: '',
  socialLinkedin: '',
  socialYoutube: '',
  socialTiktok: '',
}

export const SOCIAL_NETWORKS = [
  { key: 'socialFacebook',  label: 'Facebook',  icon: 'facebook'  },
  { key: 'socialInstagram', label: 'Instagram', icon: 'instagram' },
  { key: 'socialTwitter',   label: 'Twitter / X', icon: 'twitter' },
  { key: 'socialLinkedin',  label: 'LinkedIn',  icon: 'linkedin'  },
  { key: 'socialYoutube',   label: 'YouTube',   icon: 'youtube'   },
  { key: 'socialTiktok',    label: 'TikTok',    icon: 'tiktok'    },
] as const

export type SocialNetworkKey = (typeof SOCIAL_NETWORKS)[number]['key']

export function getActiveSocialNetworks(settings: PublicSiteSettings) {
  return SOCIAL_NETWORKS.filter((network) => {
    const value = settings[network.key]
    return typeof value === 'string' && value.trim().length > 0
  }).map((network) => ({
    ...network,
    href: (settings[network.key] as string).trim(),
  }))
}