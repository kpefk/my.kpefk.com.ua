'use client'

import { useId, useState } from 'react'
import { ShieldCheck } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useMyGroups } from '@/features/group-leader/api'
import { cn } from '@/lib/utils'
import { useUser } from '@/store/auth.store'

import { useNotificationPreferences, useUpdateNotificationPreferences } from '../api'
import type { NotificationPreferencesDto } from '../types'

type BooleanPref = {
  [K in keyof NotificationPreferencesDto]: NotificationPreferencesDto[K] extends boolean ? K : never
}[keyof NotificationPreferencesDto]

type TimePref = 'quietFrom' | 'quietTo' | 'journalReminderTime'

const CLOCK_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/

/**
 * Налаштування push-сповіщень мобільного застосунку. Стрічка у вебкабінеті
 * поповнюється незалежно від перемикачів — вони керують лише тим, чи «дзвонити».
 */
export function NotificationPreferences() {
  const user = useUser()
  const isStudent = user?.role === 'STUDENT'
  const hasTeacherProfile = user?.role === 'TEACHER' || user?.teacher != null
  const { data: groups = [] } = useMyGroups(
    hasTeacherProfile || user?.role === 'HEAD_OF_DEPARTMENT'
  )
  const isCurator = groups.length > 0

  const { data: prefs, isLoading, isError } = useNotificationPreferences()
  const update = useUpdateNotificationPreferences()

  const set = (patch: Partial<NotificationPreferencesDto>) => update.mutate(patch)

  return (
    <section
      id="notifications"
      className="scroll-mt-20 space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6"
    >
      <div className="space-y-1">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Сповіщення
        </h2>
        <p className="text-sm text-muted-foreground">
          Перемикачі керують push-сповіщеннями в мобільному застосунку. У стрічці сповіщень
          (дзвіночок угорі) записи з’являються завжди.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }, (_, i) => (
            <Skeleton key={i} className="h-10 w-full rounded-xl" />
          ))}
        </div>
      ) : isError || !prefs ? (
        <p className="text-sm text-muted-foreground">Не вдалося завантажити налаштування.</p>
      ) : (
        <div className="divide-y divide-border">
          {(isStudent || hasTeacherProfile) && (
            <PrefSwitch
              prefs={prefs}
              name="schedule"
              label="Зміни розкладу"
              description="Скасування, заміни, перенесення пар і публікація розкладу"
              onChange={set}
            />
          )}

          {isStudent && (
            <>
              <PrefSwitch
                prefs={prefs}
                name="grades"
                label="Оцінки"
                description="Нові оцінки в журналі"
                onChange={set}
              />
              <PrefSwitch
                prefs={prefs}
                name="showGradeValue"
                label="Показувати оцінку в push"
                description="Інакше лише «з’явилася нова оцінка» — без значення на екрані блокування"
                disabled={!prefs.grades}
                nested
                onChange={set}
              />
              <PrefSwitch
                prefs={prefs}
                name="attendance"
                label="Відвідуваність"
                description="Попередження, якщо відвідуваність за семестр нижча за 75%"
                onChange={set}
              />
              <PrefSwitch
                prefs={prefs}
                name="surveys"
                label="Опитування"
                description="Нові опитування для вашої групи"
                onChange={set}
              />
              <PrefSwitch
                prefs={prefs}
                name="electives"
                label="Вибіркові освітні компоненти"
                description="Старт і завершення вибору, результати"
                onChange={set}
              />
            </>
          )}

          {hasTeacherProfile && (
            <>
              <PrefSwitch
                prefs={prefs}
                name="journalReminder"
                label="Нагадування про журнал"
                description="Якщо за сьогоднішні пари не позначено відвідуваність"
                onChange={set}
              />
              <PrefTime
                prefs={prefs}
                name="journalReminderTime"
                label="Час нагадування"
                disabled={!prefs.journalReminder}
                onCommit={set}
              />
            </>
          )}

          {isCurator && (
            <>
              <PrefSwitch
                prefs={prefs}
                name="curatorAttendance"
                label="Відвідуваність моєї групи"
                description="Студенти групи з відвідуваністю нижче 75%"
                onChange={set}
              />
              <PrefSwitch
                prefs={prefs}
                name="curatorGroupSchedule"
                label="Розклад моєї групи"
                description="Заміни та скасування пар у групі, де ви куратор"
                onChange={set}
              />
            </>
          )}

          <PrefSwitch
            prefs={prefs}
            name="quietHoursEnabled"
            label="Тихі години"
            description="Без push у цей час (за київським часом). Зміни на сьогодні та призначення на заміну надходять завжди"
            onChange={set}
          />
          <div
            className={cn(
              'flex flex-wrap items-center gap-3 py-3 pl-4',
              !prefs.quietHoursEnabled && 'opacity-50'
            )}
          >
            <PrefTimeInput
              prefs={prefs}
              name="quietFrom"
              label="З"
              disabled={!prefs.quietHoursEnabled}
              onCommit={set}
            />
            <PrefTimeInput
              prefs={prefs}
              name="quietTo"
              label="до"
              disabled={!prefs.quietHoursEnabled}
              onCommit={set}
            />
          </div>

          <div className="flex items-start gap-3 py-3 text-sm text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-4 shrink-0" />
            Сповіщення безпеки (зміна пароля, email, вхід із нового пристрою, 2FA) не вимикаються.
          </div>
        </div>
      )}
    </section>
  )
}

function PrefSwitch({
  prefs,
  name,
  label,
  description,
  disabled,
  nested,
  onChange,
}: {
  prefs: NotificationPreferencesDto
  name: BooleanPref
  label: string
  description?: string
  disabled?: boolean
  nested?: boolean
  onChange: (patch: Partial<NotificationPreferencesDto>) => void
}) {
  const id = useId()
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-4 py-3',
        nested && 'pl-4',
        disabled && 'opacity-50'
      )}
    >
      <label htmlFor={id} className="min-w-0 cursor-pointer">
        <span className="block text-sm font-medium text-foreground">{label}</span>
        {description && (
          <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
        )}
      </label>
      <Switch
        id={id}
        checked={prefs[name]}
        disabled={disabled}
        onCheckedChange={(checked) => onChange({ [name]: checked })}
      />
    </div>
  )
}

function PrefTime({
  prefs,
  name,
  label,
  disabled,
  onCommit,
}: {
  prefs: NotificationPreferencesDto
  name: TimePref
  label: string
  disabled?: boolean
  onCommit: (patch: Partial<NotificationPreferencesDto>) => void
}) {
  return (
    <div className={cn('flex items-center justify-between gap-4 py-3 pl-4', disabled && 'opacity-50')}>
      <span className="text-sm font-medium text-foreground">{label}</span>
      <PrefTimeInput prefs={prefs} name={name} disabled={disabled} onCommit={onCommit} />
    </div>
  )
}

function PrefTimeInput({
  prefs,
  name,
  label,
  disabled,
  onCommit,
}: {
  prefs: NotificationPreferencesDto
  name: TimePref
  label?: string
  disabled?: boolean
  onCommit: (patch: Partial<NotificationPreferencesDto>) => void
}) {
  const id = useId()
  // Чернетка до blur: інакше кожен крок прокрутки годин — окремий PATCH.
  const [draft, setDraft] = useState<string | null>(null)
  const value = draft ?? prefs[name]

  const commit = () => {
    if (draft != null && CLOCK_REGEX.test(draft) && draft !== prefs[name]) {
      onCommit({ [name]: draft })
    }
    setDraft(null)
  }

  return (
    <span className="flex items-center gap-2">
      {label && (
        <label htmlFor={id} className="text-sm text-muted-foreground">
          {label}
        </label>
      )}
      <Input
        id={id}
        type="time"
        step={60}
        value={value}
        disabled={disabled}
        aria-label={label ? undefined : 'Час'}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
        }}
        className="w-28"
      />
    </span>
  )
}
