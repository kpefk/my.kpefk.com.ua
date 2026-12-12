'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import {
  BookMarked,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  MessageSquareText,
  UserCheck,
} from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { useStudentSemesterSummary } from '@/features/attendance/api'
import { useStudentTranscript } from '@/features/grades/api'
import { CONTROL_FORM_LABELS } from '@/features/grades/types'
import { useMySurveys } from '@/features/surveys/api'
import { useProfile } from '@/features/users/api'
import { cn } from '@/lib/utils'
import { getCurrentAcademicYear } from '@/lib/academic-year'
import { pluralUk } from '@/lib/format'

import { currentSemester, formatAcademicYear } from '../types'
import { DashboardSection, EmptyHint, PageHeading, QuickLinks, StatCard } from './dashboard-ui'

const QUICK_LINKS = [
  { href: '/schedule', label: 'Розклад занять', icon: CalendarDays },
  { href: '/grades', label: 'Успішність', icon: GraduationCap },
  { href: '/attendance', label: 'Відвідуваність', icon: UserCheck },
  { href: '/electives', label: 'Вибіркові ОК', icon: BookMarked },
  { href: '/surveys', label: 'Опитування', icon: MessageSquareText },
  { href: '/assignments', label: 'Завдання', icon: ClipboardList },
]

export function StudentDashboard({ userId }: { userId: string }) {
  const academicYear = getCurrentAcademicYear()
  const semester = currentSemester()

  const { data: profile, isLoading: profileLoading } = useProfile()
  // Бекенд для ролі STUDENT завжди підставляє власний studentId (IDOR-захист).
  const { data: transcript, isLoading: gradesLoading } = useStudentTranscript(userId, academicYear)
  const { data: attendance, isLoading: attendanceLoading } = useStudentSemesterSummary(
    userId,
    academicYear,
    semester
  )
  const { data: surveys = [], isLoading: surveysLoading } = useMySurveys()

  const grades = useMemo(() => transcript?.grades ?? [], [transcript])

  const gradeStats = useMemo(() => {
    const graded = grades.filter((g) => g.finalGrade !== null)
    const average =
      graded.length > 0
        ? graded.reduce((s, g) => s + (g.finalGrade ?? 0), 0) / graded.length
        : null
    const ects = graded.reduce((s, g) => s + (g.ects ?? 0), 0)
    return { average, ects, gradedCount: graded.length }
  }, [grades])

  const attendanceStats = useMemo(() => {
    const disciplines = attendance?.disciplines ?? []
    const totalLessons = disciplines.reduce((s, d) => s + d.totalLessons, 0)
    const attended = disciplines.reduce((s, d) => s + d.attended, 0)
    const absent = disciplines.reduce((s, d) => s + d.absent, 0)
    return {
      percent: totalLessons > 0 ? Math.round((attended / totalLessons) * 100) : null,
      absent,
      disciplines,
    }
  }, [attendance])

  const pendingSurveys = useMemo(() => surveys.filter((s) => !s.completed), [surveys])

  const student = profile?.student ?? null

  // Найпроблемніші дисципліни за відвідуваністю
  const worstAttendance = useMemo(
    () =>
      [...attendanceStats.disciplines]
        .filter((d) => d.totalLessons > 0)
        .sort((a, b) => a.attendancePercent - b.attendancePercent)
        .slice(0, 5),
    [attendanceStats.disciplines]
  )

  const recentGrades = useMemo(
    () => grades.filter((g) => g.finalGrade !== null).slice(0, 6),
    [grades]
  )

  return (
    <div className="flex flex-col gap-6">
      {/* Навчальний контекст */}
      {profileLoading ? (
        <Skeleton className="h-14 w-64" />
      ) : (
        <PageHeading
          title={student?.groupName ? `Група ${student.groupName}` : 'Головна'}
          context={[
            student?.courseName,
            student?.fullSpecialityName,
            `${formatAcademicYear(academicYear)} н. р., ${semester} семестр`,
          ]
            .filter(Boolean)
            .join(' · ')}
        />
      )}

      {/* KPI */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Середній бал"
          value={gradeStats.average !== null ? gradeStats.average.toFixed(1) : '—'}
          hint={`${gradeStats.gradedCount} ${pluralUk(gradeStats.gradedCount, ['оцінка', 'оцінки', 'оцінок'])} за рік`}
          href="/grades"
          isLoading={gradesLoading}
        />
        <StatCard
          label="Кредитів ЄКТС"
          value={gradeStats.ects || '—'}
          hint="За оціненими освітніми компонентами"
          href="/grades"
          isLoading={gradesLoading}
        />
        <StatCard
          label="Відвідуваність"
          value={attendanceStats.percent !== null ? `${attendanceStats.percent}%` : '—'}
          hint={`${attendanceStats.absent} ${pluralUk(attendanceStats.absent, ['пропуск', 'пропуски', 'пропусків'])} у семестрі`}
          href="/attendance"
          isLoading={attendanceLoading}
          tone={
            attendanceStats.percent !== null && attendanceStats.percent < 75 ? 'warning' : 'default'
          }
        />
        <StatCard
          label="Опитувань пройти"
          value={pendingSurveys.length}
          hint={pendingSurveys.length > 0 ? 'Чекають на вашу відповідь' : 'Усе пройдено'}
          href="/surveys"
          isLoading={surveysLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Оцінки */}
          <DashboardSection
            title="Останні оцінки"
            description={`Навчальний рік ${academicYear}`}
            href="/grades"
            hrefLabel="Усі оцінки"
          >
            {gradesLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : recentGrades.length === 0 ? (
              <EmptyHint>Оцінок за цей навчальний рік ще немає</EmptyHint>
            ) : (
              <ul className="divide-y divide-border">
                {recentGrades.map((g) => (
                  <li key={g.id} className="flex items-center gap-4 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{g.subjectName}</p>
                      <p className="text-xs text-muted-foreground">
                        {g.semesterNumber} семестр
                        {g.controlForm ? ` · ${CONTROL_FORM_LABELS[g.controlForm]}` : ''}
                      </p>
                    </div>
                    <span className="w-8 shrink-0 text-right font-mono text-base font-medium tabular-nums">
                      {g.finalGrade}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </DashboardSection>

          {/* Швидкі переходи */}
          <DashboardSection title="Швидкі переходи">
            <QuickLinks links={QUICK_LINKS} />
          </DashboardSection>
        </div>

        <div className="flex flex-col gap-6">
          {/* Опитування */}
          <DashboardSection
            title="Опитування"
            description="Незавершені анкети"
            href="/surveys"
          >
            {surveysLoading ? (
              <Skeleton className="h-20 w-full" />
            ) : pendingSurveys.length === 0 ? (
              <EmptyHint>Немає активних опитувань</EmptyHint>
            ) : (
              <ul className="flex flex-col gap-2">
                {pendingSurveys.slice(0, 4).map((s) => (
                  <li key={s.id}>
                    <Link
                      href="/surveys"
                      className="block rounded-lg border border-border px-3 py-2 transition-colors hover:bg-muted/50"
                    >
                      <p className="text-sm font-medium truncate">{s.title}</p>
                      {s.closesAt && (
                        <p className="mt-1 text-xs text-muted-foreground tabular-nums">
                          до {new Date(s.closesAt).toLocaleDateString('uk-UA')}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DashboardSection>

          {/* Відвідуваність за освітніми компонентами */}
          <DashboardSection
            title="Відвідуваність"
            description={`${semester} семестр`}
            href="/attendance"
          >
            {attendanceLoading ? (
              <Skeleton className="h-24 w-full" />
            ) : worstAttendance.length === 0 ? (
              <EmptyHint>Даних про заняття ще немає</EmptyHint>
            ) : (
              <div className="flex flex-col gap-3">
                {worstAttendance.map((d) => (
                  <div key={d.componentTermId} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-muted-foreground">{d.subjectName}</span>
                      <span
                        className={cn(
                          'shrink-0 font-mono tabular-nums',
                          d.attendancePercent < 75 ? 'text-warning' : ''
                        )}
                      >
                        {d.attendancePercent}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                      <div
                        className={cn(
                          'h-full rounded-full',
                          d.attendancePercent < 75 ? 'bg-warning' : 'bg-primary'
                        )}
                        style={{ width: `${Math.min(d.attendancePercent, 100)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </DashboardSection>
        </div>
      </div>
    </div>
  )
}
