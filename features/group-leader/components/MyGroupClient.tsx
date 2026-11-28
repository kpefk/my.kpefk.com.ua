'use client'

import { useState } from 'react'

import { Preloader } from '@/components/preloader'
import { useUser } from '@/store/auth.store'

import { useMyGroups } from '../api'
import { currentMonthKey, type AttendancePeriod } from './attendance-ui'
import { GroupsOverview } from './GroupsOverview'
import { GroupView } from './GroupView'

function StateMessage({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-1 px-4 py-24 text-center">
      <p className="text-base font-medium text-foreground">{title}</p>
      <p className="max-w-xs text-sm text-muted-foreground">{text}</p>
    </div>
  )
}

/**
 * «Моя група»: куратор одразу бачить свою групу; завідувач відділення — список
 * груп закріплених спеціальностей із відвідуваністю, звідки переходить у групу.
 */
export function MyGroupClient() {
  const isDepartmentHead = useUser()?.role === 'HEAD_OF_DEPARTMENT'
  // Період статистики спільний для списку груп і сторінки групи; за замовчуванням — поточний місяць.
  const [period, setPeriod] = useState<AttendancePeriod>(currentMonthKey)
  const { data: groups, isLoading, isError } = useMyGroups(true, period)
  const [selectedId, setSelectedId] = useState<string | null>(null)

  if (isLoading) return <Preloader />

  if (isError) {
    return (
      <StateMessage
        title="Не вдалося завантажити дані"
        text="Перевірте підключення до сервера або оновіть сторінку"
      />
    )
  }

  if (!groups || groups.length === 0) {
    return isDepartmentHead ? (
      <StateMessage
        title="Спеціальності не закріплено"
        text="За вами ще не закріплено жодної спеціальності відділення. Зверніться до адміністратора"
      />
    ) : (
      <StateMessage
        title="Групу не призначено"
        text="Вас ще не призначено куратором жодної групи. Зверніться до адміністратора"
      />
    )
  }

  // Одна група (куратор без відділення) — показуємо її одразу, без списку.
  const [onlyGroup] = groups
  if (groups.length === 1 && onlyGroup && !isDepartmentHead) {
    return <GroupView group={onlyGroup} period={period} onPeriodChange={setPeriod} />
  }

  const selected = groups.find((g) => g.id === selectedId)
  if (selected) {
    return (
      <GroupView
        key={selected.id}
        group={selected}
        period={period}
        onPeriodChange={setPeriod}
        onBack={() => setSelectedId(null)}
      />
    )
  }

  return (
    <GroupsOverview
      groups={groups}
      period={period}
      onPeriodChange={setPeriod}
      onSelect={setSelectedId}
    />
  )
}
