'use client'

import { useState } from 'react'
import { BriefcaseBusiness, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

import { useDeletePracticePeriod, usePracticeOptions } from '../api'
import {
  describePractice,
  PRACTICE_TYPE_LABELS,
  type PracticeOptionDto,
  type PracticePeriodDto,
} from '../types'
import { SchedulePracticeDialog } from './schedule-practice-dialog'

interface Props {
  groupId: string
  groupName: string
  academicYear: string
  /** Наскрізний семестр групи (3, 4…); 0 — немає. */
  planSemesterNumber: number
  /** Періоди практики групи за рік (той самий запит, що й для сітки). */
  periods: PracticePeriodDto[]
  canEdit: boolean
  maxSlot: number
}

interface PracticeRow {
  key: string
  name: string
  practiceType: PracticeOptionDto['practiceType']
  durationWeeks: number | null
  option: PracticeOptionDto | undefined
  periods: PracticePeriodDto[]
}

/**
 * Практика семестру в конструкторі: замість пар — періоди за наказом. Без
 * заданих дат практика лишається тут як нагадування, генератор її не ставить.
 */
export function SchedulePracticeBar({
  groupId,
  groupName,
  academicYear,
  planSemesterNumber,
  periods,
  canEdit,
  maxSlot,
}: Props) {
  const { data: options } = usePracticeOptions(groupId, academicYear, canEdit)
  const deleteMut = useDeletePracticePeriod()

  const [dialog, setDialog] = useState<{ period?: PracticePeriodDto; practiceId?: string } | null>(
    null,
  )
  const [toDelete, setToDelete] = useState<PracticePeriodDto | null>(null)

  const practices = options?.practices ?? []
  const rows = buildRows(
    practices.filter((p) => p.planSemesterNumber === planSemesterNumber),
    periods.filter((p) => p.planSemesterNumber === planSemesterNumber),
  )
  if (rows.length === 0) return null

  return (
    <section className="rounded-lg border border-border bg-card">
      <header className="flex items-center gap-2 border-b border-border px-4 py-2.5">
        <BriefcaseBusiness className="size-4 text-muted-foreground" strokeWidth={1.75} />
        <h2 className="text-sm font-medium">Практика</h2>
        <span className="text-xs text-muted-foreground">
          парами не ставиться · у дні практики заняття групи не проводяться
        </span>
      </header>
      <ul className="divide-y divide-border">
        {rows.map((row) => (
          <li key={row.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
            <div className="min-w-0 flex-1 basis-56">
              <p className="truncate text-sm font-medium">{row.name}</p>
              <p className="text-xs text-muted-foreground">
                {row.practiceType ? PRACTICE_TYPE_LABELS[row.practiceType] : 'Практика'}
                {row.durationWeeks !== null && ` · за РНП ${row.durationWeeks} тиж.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {row.periods.length === 0 && (
                <span className="text-xs text-warning">
                  Дати не задано
                </span>
              )}
              {row.periods.map((p) => (
                <span
                  key={p.id}
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 py-0.5 pl-2 pr-0.5 text-xs tabular-nums"
                >
                  {p.warnings.length > 0 && (
                    <TriangleAlert
                      className="size-3.5 text-warning"
                      aria-label={p.warnings.join(' ')}
                    >
                      <title>{p.warnings.join(' ')}</title>
                    </TriangleAlert>
                  )}
                  <span title={p.orderNumber ? `Наказ № ${p.orderNumber}` : undefined}>
                    {describePractice(p)}
                  </span>
                  {canEdit && (
                    <>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6"
                        aria-label="Змінити період практики"
                        onClick={() => setDialog({ period: p })}
                      >
                        <Pencil className="size-3" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-6 text-muted-foreground hover:text-destructive"
                        aria-label="Видалити період практики"
                        onClick={() => setToDelete(p)}
                      >
                        <Trash2 className="size-3" />
                      </Button>
                    </>
                  )}
                </span>
              ))}
              {canEdit && row.option && (
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7"
                  onClick={() => setDialog({ practiceId: row.key })}
                >
                  <Plus className="size-3.5" />
                  Період
                </Button>
              )}
            </div>
          </li>
        ))}
      </ul>

      {dialog && (
        <SchedulePracticeDialog
          open
          onOpenChange={(open) => !open && setDialog(null)}
          groupId={groupId}
          groupName={groupName}
          academicYear={academicYear}
          practices={practices}
          siblingGroups={options?.siblingGroups ?? []}
          maxSlot={maxSlot}
          period={dialog.period}
          defaultPracticeId={dialog.practiceId}
        />
      )}

      <AlertDialog open={toDelete !== null} onOpenChange={(open) => !open && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Видалити період практики?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete &&
                `${toDelete.practiceName}, ${describePractice(toDelete)}. ` +
                  'Заняття групи в ці дні знову з’являться в розкладі й журналі.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Скасувати</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (toDelete) deleteMut.mutate(toDelete.id)
                setToDelete(null)
              }}
            >
              Видалити
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}

/** Практики семестру з РНП + періоди (навіть якщо РНП недоступний для перегляду). */
function buildRows(options: PracticeOptionDto[], periods: PracticePeriodDto[]): PracticeRow[] {
  const rows = new Map<string, PracticeRow>()
  for (const o of options) {
    rows.set(o.curriculumComponentTermId, {
      key: o.curriculumComponentTermId,
      name: o.practiceName,
      practiceType: o.practiceType,
      durationWeeks: o.durationWeeks,
      option: o,
      periods: [],
    })
  }
  for (const p of periods) {
    const row = rows.get(p.curriculumComponentTermId) ?? {
      key: p.curriculumComponentTermId,
      name: p.practiceName,
      practiceType: p.practiceType,
      durationWeeks: p.durationWeeks,
      option: undefined,
      periods: [],
    }
    row.periods.push(p)
    rows.set(row.key, row)
  }
  return [...rows.values()]
}
