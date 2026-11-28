import { BriefcaseBusiness } from 'lucide-react'

import { cn } from '@/lib/utils'

import { describePractice, type PracticePeriodDto } from '../types'

/** Позначка в заголовку дня: група цього дня на практиці (увесь день або частина). */
export function PracticeDayBadge({ practice }: { practice: PracticePeriodDto }) {
  const partial = practice.mode === 'PARTIAL_DAY'
  return (
    <div
      className="mt-1 inline-flex items-center gap-1 rounded bg-sky-500/10 px-1.5 py-0.5 text-[11px] font-medium text-sky-700 dark:text-sky-300"
      title={`${practice.practiceName}: ${describePractice(practice)}`}
    >
      <BriefcaseBusiness className="size-3" strokeWidth={2} />
      {partial ? `Практика, пари ${practice.slotFrom}–${practice.slotTo}` : 'Практика'}
    </div>
  )
}

/**
 * Клітинка, яку цього дня забирає практика: заняття тижневого шаблону лишається
 * видимим (його можна редагувати), але приглушене — у цю дату воно не відбудеться.
 */
export function PracticeCellShade({
  practice,
  children,
  className,
}: {
  practice: PracticePeriodDto | undefined
  children: React.ReactNode
  className?: string
}) {
  if (!practice) return <>{children}</>
  return (
    <div
      className={cn(
        'relative h-full rounded-md bg-[repeating-linear-gradient(135deg,transparent_0_6px,var(--color-muted)_6px_7px)]',
        className,
      )}
      title={`${practice.practiceName} — у цей день заняття не проводиться`}
    >
      <div className="pointer-events-none absolute inset-x-0 top-0 z-[1] px-1.5 pt-0.5 text-[10px] font-medium text-sky-700 dark:text-sky-300">
        Практика
      </div>
      <div className="h-full pt-3.5 opacity-40">{children}</div>
    </div>
  )
}
