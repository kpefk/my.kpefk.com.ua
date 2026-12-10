'use client'

import Link from 'next/link'
import {
  BookMarked,
  Building2,
  DoorOpen,
  GraduationCap,
  School,
  UserCog,
  UserPlus,
  UserSearch,
  Users,
} from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { USER_ROLE_LABELS, type UserRole } from '@/lib/types/user-role.types'

import { useAdminDashboardStats } from '../api'
import { currentAcademicYear, currentSemester, formatAcademicYear, ukPlural } from '../types'
import { DashboardSection, EmptyHint, PageHeading, QuickLinks, StatCard } from './dashboard-ui'
import { SetupGuide } from './SetupGuide'
import { TeacherSection } from './TeacherSection'

const QUICK_LINKS = [
  { href: '/users', label: 'Користувачі', icon: UserSearch },
  { href: '/students', label: 'Студенти', icon: GraduationCap },
  { href: '/teachers', label: 'Викладачі', icon: UserCog },
  { href: '/academic-groups', label: 'Групи', icon: Users },
  { href: '/admissions', label: 'Вступна кампанія', icon: UserPlus },
  { href: '/classrooms', label: 'Кабінети', icon: School },
  { href: '/educational-programs', label: 'Освітні програми', icon: BookMarked },
  { href: '/institution', label: 'Про заклад', icon: Building2 },
  { href: '/schedule/builder', label: 'Конструктор розкладу', icon: DoorOpen },
]

/** `teaches` — у адміністратора є картка викладача: додаємо викладацький блок. */
export function AdminDashboard({ teaches }: { teaches: boolean }) {
  const { data: stats, isLoading, isError } = useAdminDashboardStats()

  const roleRows = stats
    ? (Object.entries(stats.users.byRole) as [UserRole, number][])
        .filter(([, count]) => count > 0)
        .sort((a, b) => b[1] - a[1])
    : []

  // Речі, що потребують уваги адміністратора.
  const attention = stats
    ? [
        {
          key: 'no-curator',
          count: stats.groups.withoutCurator,
          label: 'Активних груп без куратора',
          href: '/academic-groups',
        },
        {
          key: 'teachers-no-account',
          count: stats.teachers.active - stats.teachers.withAccount,
          label: 'Викладачів без акаунту',
          href: '/users',
        },
        {
          key: 'never-logged-in',
          count: stats.users.neverLoggedIn,
          label: 'Акаунтів, які жодного разу не входили',
          href: '/users',
        },
        {
          key: 'inactive',
          count: stats.users.inactive,
          label: 'Деактивованих акаунтів',
          href: '/users',
        },
      ].filter((i) => i.count > 0)
    : []

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title="Головна"
        context={`Адміністратор · ${formatAcademicYear(currentAcademicYear())} н. р., ${currentSemester()} семестр`}
      />

      {isError && (
        <div className="rounded-2xl border border-border bg-muted/50 p-4 text-sm text-muted-foreground">
          Не вдалося завантажити зведену статистику. Спробуйте оновити сторінку.
        </div>
      )}

      {/* Чек-лист первинного налаштування — вище за KPI, поки щось не доналаштовано */}
      {stats && <SetupGuide stats={stats} />}

      {/* KPI */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard
          label="Акаунтів у системі"
          value={stats?.users.total ?? '—'}
          hint={
            stats
              ? `${stats.users.active} ${ukPlural(stats.users.active, ['активний', 'активні', 'активних'])}`
              : undefined
          }
          href="/users"
          isLoading={isLoading}
        />
        <StatCard
          label="Студентів навчається"
          value={stats?.students.studying ?? '—'}
          hint={stats ? `${stats.students.total} усього в ЄДЕБО` : undefined}
          href="/students"
          isLoading={isLoading}
        />
        <StatCard
          label="Викладачів працює"
          value={stats?.teachers.active ?? '—'}
          hint={
            stats
              ? `${stats.teachers.withAccount} ${ukPlural(stats.teachers.withAccount, ['має', 'мають', 'мають'])} акаунт`
              : undefined
          }
          href="/teachers"
          isLoading={isLoading}
        />
        <StatCard
          label="Активних груп"
          value={stats?.groups.active ?? '—'}
          hint={stats ? `${stats.groups.archived} в архіві` : undefined}
          href="/academic-groups"
          isLoading={isLoading}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          {/* Розподіл за ролями */}
          <DashboardSection
            title="Акаунти за ролями"
            description="Розподіл користувачів системи"
            href="/users"
            hrefLabel="Керувати"
          >
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : roleRows.length === 0 ? (
              <EmptyHint>Акаунтів ще немає</EmptyHint>
            ) : (
              <div className="flex flex-col gap-3">
                {roleRows.map(([role, count]) => {
                  const pct = stats ? Math.round((count / stats.users.total) * 100) : 0
                  return (
                    <div key={role} className="flex items-center gap-4">
                      <span className="w-44 shrink-0 truncate text-sm">{USER_ROLE_LABELS[role]}</span>
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-12 text-right font-mono text-sm tabular-nums">{count}</span>
                    </div>
                  )
                })}
              </div>
            )}
          </DashboardSection>

          {/* Швидкі переходи */}
          <DashboardSection title="Швидкі переходи">
            <QuickLinks links={QUICK_LINKS} />
          </DashboardSection>
        </div>

        <div className="flex flex-col gap-6">
          {/* Потребує уваги */}
          <DashboardSection
            title="Потребує уваги"
            description="Незавершені налаштування системи"
          >
            {isLoading ? (
              <div className="space-y-2">
                {Array.from({ length: 3 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : attention.length === 0 ? (
              <EmptyHint>Усе гаразд — відкритих питань немає</EmptyHint>
            ) : (
              <ul className="-mx-2 flex flex-col">
                {attention.map((item) => (
                  <li key={item.key}>
                    <Link
                      href={item.href}
                      className="flex items-center gap-3 rounded-lg px-2 py-2 transition-colors hover:bg-muted/50"
                    >
                      <span aria-hidden className="size-1.5 shrink-0 rounded-full bg-warning" />
                      <span className="flex-1 text-sm">{item.label}</span>
                      <span className="font-mono text-sm tabular-nums">{item.count}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </DashboardSection>

          {/* Покриття акаунтами */}
          <DashboardSection
            title="Покриття акаунтами"
            description="Скільки осіб з ЄДЕБО мають доступ до системи"
          >
            {isLoading || !stats ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <div className="flex flex-col gap-4">
                <CoverageBar
                  label="Студенти"
                  value={stats.students.withAccount}
                  total={stats.students.studying}
                />
                <CoverageBar
                  label="Викладачі"
                  value={stats.teachers.withAccount}
                  total={stats.teachers.active}
                />
              </div>
            )}
          </DashboardSection>
        </div>
      </div>

      {teaches && <TeacherSection role="ADMINISTRATOR" />}
    </div>
  )
}

function CoverageBar({
  label,
  value,
  total,
}: {
  label: string
  value: number
  total: number
}) {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">
          {value} з {total} <span className="text-muted-foreground">· {pct}%</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-primary" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
