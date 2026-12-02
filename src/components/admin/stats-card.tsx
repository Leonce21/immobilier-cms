// src/components/admin/stats-card.tsx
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
        'group w-full rounded-2xl text-left outline-none transition-all duration-200 hover:-translate-y-0.5 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 motion-reduce:transform-none motion-reduce:transition-none',
        className
      )}
    >
      <Card className="relative h-full gap-0 overflow-hidden rounded-2xl border-0 p-5 shadow-sm ring-1 ring-black/5 transition-shadow group-hover:shadow-lg dark:ring-white/10">
        {/* top hairline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/10 to-transparent"
        />
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              {label}
            </div>
            {loading ? (
              <div className="mt-3 h-9">
                <Skeleton className="h-8 w-20" />
              </div>
            ) : (
              <div className="mt-2 text-[2rem] font-semibold leading-none tracking-tight tabular-nums">
                {value}
              </div>
            )}
            {hint &&
              (loading ? (
                <Skeleton className="mt-3 h-3 w-28" />
              ) : (
                <div className="mt-2 truncate text-xs text-muted-foreground">{hint}</div>
              ))}
          </div>
          <div
            className={cn(
              'flex size-11 shrink-0 items-center justify-center rounded-xl shadow-sm transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100',
              iconClassName ?? 'bg-gradient-to-br from-blue-500 to-blue-700 text-white'
            )}
          >
            <Icon className="size-5" />
          </div>
        </div>
      </Card>
    </button>
  )
}