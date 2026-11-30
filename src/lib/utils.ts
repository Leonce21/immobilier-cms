import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import type { Locale } from '@/store/app-store'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatPrice(
  amount: number,
  isForSale = false,
  locale: Locale = 'fr'
): string {
  const formatted = new Intl.NumberFormat(
    locale === 'fr' ? 'fr-FR' : 'en-US'
  ).format(amount)
  if (locale === 'en') {
    return isForSale ? `${formatted} XAF` : `${formatted} XAF/month`
  }
  if (isForSale) return `${formatted} FCFA`
  return `${formatted} FCFA/mois`
}

export function formatDate(date: string | Date, locale: Locale = 'fr'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(d)
}

export function formatDateTime(
  date: string | Date,
  locale: Locale = 'fr'
): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat(locale === 'fr' ? 'fr-FR' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d)
}

export function normalizeCameroonPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '')
  const normalized =
    digits.length === 9 && digits.startsWith('6') ? `237${digits}` : digits

  return /^237\d{9}$/.test(normalized) ? normalized : null
}