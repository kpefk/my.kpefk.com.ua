'use client'

import { useState } from 'react'
import { Loader2, TriangleAlert } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import { useCreatePracticePeriods, useUpdatePracticePeriod } from '../api'
import {
  PRACTICE_MODE_LABELS,
  PRACTICE_TYPE_LABELS,
  type PracticeOptionDto,
  type PracticePeriodDto,
  type PracticePeriodFields,
  type PracticeScheduleMode,
} from '../types'

const DAYS = [
  { day: 1, short: 'Пн' },
  { day: 2, short: 'Вт' },
  { day: 3, short: 'Ср' },
  { day: 4, short: 'Чт' },
  { day: 5, short: 'Пт' },
  { day: 6, short: 'Сб' },
]

const MODE_HINTS: Record<PracticeScheduleMode, string> = {
  FULL_TIME: 'У дати практики пар немає. Тижні віднімаються від тижнів навчання для норми пар.',
  WEEKDAYS: 'Практика паралельно із заняттями: в обрані дні пар немає, в інші розклад діє.',
  PARTIAL_DAY: 'В обрані дні практика займає лише вказані пари, решта пар дня лишається.',
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  groupName: string
  academicYear: string
  practices: PracticeOptionDto[]
  siblingGroups: { groupId: string; groupName: string }[]
  /** Номер останньої пари для форми навчання групи. */
  maxSlot: number
  /** Редагування наявного періоду; без нього — створення. */
  period?: PracticePeriodDto
  /** Практика, обрана заздалегідь (кнопка біля конкретної практики). */
  defaultPracticeId?: string
}

/**
 * Період практики групи за наказом (Положення про практичну підготовку ФПО,
 * п. 4.5). Режим — суцільно або паралельно із заняттями (п. 2.3).
 */
export function SchedulePracticeDialog({
  open,
  onOpenChange,
  groupId,
  groupName,
  academicYear,
  practices,
  siblingGroups,
  maxSlot,
  period,
  defaultPracticeId,
}: Props) {
  const [practiceId, setPracticeId] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [mode, setMode] = useState<PracticeScheduleMode>('FULL_TIME')
  const [days, setDays] = useState<number[]>([])
  const [slotFrom, setSlotFrom] = useState(1)
  const [slotTo, setSlotTo] = useState(2)
  const [orderNumber, setOrderNumber] = useState('')
  const [orderDate, setOrderDate] = useState('')
  const [notes, setNotes] = useState('')
  const [extraGroups, setExtraGroups] = useState<string[]>([])

  const createMut = useCreatePracticePeriods()
  const updateMut = useUpdatePracticePeriod()
  const pending = createMut.isPending || updateMut.isPending

  // Скидання стану при відкритті — під час рендеру, а не в ефекті.
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setPracticeId(
        period?.curriculumComponentTermId ??
          defaultPracticeId ??
          practices[0]?.curriculumComponentTermId ??
          '',
      )
      setDateFrom(period?.dateFrom ?? '')
      setDateTo(period?.dateTo ?? '')
      setMode(period?.mode ?? 'FULL_TIME')
      setDays(period?.daysOfWeek ?? [])
      setSlotFrom(period?.slotFrom ?? 1)
      setSlotTo(period?.slotTo ?? Math.min(2, maxSlot))
      setOrderNumber(period?.orderNumber ?? '')
      setOrderDate(period?.orderDate ?? '')
      setNotes(period?.notes ?? '')
      setExtraGroups([])
    }
  }

  const practice = practices.find((p) => p.curriculumComponentTermId === practiceId)
  const parallelNotEducational =
    mode !== 'FULL_TIME' && practice !== undefined && practice.practiceType !== 'EDUCATIONAL'

  const errors: string[] = []
  if (!practiceId) errors.push('Оберіть практику.')
  if (!dateFrom || !dateTo) errors.push('Вкажіть дати практики.')
  else if (dateTo < dateFrom) errors.push('Дата завершення раніша за дату початку.')
  if (mode !== 'FULL_TIME' && days.length === 0) errors.push('Оберіть дні тижня.')
  if (mode === 'PARTIAL_DAY' && slotTo < slotFrom) errors.push('Остання пара раніша за першу.')

  function toggleDay(day: number) {
    setDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    )
  }

  function toggleGroup(id: string) {
    setExtraGroups((prev) => (prev.includes(id) ? prev.filter((g) => g !== id) : [...prev, id]))
  }

  function submit() {
    if (errors.length > 0) return
    const fields: PracticePeriodFields = {
      curriculumComponentTermId: practiceId,
      dateFrom,
      dateTo,
      mode,
      daysOfWeek: mode === 'FULL_TIME' ? [] : days,
      slotFrom: mode === 'PARTIAL_DAY' ? slotFrom : null,
      slotTo: mode === 'PARTIAL_DAY' ? slotTo : null,
      orderNumber: orderNumber.trim() || null,
      orderDate: orderDate || null,
      notes: notes.trim() || null,
    }
    const close = { onSuccess: () => onOpenChange(false) }
    if (period) {
      updateMut.mutate({ id: period.id, data: fields }, close)
    } else {
      createMut.mutate(
        { ...fields, academicYear, groupIds: [groupId, ...extraGroups] },
        close,
      )
    }
  }

  const slots = Array.from({ length: maxSlot }, (_, i) => i + 1)

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{period ? 'Змінити період практики' : 'Період практики'}</DialogTitle>
          <DialogDescription>
            Група {groupName}, {academicYear}. У дні практики заняття групи не проводяться —
            розклад і журнал їх не показують.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-1">
          <div className="space-y-1">
            <Label className="text-xs">Практика з РНП</Label>
            <Select value={practiceId || undefined} onValueChange={setPracticeId}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="— Оберіть практику —" />
              </SelectTrigger>
              <SelectContent>
                {practices.map((p) => (
                  <SelectItem key={p.curriculumComponentTermId} value={p.curriculumComponentTermId}>
                    {p.practiceName} · сем. {p.semesterNumber}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {practice && (
              <p className="text-xs text-muted-foreground">
                {practice.practiceType ? PRACTICE_TYPE_LABELS[practice.practiceType] : 'Практика'}
                {practice.durationWeeks !== null
                  ? ` · за РНП ${practice.durationWeeks} тиж.`
                  : ' · тривалість у РНП не вказана'}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="practice-from" className="text-xs">
                З
              </Label>
              <Input
                id="practice-from"
                type="date"
                className="h-9"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="practice-to" className="text-xs">
                По (включно)
              </Label>
              <Input
                id="practice-to"
                type="date"
                className="h-9"
                value={dateTo}
                min={dateFrom || undefined}
                onChange={(e) => setDateTo(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label className="text-xs">Як співвідноситься із заняттями</Label>
            <RadioGroup
              value={mode}
              onValueChange={(v) => setMode(v as PracticeScheduleMode)}
              className="gap-2"
            >
              {(Object.keys(PRACTICE_MODE_LABELS) as PracticeScheduleMode[]).map((m) => (
                <label
                  key={m}
                  className={cn(
                    'flex cursor-pointer items-start gap-2.5 rounded-md border border-border p-2.5 transition-colors',
                    mode === m && 'border-primary/50 bg-primary/5',
                  )}
                >
                  <RadioGroupItem value={m} className="mt-0.5" />
                  <span className="space-y-0.5">
                    <span className="block text-sm font-medium">{PRACTICE_MODE_LABELS[m]}</span>
                    <span className="block text-xs text-muted-foreground">{MODE_HINTS[m]}</span>
                  </span>
                </label>
              ))}
            </RadioGroup>
          </div>

          {mode !== 'FULL_TIME' && (
            <div className="space-y-1.5">
              <Label className="text-xs">Дні практики</Label>
              <div className="flex flex-wrap gap-1.5">
                {DAYS.map((d) => (
                  <Button
                    key={d.day}
                    type="button"
                    size="sm"
                    variant={days.includes(d.day) ? 'default' : 'outline'}
                    className="w-11"
                    aria-pressed={days.includes(d.day)}
                    onClick={() => toggleDay(d.day)}
                  >
                    {d.short}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {mode === 'PARTIAL_DAY' && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">З пари</Label>
                <Select value={String(slotFrom)} onValueChange={(v) => setSlotFrom(Number(v))}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {slots.map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">По пару</Label>
                <Select value={String(slotTo)} onValueChange={(v) => setSlotTo(Number(v))}>
                  <SelectTrigger className="h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {slots.map((s) => (
                      <SelectItem key={s} value={String(s)}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          {parallelNotEducational && (
            <p className="flex gap-2 rounded-md border border-amber-500/30 bg-amber-500/5 p-2.5 text-xs text-amber-700 dark:text-amber-400">
              <TriangleAlert className="size-4 shrink-0" />
              Паралельно із заняттями нормативно проводиться лише навчальна практика (п. 2.3
              Положення про практичну підготовку ФПО). Зберегти можна, але перевірте наказ.
            </p>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="practice-order" className="text-xs">
                Наказ №
              </Label>
              <Input
                id="practice-order"
                className="h-9"
                value={orderNumber}
                maxLength={50}
                onChange={(e) => setOrderNumber(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="practice-order-date" className="text-xs">
                Дата наказу
              </Label>
              <Input
                id="practice-order-date"
                type="date"
                className="h-9"
                value={orderDate}
                onChange={(e) => setOrderDate(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="practice-notes" className="text-xs">
              Примітка
            </Label>
            <Textarea
              id="practice-notes"
              rows={2}
              value={notes}
              maxLength={500}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {!period && siblingGroups.length > 0 && (
            <div className="space-y-1.5">
              <Label className="text-xs">Також задати групам того самого РНП</Label>
              <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                {siblingGroups.map((g) => (
                  <label key={g.groupId} className="flex cursor-pointer items-center gap-2">
                    <Checkbox
                      checked={extraGroups.includes(g.groupId)}
                      onCheckedChange={() => toggleGroup(g.groupId)}
                    />
                    <span className="text-sm">{g.groupName}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Скасувати
          </Button>
          <Button
            onClick={submit}
            disabled={errors.length > 0 || pending}
            title={errors.join(' ') || undefined}
          >
            {pending && <Loader2 className="mr-1.5 size-4 animate-spin" />}
            Зберегти
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
