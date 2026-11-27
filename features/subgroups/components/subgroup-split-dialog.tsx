'use client'

import { useState } from 'react'
import { Loader2, Save, Shuffle } from 'lucide-react'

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
import { ButtonGroup } from '@/components/ui/button-group'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'

import { useAutoSplitSubgroups, useSetSubgroups, useSubgroupSplit } from '../api'
import type { SubgroupSplitDto } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  componentTermId: string
  groupId: string
  groupName: string
  academicYear: string
  /** Підгрупа заняття, з якого відкрили діалог, — підсвічуємо її. */
  highlightSubgroup?: number
}

/** Чернетка: studentId → номер підгрупи (0 = не призначено). */
interface Draft {
  source: SubgroupSplitDto | null
  values: Record<string, number>
}

function draftFrom(split: SubgroupSplitDto): Draft {
  return {
    source: split,
    values: Object.fromEntries(split.students.map((s) => [s.studentId, s.subgroupNumber])),
  }
}

/**
 * Поділ студентів групи на підгрупи для однієї дисципліни. Поділ спільний для
 * всіх занять цієї дисципліни: саме з нього журнал бере склад підгрупи.
 */
export function SubgroupSplitDialog({
  open,
  onOpenChange,
  componentTermId,
  groupId,
  groupName,
  academicYear,
  highlightSubgroup,
}: Props) {
  const { data: split, isLoading } = useSubgroupSplit(componentTermId, groupId, academicYear, open)
  const setMut = useSetSubgroups()
  const autoMut = useAutoSplitSubgroups()

  const [draft, setDraft] = useState<Draft>({ source: null, values: {} })
  const [autoCount, setAutoCount] = useState(2)
  const [confirmAuto, setConfirmAuto] = useState(false)

  // Нові дані з сервера (перше завантаження чи результат збереження) —
  // перезаписують чернетку. Без useEffect: коригуємо стан під час рендеру.
  if (split && split !== draft.source) {
    setDraft(draftFrom(split))
    setAutoCount(Math.max(2, split.subgroupCount))
  }

  const busy = setMut.isPending || autoMut.isPending
  const subgroupCount = split?.subgroupCount ?? 0
  const numbers = Array.from({ length: subgroupCount }, (_, i) => i + 1)

  const counts = numbers.map(
    (n) => Object.values(draft.values).filter((v) => v === n).length,
  )
  const unassigned = Object.values(draft.values).filter((v) => v === 0).length
  const hasSaved = split?.students.some((s) => s.subgroupNumber > 0) ?? false
  const dirty =
    split?.students.some((s) => (draft.values[s.studentId] ?? 0) !== s.subgroupNumber) ?? false

  // Закриття скасовує незбережені правки: при наступному відкритті чернетка
  // знову візьметься з сервера.
  function handleOpenChange(next: boolean) {
    if (!next) setDraft({ source: null, values: {} })
    onOpenChange(next)
  }

  function handleSave() {
    setMut.mutate({
      componentTermId,
      data: {
        groupId,
        academicYear,
        assignments: Object.entries(draft.values)
          .filter(([, n]) => n > 0)
          .map(([studentId, subgroupNumber]) => ({ studentId, subgroupNumber })),
      },
    })
  }

  function runAutoSplit() {
    setConfirmAuto(false)
    autoMut.mutate({
      componentTermId,
      data: { groupId, academicYear, subgroupCount: autoCount },
    })
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Підгрупи{split ? ` · ${split.componentName}` : ''}</DialogTitle>
            <DialogDescription>
              Група {groupName}. Поділ діє для всіх занять цієї дисципліни — журнал
              підгрупи показує лише її студентів.
            </DialogDescription>
          </DialogHeader>

          {isLoading || !split ? (
            <Skeleton className="h-64 w-full" />
          ) : subgroupCount < 2 ? (
            <p className="text-sm text-muted-foreground">
              За робочим навчальним планом ця дисципліна не ділиться на підгрупи.
              Щоб її поділити, вкажіть кількість підгруп у РНП групи.
            </p>
          ) : (
            <>
              {/* ── Лічильники + авто-поділ ── */}
              <div className="flex flex-wrap items-center gap-2">
                {numbers.map((n, i) => (
                  <span
                    key={n}
                    className={cn(
                      'rounded-md border px-2 py-0.5 text-xs',
                      highlightSubgroup === n && 'border-primary bg-primary/5 font-medium',
                    )}
                  >
                    {n} підгр.: {counts[i]}
                  </span>
                ))}
                <span
                  className={cn(
                    'rounded-md border px-2 py-0.5 text-xs',
                    unassigned > 0
                      ? 'border-amber-400/70 text-amber-700 dark:text-amber-400'
                      : 'text-muted-foreground',
                  )}
                >
                  Не призначено: {unassigned}
                </span>

                <div className="ml-auto flex items-center gap-2">
                  {subgroupCount > 2 && (
                    <Select
                      value={String(autoCount)}
                      onValueChange={(v) => setAutoCount(Number(v))}
                      disabled={busy}
                    >
                      <SelectTrigger className="h-8 w-[130px] text-sm">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {numbers
                          .filter((n) => n >= 2)
                          .map((n) => (
                            <SelectItem key={n} value={String(n)}>
                              на {n} підгрупи
                            </SelectItem>
                          ))}
                      </SelectContent>
                    </Select>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => (hasSaved ? setConfirmAuto(true) : runAutoSplit())}
                    disabled={busy || split.students.length === 0}
                    title="Розбити список групи (за абеткою) на рівні послідовні частини"
                  >
                    {autoMut.isPending ? (
                      <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                    ) : (
                      <Shuffle className="w-4 h-4 mr-1.5" />
                    )}
                    Поділити порівну
                  </Button>
                </div>
              </div>

              {/* ── Ручне редагування ── */}
              <div className="min-h-0 flex-1 overflow-y-auto rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-10">№</TableHead>
                      <TableHead>Студент</TableHead>
                      <TableHead className="w-[1%] whitespace-nowrap">Підгрупа</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {split.students.map((s, i) => {
                      const value = draft.values[s.studentId] ?? 0
                      return (
                        <TableRow
                          key={s.studentId}
                          className={cn(value === 0 && 'bg-amber-50/60 dark:bg-amber-950/20')}
                        >
                          <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                          <TableCell>{s.fullName}</TableCell>
                          <TableCell>
                            <ButtonGroup aria-label={`Підгрупа: ${s.fullName}`}>
                              {[0, ...numbers].map((n) => (
                                <Button
                                  key={n}
                                  type="button"
                                  size="sm"
                                  variant={value === n ? 'default' : 'outline'}
                                  className="h-7 min-w-8 px-2"
                                  aria-pressed={value === n}
                                  title={n === 0 ? 'Не призначено' : `${n} підгрупа`}
                                  disabled={busy}
                                  onClick={() =>
                                    setDraft((prev) => ({
                                      ...prev,
                                      values: { ...prev.values, [s.studentId]: n },
                                    }))
                                  }
                                >
                                  {n === 0 ? '—' : n}
                                </Button>
                              ))}
                            </ButtonGroup>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                    {split.students.length === 0 && (
                      <TableRow>
                        <TableCell colSpan={3} className="py-6 text-center text-sm text-muted-foreground">
                          У групі немає активних студентів.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => handleOpenChange(false)} disabled={busy}>
              {dirty ? 'Скасувати' : 'Закрити'}
            </Button>
            {subgroupCount >= 2 && (
              <Button onClick={handleSave} disabled={busy || !dirty}>
                {setMut.isPending ? (
                  <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
                ) : (
                  <Save className="w-4 h-4 mr-1.5" />
                )}
                Зберегти
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={confirmAuto} onOpenChange={setConfirmAuto}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Перерозподілити студентів?</AlertDialogTitle>
            <AlertDialogDescription>
              Поточний поділ{dirty ? ' і незбережені зміни' : ''} буде замінено: список групи
              за абеткою розіб&apos;ється на {autoCount} рівні частини.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Скасувати</AlertDialogCancel>
            <AlertDialogAction onClick={runAutoSplit}>Перерозподілити</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
