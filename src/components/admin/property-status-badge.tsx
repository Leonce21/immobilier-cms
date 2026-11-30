import {
  PROPERTY_STATUS_BADGES,
  PROPERTY_STATUS_LABELS,
  type PropertyStatus,
} from '@/lib/property-status'
import { cn } from '@/lib/utils'

export function PropertyStatusBadge({
  status,
  showAvailable = false,
  className,
}: {
  status: PropertyStatus
  showAvailable?: boolean
  className?: string
}) {
  if (!showAvailable && status === 'AVAILABLE') return null
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        PROPERTY_STATUS_BADGES[status],
        className
      )}
    >
      {PROPERTY_STATUS_LABELS[status]}
    </span>
  )
}