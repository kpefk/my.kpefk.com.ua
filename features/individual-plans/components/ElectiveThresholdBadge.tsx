'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { useElectiveThreshold } from '../api'

interface ElectiveThresholdBadgeProps {
  versionId: string
}

const percentFormat = new Intl.NumberFormat('uk-UA', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
})

export function ElectiveThresholdBadge({ versionId }: ElectiveThresholdBadgeProps) {
  const { data, isLoading } = useElectiveThreshold(versionId)

  if (isLoading) return <Skeleton className="h-4 w-40" />
  if (!data) return null

  return (
    <span
      className={cn(
        'inline-flex cursor-help items-center gap-2 whitespace-nowrap text-sm',
        data.isValid ? 'text-muted-foreground' : 'text-destructive',
      )}
      title={`${data.message}\nВибіркова: ${data.electiveEcts} ЄКТС / Загалом: ${data.totalEcts} ЄКТС`}
    >
      <span
        aria-hidden
        className={cn('size-2 rounded-full', data.isValid ? 'bg-foreground/70' : 'bg-destructive')}
      />
      Вибіркова частина{' '}
      <span className="tabular-nums">{percentFormat.format(data.percentage)} %</span>
    </span>
  )
}
