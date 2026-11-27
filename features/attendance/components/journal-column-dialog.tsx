'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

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

import { useCreateJournalColumn, useUpdateJournalColumn } from '../api'
import type { JournalGridKey, JournalGridThematicColumnDto } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  gridKey: JournalGridKey
  /** Немає — створення нової колонки. */
  column: JournalGridThematicColumnDto | null
  /** Типова дата нової колонки (остання дата заняття або сьогодні). */
  defaultDate: string
  /** Назва за замовчуванням для нової колонки («Атестація 2»). */
  defaultTitle: string
  /** Підпис виду колонки за шкалою дисципліни. */
  kindLabel: string
}

/** Додати / змінити колонку тематичної оцінки (проміжної атестації). */
export function JournalColumnDialog({
  open,
  onOpenChange,
  gridKey,
  column,
  defaultDate,
  defaultTitle,
  kindLabel,
}: Props) {
  const createMut = useCreateJournalColumn()
  const updateMut = useUpdateJournalColumn()
  const [title, setTitle] = useState('')
  const [date, setDate] = useState('')
  const [syncedFor, setSyncedFor] = useState(false)

  // Значення беремо при кожному відкритті — без useEffect (як у LessonDetailsDialog).
  if (open !== syncedFor) {
    setSyncedFor(open)
    if (open) {
      setTitle(column?.title ?? defaultTitle)
      setDate(column?.date ?? defaultDate)
    }
  }

  const pending = createMut.isPending || updateMut.isPending
  const trimmed = title.trim()
  const valid = trimmed !== '' && date !== ''

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!valid) return
    const done = { onSuccess: () => onOpenChange(false) }
    if (column) {
      updateMut.mutate(
        {
          id: column.columnId,
          data: {
            ...(trimmed !== column.title ? { title: trimmed } : {}),
            ...(date !== column.date ? { date } : {}),
          },
        },
        done,
      )
    } else {
      createMut.mutate({ ...gridKey, title: trimmed, date }, done)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{column ? `Змінити: ${column.title}` : `Нова колонка: ${kindLabel}`}</DialogTitle>
          <DialogDescription>
            Колонка стане в журналі після занять до обраної дати включно. Пропозиція оцінки —
            середнє поточних оцінок з попередньої атестації до цієї дати.
          </DialogDescription>
        </DialogHeader>

        <form id="journal-column-form" className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="journal-column-title">Назва</Label>
            <Input
              id="journal-column-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={200}
              placeholder="Напр., Тема 1. Вступ"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="journal-column-date">Дата атестації</Label>
            <Input
              id="journal-column-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-44 tabular-nums"
            />
          </div>
        </form>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>
            Скасувати
          </Button>
          <Button type="submit" form="journal-column-form" disabled={!valid || pending}>
            {pending && <Loader2 className="animate-spin" />}
            {column ? 'Зберегти' : 'Додати'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
