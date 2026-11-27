'use client'

import { Preloader } from '@/components/preloader'
import { Skeleton } from '@/components/ui/skeleton'

import { useMyGroups, useGroupStudents } from '../api'
import { GroupStudentTable } from './GroupStudentTable'

function pluralStudents(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'студент'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'студенти'
  return 'студентів'
}

function StateMessage({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 px-4 py-24 text-center">
      <p className="text-base font-medium text-foreground">{title}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{text}</p>
    </div>
  )
}

function ParentInfoProgress({ filled, total }: { filled: number; total: number }) {
  const pct = total > 0 ? Math.round((filled / total) * 100) : 0
  return (
    <div className="w-full space-y-2 sm:w-64">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="text-muted-foreground">Дані батьків</span>
        <span className="tabular-nums text-foreground">
          {filled} <span className="text-muted-foreground">з {total}</span>
        </span>
      </div>
      <div
        className="h-1 overflow-hidden rounded-full bg-foreground/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={filled}
        aria-label="Заповнено дані батьків"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

export function MyGroupClient() {
  const { data: groups, isLoading: groupsLoading, isError } = useMyGroups()

  // Only one group possible given @unique curatorId constraint
  const group = groups?.[0]

  const { data: detail, isLoading: detailLoading } = useGroupStudents(group?.id ?? '')

  if (groupsLoading) return <Preloader />

  if (isError) {
    return (
      <StateMessage
        title="Не вдалося завантажити дані"
        text="Перевірте підключення до сервера або оновіть сторінку"
      />
    )
  }

  if (!groups || groups.length === 0 || !group) {
    return (
      <StateMessage
        title="Групу не призначено"
        text="Вас ще не призначено куратором жодної групи. Зверніться до адміністратора"
      />
    )
  }

  const filledCount = detail?.students.filter((s) => s.hasParentInfo).length ?? 0

  return (
    <div className="space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">{group.name}</h1>
          <p className="text-sm text-muted-foreground">
            {group.speciality ?? '—'} ·{' '}
            <span className="tabular-nums">{group.studentCount}</span>{' '}
            {pluralStudents(group.studentCount)}
          </p>
        </div>
        {detail ? (
          <ParentInfoProgress filled={filledCount} total={detail.students.length} />
        ) : (
          <Skeleton className="h-8 w-64" />
        )}
      </header>

      {detailLoading || !detail ? (
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : (
        <GroupStudentTable
          groupId={detail.id}
          groupName={detail.name}
          students={detail.students}
        />
      )}
    </div>
  )
}
