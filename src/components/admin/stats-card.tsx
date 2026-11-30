'use client'

import { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface Props {
  label: string
  value: number | string
  hint?: string
  icon: LucideIcon
  iconClassName?: string
  loading?: boolean
  onClick: () => void
  className?: string
}

export function StatsCard({
  label,
  value,
  hint,
  icon: Icon,
  iconClassName,
  loading = false,
  onClick,
  className,
}: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'group w-full rounded-2xl text-left outline-none transition-transform duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none',
        className
      )}
    >
      <Card className="h-full gap-0 rounded-2xl p-4 shadow-sm transition-shadow group-hover:shadow-md">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
              {label}
            </div>
            {loading ? (
              <div className="mt-2 h-9">
                <Skeleton className="h-8 w-20" />
              </div>
            ) : (
              <div className="mt-1 text-3xl font-semibold tracking-tight">
                {value}
              </div>
            )}
            {hint &&
              (loading ? (
                <Skeleton className="mt-2 h-3 w-28" />
              ) : (
                <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
              ))}
          </div>
          <div
            className={cn(
              'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl',
              iconClassName ?? 'bg-primary/10 text-primary'
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </Card>
    </button>
  )
}
