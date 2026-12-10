'use client'

import Link from 'next/link'
import {
  BarChart3,
  BookOpenCheck,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  DoorOpen,
  MessageSquareText,
  NotebookPen,
  UserCheck,
  Users,
} from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { useLessons } from '@/features/attendance/api'
import type { LessonSlotDto } from '@/features/attendance/types'
import { useMyClassroom } from '@/features/classrooms/api'
import { useMyGroups } from '@/features/group-leader/api'
import { MyTeacherLoadCard } from '@/features/teacher-load/components/my-teacher-load-card'
import type { UserRole } from '@/lib/types/user-role.types'
import { cn } from '@/lib/utils'

import { ukPlural } from '../types'
import type { QuickLink } from './dashboard-ui'
import { DashboardSection, EmptyHint, QuickLinks } from './dashboard-ui'

/** Ролі, яких бекенд пускає в журнал занять (ATTENDANCE_ROLES). */
const ATTENDANCE_ROLES: readonly UserRole[] = [
  'TEACHER',
  'HEAD_OF_DEPARTMENT',
  'DEPUTY_DIRECTOR',
  'DIRECTOR',
  'ADMINISTRATOR',
]

interface TeacherLinkDef extends QuickLink {
  /** Ролі, яким посилання доступне; без поля — усім, хто має картку викладача. */
  roles?: readonly UserRole[]
}

/** Особисті переходи викладача. Набір ролей дзеркалить сайдбар. */
const TEACHER_LINKS: TeacherLinkDef[] = [
  { href: '/schedule', label: 'Розклад занять', icon: CalendarDays },
  { href: '/attendance', label: 'Відвідуваність', icon: UserCheck, roles: ATTENDANCE_ROLES },
  { href: '/journal', label: 'Журнал групи', icon: NotebookPen, roles: ATTENDANCE_ROLES },
  { href: '/grades', label: 'Успішність', icon: BarChart3, roles: ['TEACHER'] },
  { href: '/my-group', label: 'Моя група', icon: Users },
  { href: '/my-classroom', label: 'Мій кабінет', icon: DoorOpen },
  { href: '/teacher-load', label: 'Педагогічне навантаження', icon: BookOpenCheck },
  {
    href: '/assignments',
    label: 'Завдання',
    icon: ClipboardList,
    roles: ['TEACHER', 'HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR'],
  },
  {
    href: '/surveys',
    label: 'Опитування',
    icon: MessageSquareText,
    roles: ['TEACHER', 'HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR'],
  },
]

/** Шляхи особистих переходів — щоб рольовий блок не дублював їх. */
export const TEACHER_LINK_HREFS: ReadonlySet<string> = new Set(TEACHER_LINKS.map((l) => l.href))

function toYMD(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

/**
 * Викладацький блок головної: пари на сьогодні, навантаження й особисті переходи.
 * Показується будь-якій ролі з карткою викладача, а не лише ролі TEACHER —
 * завідувач, заступник, диспетчер чи адміністратор теж можуть вести пари.
 *
 * `standalone` — блок є основним вмістом сторінки (роль TEACHER), тож
 * заголовок «Як викладач» не потрібен.
 */
export function TeacherSection({
  role,
  standalone = false,
}: {
  role: UserRole
  standalone?: boolean
}) {
  const canOpenJournal = ATTENDANCE_ROLES.includes(role)

  const { data: groups = [] } = useMyGroups(true)
  const { data: classroom } = useMyClassroom(true)

  const links = TEACHER_LINKS.filter((link) => {
    if (link.roles && !link.roles.includes(role)) return false
    if (link.href === '/my-group') return groups.length > 0
    if (link.href === '/my-classroom') return classroom != null
    return true
  })

  return (
    <div className="flex flex-col gap-4">
      {!standalone && (
        <h2 className="text-lg font-medium tracking-tight">Як викладач</h2>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {canOpenJournal && <TodayLessons />}
          <DashboardSection title={standalone ? 'Швидкі переходи' : 'Мої розділи'}>
            <QuickLinks links={links} />
          </DashboardSection>
        </div>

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
