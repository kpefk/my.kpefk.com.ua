'use client'

import { AlertTriangle, DoorOpen, User } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import {
  bellsForShift,
  type DayScheduleDto,
  type DayScheduleGroupDto,
  type ScheduleEntryDto,
} from '../types'

/** Заняття однієї групи в одному слоті (може бути кілька — паралельні підгрупи). */
function DayCell({ entries }: { entries: ScheduleEntryDto[] }) {
  if (entries.length === 0) {
    return <span className="text-muted-foreground/25 text-[11px]">—</span>
  }

  return (
    <div className="space-y-1">
      {entries.map((e) => (
        <div
          key={e.id}
          title={e.conflicts.length ? e.conflicts.join('\n') : undefined}
          className={cn(
            'rounded border px-1.5 py-1',
            e.hasBlockingConflict
              ? 'border-destructive/60 bg-destructive/5'
              : e.conflicts.length > 0
                ? 'border-amber-500/50 bg-amber-500/5'
                : 'border-border',
          )}
        >
          <div className="flex items-start justify-between gap-1">
            <span className="text-[11px] font-medium leading-snug line-clamp-2">
              {e.subjectName}
            </span>
          </div>
          {e.subgroupNumber !== null && (
            <div className="text-[11px] text-amber-600 dark:text-amber-400">
              {e.subgroupNumber} підгрупа
            </div>
          )}
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <User className="w-2.5 h-2.5 shrink-0 text-primary" />
            <span className="truncate">{e.teacher?.shortName ?? '—'}</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <DoorOpen className="w-2.5 h-2.5 shrink-0 text-primary" />
            {e.classroom?.number ?? '—'}
          </div>
          {e.hasBlockingConflict && (
            <div className="flex items-center gap-1 text-[11px] text-destructive">
              <AlertTriangle className="w-2.5 h-2.5 shrink-0" />
              Конфлікт
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function GroupRow({
  group,
  slots,
  showTime,
}: {
  group: DayScheduleGroupDto
  slots: number[]
  showTime: boolean
}) {
  const bells = bellsForShift(group.shift)
  const bySlot = new Map<number, ScheduleEntryDto[]>()
  for (const e of group.entries) {
    bySlot.set(e.slotNumber, [...(bySlot.get(e.slotNumber) ?? []), e])
  }

  return (
    <tr className="hover:bg-muted/20">
      <td className="sticky left-0 z-10 bg-card border border-border px-2 py-1.5 align-top">
        <div className="text-xs font-semibold whitespace-nowrap">
          {group.groupName}
        </div>
        <div className="text-[11px] text-muted-foreground">
          {group.shift === 2 ? '2-га зміна' : '1-ша зміна'} · сем.{' '}
          {group.semesterNumber}
        </div>
        {group.status === 'PUBLISHED' && (
          <div className="text-[11px] text-primary">Опубліковано</div>
        )}
      </td>
      {slots.map((slot) => (
        <td
          key={slot}
          className="border border-border px-1.5 py-1.5 align-top min-w-[150px]"
        >
          {/* Якщо зміни змішані, реальний час підписуємо в кожній клітинці —
              спільний заголовок колонки був би хибним. */}
          {!showTime && bySlot.has(slot) && (
            <div className="text-[11px] text-muted-foreground tabular-nums mb-0.5">
              {bells.find((b) => b.slot === slot)?.start ?? ''}
            </div>
          )}
          <DayCell entries={bySlot.get(slot) ?? []} />
        </td>
      ))}
    </tr>
  )
}

interface Props {
  data: DayScheduleDto | undefined
  isLoading: boolean
}

/**
 * Денна сітка всіх груп: рядки — групи, колонки — пари. Саме тут видно
 * викладача, що стоїть одночасно у двох групах різних курсів.
 */
export function ScheduleDayGrid({ data, isLoading }: Props) {
  if (isLoading) return <Skeleton className="h-[420px] w-full" />

  if (!data || data.groups.length === 0) {
    return (
      <div className="rounded-lg border border-border bg-card p-10 text-center">
        <p className="text-sm text-muted-foreground">
          На цей день і семестр немає складених розкладів.
        </p>
      </div>
    )
  }

  const slots = Array.from({ length: data.maxSlotNumber }, (_, i) => i + 1)
  // Спільний час у заголовку можна показати лише коли всі групи однієї зміни.
  const showTime = !data.mixedShifts
  const headerBells = bellsForShift(data.groups[0]?.shift ?? 1)
  const conflictCount = data.groups.reduce(
    (n, g) => n + g.entries.filter((e) => e.hasBlockingConflict).length,
    0,
  )

  return (
    <div className="space-y-2">
      {conflictCount > 0 && (
        <div className="flex items-center gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-2.5 text-sm text-destructive">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Занять із зайнятим викладачем або аудиторією: {conflictCount}.
        </div>
      )}
      {data.mixedShifts && (
        <p className="text-xs text-muted-foreground">
          У сітці є групи обох змін, тому час підписаний у кожній клітинці
          окремо — «2-га пара» в різних змінах означає різний час.
        </p>
      )}

      <div className="overflow-auto rounded-lg border border-border max-h-[70vh]">
        <table className="border-collapse text-xs">
          <thead className="sticky top-0 z-20 bg-muted/60">
            <tr>
              <th className="sticky left-0 z-30 bg-muted/60 border border-border px-2 py-2 text-left font-medium text-muted-foreground min-w-[130px]">
                Група
              </th>
              {slots.map((slot) => {
                const bell = headerBells.find((b) => b.slot === slot)
                return (
                  <th
                    key={slot}
                    className="border border-border px-2 py-2 text-center font-semibold min-w-[150px]"
                  >
                    <div>{slot} пара</div>
                    {showTime && bell && (
                      <div className="text-[11px] font-normal text-muted-foreground tabular-nums">
                        {bell.start}–{bell.end}
                      </div>
                    )}
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {data.groups.map((g) => (
              <GroupRow
                key={g.groupId}
                group={g}
                slots={slots}
                showTime={showTime}
              />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
