'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { StatusMark } from '@/components/common/status-mark'
import { LESSON_TYPE_LABELS } from '@/features/schedule/types'

import { useStudentAttendance } from '../api'
import {
  formatRate,
  isLowRate,
  periodLabel,
  RateBar,
  StatTile,
  type AttendancePeriod,
} from './attendance-ui'

const MISSES_SHOWN = 30

interface StudentAttendanceTabProps {
  groupId: string
  studentId: string
  period: AttendancePeriod
  enabled: boolean
}

/** Вкладка «Відвідуваність» у картці студента. */
export function StudentAttendanceTab({
  groupId,
  studentId,
  period,
  enabled,
}: StudentAttendanceTabProps) {
  const { data, isLoading, isError } = useStudentAttendance(groupId, studentId, period, enabled)

  if (isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (isError || !data) {
    return <p className="text-sm text-muted-foreground">Не вдалося завантажити відвідуваність</p>
  }

  if (data.totals.total === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        Відміток відвідуваності {periodLabel(period, data.academicYear)} немає
      </p>
    )
  }

  const { totals } = data

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted-foreground">
        Відвідуваність {periodLabel(period, data.academicYear)}
      </p>
      <div className="grid grid-cols-3 gap-3">
        <StatTile
          label="Відвідуваність"
          value={formatRate(totals.rate)}
          tone={isLowRate(totals.rate) ? 'destructive' : 'default'}
        />
        <StatTile label="Пропусків" value={totals.absent} hint={`із ${totals.total}`} />
        <StatTile label="Запізнень" value={totals.late} />
      </div>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">За дисциплінами</h3>
        <ul className="divide-y rounded-lg border">
          {data.subjects.map((s) => (
            <li key={s.subjectName} className="flex items-center gap-4 px-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm" title={s.subjectName}>
                  {s.subjectName}
                </p>
                <p className="text-xs tabular-nums text-muted-foreground">
                  {s.total} занять · {s.absent} пропусків
                </p>
              </div>
              <RateBar rate={s.rate} className="w-36 shrink-0" />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-medium">Пропуски та запізнення</h3>
        {data.misses.length === 0 ? (
          <p className="text-sm text-muted-foreground">Пропусків немає</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {data.misses.slice(0, MISSES_SHOWN).map((m) => (
              <li
                key={`${m.date}-${m.slotNumber}-${m.subjectName}`}
                className="flex items-start gap-3 px-3 py-2"
              >
                <span className="w-20 shrink-0 pt-0.5 text-xs tabular-nums text-muted-foreground">
                  {new Date(`${m.date}T00:00:00`).toLocaleDateString('uk-UA')}
                  <br />
                  {m.slotNumber} пара
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm">{m.subjectName}</p>
                  <p className="text-xs text-muted-foreground">
                    {LESSON_TYPE_LABELS[m.lessonType]}
                    {m.comment ? ` · ${m.comment}` : ''}
                  </p>
                </div>
                {m.status === 'LATE' ? (
                  <StatusMark tone="accent" className="shrink-0">Запізнення</StatusMark>
                ) : (
                  <StatusMark tone="destructive" className="shrink-0">Відсутній</StatusMark>
                )}
              </li>
            ))}
          </ul>
        )}
        {data.misses.length > MISSES_SHOWN && (
          <p className="text-xs text-muted-foreground">
            Показано останні {MISSES_SHOWN} з {data.misses.length}
          </p>
        )}
      </section>
    </div>
  )
}
