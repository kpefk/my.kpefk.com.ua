'use client'

import { Skeleton } from '@/components/ui/skeleton'

import { useStudentStatusHistory } from '../api'
import { formatDate, type StudentStatusHistoryDto } from '../types'

function periodLabel(entry: StudentStatusHistoryDto): string {
  const from = formatDate(entry.dateBegin)
  return entry.dateEnd ? `${from} — ${formatDate(entry.dateEnd)}` : `з ${from}`
}

/** Деталі запису: причина відрахування, підстава відпустки чи поновлення, коментар. */
function entryDetails(entry: StudentStatusHistoryDto): string[] {
  return [
    entry.expelEducationTypeName && `Причина: ${entry.expelEducationTypeName}`,
    entry.academicLeaveTypeName && `Підстава: ${entry.academicLeaveTypeName}`,
    entry.reinstatementReason && `Поновлення: ${entry.reinstatementReason}`,
    entry.description,
  ].filter((v): v is string => Boolean(v))
}

/** Історія статусів навчання з ЄДЕБО: зарахування, переведення, відпустки, відрахування. */
export function StudentStatusHistory({ studentId }: { studentId: string }) {
  const { data, isLoading, error } = useStudentStatusHistory(studentId)

  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }

  if (error) {
    return <p className="text-sm text-muted-foreground">Не вдалося завантажити історію статусів.</p>
  }

  if (!data?.length) {
    return (
      <p className="text-sm text-muted-foreground">
        Історію ще не отримано з ЄДЕБО — вона з’явиться після найближчої синхронізації.
      </p>
    )
  }

  return (
    <ol className="space-y-3 border-l border-border pl-4">
      {data.map((entry) => (
        <li key={entry.id} className="space-y-0.5">
          <p className="text-sm font-medium">{entry.historyTypeName ?? `Статус ${entry.historyTypeId}`}</p>
          <p className="text-xs text-muted-foreground">{periodLabel(entry)}</p>
          {entryDetails(entry).map((line) => (
            <p key={line} className="text-xs break-words">
              {line}
            </p>
          ))}
        </li>
      ))}
    </ol>
  )
}
