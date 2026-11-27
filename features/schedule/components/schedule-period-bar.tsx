'use client'

import { useState } from 'react'
import { CalendarDays, ChevronLeft, ChevronRight, Loader2, Pencil, RotateCcw } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { useSetSchedulePeriod } from '../api'
import { formatFullDate, formatShortDate, type PeriodWeek } from '../lib/schedule-weeks'
import type { ScheduleDto } from '../types'

interface Props {
  schedule: ScheduleDto
  weeks: PeriodWeek[]
  weekNumber: number
  onWeekChange: (weekNumber: number) => void
  /** Чи може користувач змінювати період (диспетчер і семестр не заблоковано). */
  canEdit: boolean
}

/**
 * Період дії розкладу («з … по …») і навігація по тижнях цього періоду.
 * Редагується тижнева сітка обраної парності — зміни діють на всі тижні
 * цієї парності в межах періоду.
 */
export function SchedulePeriodBar({ schedule, weeks, weekNumber, onWeekChange, canEdit }: Props) {
  const [editOpen, setEditOpen] = useState(false)
  const { period } = schedule
  const week = weeks[weekNumber - 1]
  const firstDay = week?.days.find((d) => d.inPeriod) ?? week?.days[0]
  const lastDay = week ? [...week.days].reverse().find((d) => d.inPeriod) ?? week.days[4] : undefined

  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-lg border border-border bg-card px-4 py-3">
      <div className="flex items-center gap-2 text-sm">
        <CalendarDays className="w-4 h-4 text-muted-foreground shrink-0" />
        <span>
          Діє з <span className="font-semibold tabular-nums">{formatFullDate(period.validFrom)}</span>{' '}
          по <span className="font-semibold tabular-nums">{formatFullDate(period.validTo)}</span>
        </span>
        <span className="text-muted-foreground">· {period.weeks} тиж.</span>
        <Badge
          variant="outline"
          className="font-normal"
          title={
            period.isCustom
              ? 'Період задано вручну'
              : `Розраховано: початок семестру + ${period.teachingWeeks} тиж. теоретичного навчання за графіком`
          }
        >
          {period.isCustom ? 'задано вручну' : 'за графіком'}
        </Badge>
        {canEdit && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2"
            onClick={() => setEditOpen(true)}
            title="Змінити період дії"
          >
            <Pencil className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {week && (
        <div className="flex items-center gap-1">
          <Button
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => onWeekChange(weekNumber - 1)}
            disabled={weekNumber <= 1}
            aria-label="Попередній тиждень"
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <div className="min-w-56 px-2 text-center text-sm">
            <span className="font-medium">Тиждень {week.number}</span>
            <span className="text-muted-foreground"> з {weeks.length}</span>
            <span className="text-muted-foreground tabular-nums">
              {' '}
              · {firstDay && formatShortDate(firstDay.date)}–{lastDay && formatShortDate(lastDay.date)}
            </span>
            <span
              className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs text-muted-foreground"
            >
              {week.parity === 'ODD' ? 'непарний' : 'парний'}
            </span>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-8 w-8 p-0"
            onClick={() => onWeekChange(weekNumber + 1)}
            disabled={weekNumber >= weeks.length}
            aria-label="Наступний тиждень"
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}

      {editOpen && (
        <SchedulePeriodDialog open={editOpen} onOpenChange={setEditOpen} schedule={schedule} />
      )}
    </div>
  )
}

function SchedulePeriodDialog({
  open,
  onOpenChange,
  schedule,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  schedule: ScheduleDto
}) {
  const [validFrom, setValidFrom] = useState(schedule.period.validFrom)
  const [validTo, setValidTo] = useState(schedule.period.validTo)
  const mutation = useSetSchedulePeriod()

  const invalid = !validFrom || !validTo || validFrom > validTo

  function save(next: { validFrom: string | null; validTo: string | null }) {
    mutation.mutate(
      {
        groupId: schedule.groupId,
        academicYear: schedule.academicYear,
        semesterNumber: schedule.semesterNumber,
        ...next,
      },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Період дії розкладу</DialogTitle>
          <DialogDescription>
            {schedule.groupName} · семестр {schedule.semesterNumber}. Тиждень, у який
            потрапляє дата початку, — перший (непарний). Поза періодом заняття в
            журналі та календарі не показуються.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="period-from">З</Label>
            <Input
              id="period-from"
              type="date"
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="period-to">По (включно)</Label>
            <Input
              id="period-to"
              type="date"
              value={validTo}
              min={validFrom}
              onChange={(e) => setValidTo(e.target.value)}
            />
          </div>
        </div>
        {validFrom && validTo && validFrom > validTo && (
          <p className="text-xs text-destructive">Дата початку пізніша за дату завершення.</p>
        )}

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            variant="ghost"
            onClick={() => save({ validFrom: null, validTo: null })}
            disabled={mutation.isPending || !schedule.period.isCustom}
            title={`Від початку семестру на ${schedule.period.teachingWeeks} тиж. за графіком навчального процесу`}
          >
            <RotateCcw className="w-4 h-4 mr-1.5" />
            За графіком
          </Button>
          <Button onClick={() => save({ validFrom, validTo })} disabled={mutation.isPending || invalid}>
            {mutation.isPending && <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />}
            Зберегти
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
