'use client'

import Link from 'next/link'
import { CheckCircle2 } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { useLessons } from '@/features/attendance/api'
import type { LessonSlotDto } from '@/features/attendance/types'
import { MyTeacherLoadCard } from '@/features/teacher-load/components/my-teacher-load-card'
import type { UserRole } from '@/lib/types/user-role.types'
import { cn } from '@/lib/utils'

import { ukPlural } from '../types'
import { ATTENDANCE_ROLES } from './dashboard-links'
import { DashboardSection, EmptyHint } from './dashboard-ui'

function toYMD(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * Викладацький блок головної: пари на сьогодні й навантаження.
 * Показується будь-якій ролі з карткою викладача, а не лише ролі TEACHER —
 * завідувач, заступник, диспетчер чи адміністратор теж можуть вести пари.
 * Особисті переходи — у спільному блоці «Швидкі переходи» (`useQuickLinks`).
 *
 * `standalone` — блок є основним вмістом сторінки (роль TEACHER): без
 * заголовка «Як викладач», а `children` (швидкі переходи) стають у ліву колонку.
 */
export function TeacherSection({
  role,
  standalone = false,
  children,
}: {
  role: UserRole
  standalone?: boolean
  children?: React.ReactNode
}) {
  const canOpenJournal = ATTENDANCE_ROLES.includes(role)

  return (
    <div className="flex flex-col gap-4">
      {!standalone && <h2 className="text-lg font-medium tracking-tight">Як викладач</h2>}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {(canOpenJournal || children != null) && (
          <div className="flex flex-col gap-6 lg:col-span-2">
            {canOpenJournal && <TodayLessons />}
            {children}
          </div>
        )}

        <div className="flex flex-col gap-6">
          <MyTeacherLoadCard />
        </div>
      </div>
    </div>
  )
}

/** Власні пари на сьогодні з позначкою, чи заповнено журнал. */
function TodayLessons() {
  const today = toYMD(new Date())
  const { data: lessons = [], isLoading, isError } = useLessons(today)

  const filled = lessons.filter((l) => l.hasSession).length
  const description =
    lessons.length > 0
      ? `${lessons.length} ${ukPlural(lessons.length, ['пара', 'пари', 'пар'])} · журнал заповнено для ${filled}`
      : undefined

  return (
    <DashboardSection
      title="Мої пари сьогодні"
      description={description}
      href="/attendance"
      hrefLabel="До журналу"
    >
      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : isError ? (
        <EmptyHint>Не вдалося завантажити пари. Спробуйте оновити сторінку.</EmptyHint>
      ) : lessons.length === 0 ? (
        <EmptyHint>Сьогодні пар немає</EmptyHint>
      ) : (
        <ul className="-mx-2 flex flex-col">
          {[...lessons]
            .sort((a, b) => a.slotNumber - b.slotNumber)
            .map((lesson) => (
              <li key={`${lesson.scheduleEntryId}-${lesson.subgroupNumber ?? 0}`}>
                <LessonRow lesson={lesson} />
              </li>
            ))}
        </ul>
      )}
    </DashboardSection>
  )
}

function LessonRow({ lesson }: { lesson: LessonSlotDto }) {
  return (
    <Link
      href="/attendance"
      className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50"
    >
      <span className="w-12 shrink-0 font-mono text-sm tabular-nums text-muted-foreground">
        {lesson.startTime}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm">{lesson.subjectName}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {lesson.groupName}
          {lesson.subgroupNumber != null && ` · підгрупа ${lesson.subgroupNumber}`}
          {lesson.classroomNumber != null && ` · ауд. ${lesson.classroomNumber}`}
          {lesson.isSubstituteTeacher && ' · заміна'}
        </span>
      </span>
      <CheckCircle2
        aria-label={lesson.hasSession ? 'Журнал заповнено' : 'Журнал не заповнено'}
        className={cn(
          'size-4 shrink-0',
          lesson.hasSession ? 'text-primary' : 'text-muted-foreground/40'
        )}
        strokeWidth={1.5}
      />
    </Link>
  )
}
