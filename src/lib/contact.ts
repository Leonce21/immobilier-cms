import { toast } from 'sonner'
import { normalizeCameroonPhone } from '@/lib/utils'

/** Digits usable in tel: and wa.me links. Falls back to raw digits for non-Cameroon numbers. */
export function getDialDigits(raw: string | null | undefined) {
  if (!raw) return null
  const cameroon = normalizeCameroonPhone(raw)
  if (cameroon) return cameroon
  const digits = raw.replace(/\D/g, '')
  return digits.length >= 7 ? digits : null
}

export async function copyText(
  value: string,
  successMessage: string,
  errorMessage: string
) {
  try {
    await navigator.clipboard.writeText(value)
    toast.success(successMessage)
  } catch {
    toast.error(errorMessage)
  }
}