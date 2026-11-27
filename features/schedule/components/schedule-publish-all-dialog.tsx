'use client'

import { useMemo, useState } from 'react'
import { CheckCircle2, DoorOpen, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useClassrooms } from '@/features/classrooms/api'
import { cn } from '@/lib/utils'

import { useAutoAssignRooms, usePublishManySchedules, useUpdateEntry } from '../api'
import type {
  BlockingConflictDto,
  PublishManySkippedDto,
  RoomReassignmentDto,
  ScheduleDto,
  WeekParity,
} from '../types'
import { ScheduleNotice } from './schedule-notice'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Чернетки з заняттями в поточному перегляді «Всі групи». */
  drafts: ScheduleDto[]
  /** Усі розклади семестру — щоб знати, які аудиторії зайняті в слоті. */
  periodSchedules: ScheduleDto[]
}

/** Як аудиторію замінили: вручну (null) чи автоматично (з деталями). */
type Resolution = RoomReassignmentDto | null

function paritiesOverlap(a: WeekParity, b: WeekParity): boolean {
  return a === 'EVERY' || b === 'EVERY' || a === b
}

/**
 * Масове затвердження розкладів усіх груп. Розклади з блокуючими конфліктами
 * бекенд пропускає — після запуску показуємо, які саме групи й чому, а зайняту
 * аудиторію можна замінити вручну або автоматично й затвердити повторно.
 */
export function SchedulePublishAllDialog({
  open,
  onOpenChange,
  drafts,
  periodSchedules,
}: Props) {
  const publishMut = usePublishManySchedules()
  const autoMut = useAutoAssignRooms()
  const [skipped, setSkipped] = useState<PublishManySkippedDto[] | null>(null)
  // entryId → як замінено аудиторію в цьому діалозі.
  const [resolved, setResolved] = useState<Map<string, Resolution>>(new Map())

  const blockedLocally = drafts.filter((s) =>
    s.entries.some((e) => e.hasBlockingConflict),
  ).length

  const roomConflictSchedules = (skipped ?? [])
    .filter((s) =>
      s.blockingConflicts.some(
        (c) => c.kind === 'CLASSROOM_BUSY' && !resolved.has(c.entryId),
      ),
    )
    .map((s) => s.scheduleId)

  const busy = publishMut.isPending || autoMut.isPending

  function publish(scheduleIds: string[]) {
    publishMut.mutate(scheduleIds, {
      onSuccess: (result) => {
        setResolved(new Map())
        if (result.skipped.length > 0) setSkipped(result.skipped)
        else onOpenChange(false)
      },
    })
  }

  function autoAssign() {
    autoMut.mutate(roomConflictSchedules, {
      onSuccess: (result) => {
        setResolved((prev) => {
          const next = new Map(prev)
          for (const c of result.changes) {
            if (c.toRoom !== null) next.set(c.entryId, c)
          }
          return next
        })
      },
    })
  }

  function markManual(entryId: string) {
    setResolved((prev) => new Map(prev).set(entryId, null))
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Затвердити розклад усіх груп</DialogTitle>
          <DialogDescription>
            {skipped
              ? 'Частину розкладів не затверджено через конфлікти. Зайняту аудиторію можна замінити тут же.'
              : `Буде опубліковано чернеток: ${drafts.length}. Студенти та викладачі одразу побачать розклад.`}
          </DialogDescription>
        </DialogHeader>

        {skipped ? (
          <SkippedList
            skipped={skipped}
            periodSchedules={periodSchedules}
            resolved={resolved}
            onManualChange={markManual}
          />
        ) : (
          blockedLocally > 0 && (
            <ScheduleNotice>
              Груп із конфліктами викладачів чи аудиторій:{' '}
              <span className="font-mono font-medium text-foreground tabular-nums">{blockedLocally}</span>.
              Їхній розклад лишиться чернеткою, решту буде затверджено.
            </ScheduleNotice>
          )
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          {skipped ? (
            <Button
              variant="outline"
              onClick={autoAssign}
              disabled={busy || roomConflictSchedules.length === 0}
              title="Підібрати вільні аудиторії: спершу кабінет, завідувач якого — викладач пари"
            >
              {autoMut.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <DoorOpen />
              )}
              Розставити автоматично
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
              {skipped ? 'Закрити' : 'Скасувати'}
            </Button>
            <Button
              onClick={() =>
                publish(skipped ? skipped.map((s) => s.scheduleId) : drafts.map((s) => s.id))
              }
              disabled={busy || (!skipped && drafts.length === 0)}
            >
              {publishMut.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <CheckCircle2 className="mr-1.5 h-4 w-4" />
              )}
              {skipped ? 'Затвердити повторно' : 'Затвердити'}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ─── Список незатверджених груп ──────────────────────────────────────────────

function SkippedList({
  skipped,
  periodSchedules,
  resolved,
  onManualChange,
}: {
  skipped: PublishManySkippedDto[]
  periodSchedules: ScheduleDto[]
  resolved: ReadonlyMap<string, Resolution>
  onManualChange: (entryId: string) => void
}) {
  const { data: classrooms = [] } = useClassrooms()
  const updateMut = useUpdateEntry()

  const allEntries = useMemo(
    () =>
      periodSchedules.flatMap((s) =>
        s.entries.map((e) => ({ ...e, shift: s.shift })),
      ),
    [periodSchedules],
  )
  const entryById = useMemo(
    () => new Map(allEntries.map((e) => [e.id, e])),
    [allEntries],
  )

  /**
   * Лише аудиторії, вільні саме в слоті цього заняття. Пари іншої зміни
   * в той самий слот аудиторію не займають (як і на бекенді).
   */
  function roomOptions(conflict: BlockingConflictDto): ComboboxOption[] {
    const shift = entryById.get(conflict.entryId)?.shift ?? 1
    const busy = new Set(
      allEntries
        .filter(
          (e) =>
            e.id !== conflict.entryId &&
            e.shift === shift &&
            e.dayOfWeek === conflict.dayOfWeek &&
            e.slotNumber === conflict.slotNumber &&
            paritiesOverlap(e.weekParity, conflict.weekParity),
        )
        .map((e) => e.classroom?.id)
        .filter((id): id is string => !!id),
    )
    return classrooms
      .filter((c) => !busy.has(c.id))
      .map((c) => ({ id: c.id, label: `№${c.number}`, sublabel: c.name }))
  }

  function changeRoom(entryId: string, classroomId: string) {
    if (!classroomId) return
    updateMut.mutate(
      { id: entryId, data: { classroomId } },
      { onSuccess: () => onManualChange(entryId) },
    )
  }

  return (
    <div className="max-h-[55vh] space-y-3 overflow-y-auto">
      {skipped.map((s) => (
        <div key={s.scheduleId} className="rounded-md border border-border p-3">
          <p className="text-sm font-medium">{s.groupName}</p>
          <ul className="mt-2 space-y-2">
            {s.blockingConflicts.map((c) => {
              const isResolved = resolved.has(c.entryId)
              const auto = resolved.get(c.entryId)
              return (
                <li key={`${c.entryId}:${c.kind}`} className="space-y-1.5">
                  <p
                    className={cn(
                      'text-xs text-muted-foreground',
                      isResolved && 'line-through',
                    )}
                  >
                    {c.message}
                  </p>
                  {auto && (
                    <p className="text-xs text-emerald-700 dark:text-emerald-400">
                      Авто: №{auto.fromRoom} → №{auto.toRoom}
                      {auto.ownRoom && ' (кабінет викладача)'}
                    </p>
                  )}
                  {c.kind === 'CLASSROOM_BUSY' && (
                    <div className="flex items-center gap-2">
                      <div className="min-w-0 flex-1">
                        <Combobox
                          options={roomOptions(c)}
                          value={entryById.get(c.entryId)?.classroom?.id ?? ''}
                          onChange={(id) => changeRoom(c.entryId, id)}
                          placeholder="Замінити аудиторію…"
                        />
                      </div>
                      {isResolved && (
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </div>
  )
}
