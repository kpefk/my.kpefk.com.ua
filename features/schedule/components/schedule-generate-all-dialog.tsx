'use client'

import { useState } from 'react'
import { CheckCircle2, Lock, Loader2 } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'

import { useGenerateAll } from '../api'
import type { EligibleGroupDto, GenerateAllPayload } from '../types'
import { ScheduleNotice } from './schedule-notice'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  academicYear: string
  defaultSemester: number
  /** Доступні для генерації групи (з бекенду, вже без архівних). */
  groups: EligibleGroupDto[]
}

const SEMESTER_OPTIONS = [1, 2]

type Scope = 'all' | 'courses' | 'groups'

const SCOPE_LABELS: { id: Scope; label: string }[] = [
  { id: 'all', label: 'Усі групи' },
  { id: 'courses', label: 'Паралель' },
  { id: 'groups', label: 'Окремі групи' },
]

/**
 * Масова генерація розкладу: всім, обраним паралелям або обраним групам.
 *
 * Батько рендерить компонент лише поки діалог відкритий, тож стан вибору
 * і результат мутації скидаються самим монтуванням — ефект-скидання не потрібен.
 */
export function ScheduleGenerateAllDialog({
  open,
  onOpenChange,
  academicYear,
  defaultSemester,
  groups,
}: Props) {
  const [semester, setSemester] = useState(defaultSemester)
  const [scope, setScope] = useState<Scope>('all')
  const [selectedCourses, setSelectedCourses] = useState<number[]>([])
  const [selectedGroups, setSelectedGroups] = useState<string[]>([])

  const generateAll = useGenerateAll()
  const result = generateAll.data

  const endYear = Number(academicYear.split('-')[1])
  const semesterLocked = new Date() > new Date(endYear, 5, 30)

  // Курси, які реально трапляються серед доступних груп.
  const availableCourses = [
    ...new Set(
      groups
        .map((g) => g.course)
        .filter((c): c is number => c !== null),
    ),
  ].sort((a, b) => a - b)

  function toggleCourse(course: number) {
    setSelectedCourses((prev) =>
      prev.includes(course) ? prev.filter((c) => c !== course) : [...prev, course],
    )
  }

  function toggleGroup(groupId: string) {
    setSelectedGroups((prev) =>
      prev.includes(groupId) ? prev.filter((g) => g !== groupId) : [...prev, groupId],
    )
  }

  // Скільки груп зачепить поточний вибір.
  const affectedCount =
    scope === 'all'
      ? groups.length
      : scope === 'courses'
        ? groups.filter((g) => g.course !== null && selectedCourses.includes(g.course))
            .length
        : selectedGroups.length

  const canRun =
    !semesterLocked &&
    !generateAll.isPending &&
    (scope === 'all' ||
      (scope === 'courses' && selectedCourses.length > 0) ||
      (scope === 'groups' && selectedGroups.length > 0))

  function run() {
    const payload: GenerateAllPayload = { academicYear, semesterNumber: semester }
    if (scope === 'courses') payload.courses = selectedCourses
    if (scope === 'groups') payload.groupIds = selectedGroups
    generateAll.mutate(payload)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Масова генерація розкладу</DialogTitle>
          <DialogDescription>
            Перегенерує розклади обраних груп на {academicYear}. Наявні розклади
            цих груп буде перезаписано; закріплені заняття збережуться.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4 py-2">
          {semesterLocked ? (
            <ScheduleNotice tone="info" icon={Lock}>
              2-й семестр навчального року {academicYear} завершено. Генерація розкладу
              заблокована.
            </ScheduleNotice>
          ) : (
            <>
              <div className="flex items-end gap-3">
                <div className="flex flex-col gap-1.5">
                  <Label>Семестр</Label>
                  <Select
                    value={String(semester)}
                    onValueChange={(v) => setSemester(Number(v))}
                    disabled={generateAll.isPending}
                  >
                    <SelectTrigger className="h-9 min-w-[140px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {SEMESTER_OPTIONS.map((s) => (
                        <SelectItem key={s} value={String(s)}>
                          Семестр {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <p className="text-xs text-muted-foreground pb-2">
                  Рік: <span className="font-medium text-foreground">{academicYear}</span>
                </p>
              </div>

              {/* Обсяг генерації */}
              <div className="flex flex-col gap-1.5">
                <Label>Кому генеруємо</Label>
                <div className="inline-flex rounded-md border border-border p-0.5 w-fit">
                  {SCOPE_LABELS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setScope(s.id)}
                      disabled={generateAll.isPending}
                      className={cn(
                        'px-3 h-8 text-sm rounded-[5px] transition-colors disabled:opacity-50',
                        scope === s.id
                          ? 'bg-primary text-primary-foreground'
                          : 'text-muted-foreground hover:text-foreground',
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              {scope === 'courses' && (
                <div className="flex flex-wrap gap-2">
                  {availableCourses.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      Не вдалося визначити курс жодної групи — скористайтесь
                      вибором окремих груп.
                    </p>
                  ) : (
                    availableCourses.map((course) => {
                      const count = groups.filter((g) => g.course === course).length
                      const active = selectedCourses.includes(course)
                      return (
                        <button
                          key={course}
                          type="button"
                          onClick={() => toggleCourse(course)}
                          className={cn(
                            'rounded-md border px-3 py-1.5 text-sm transition-colors',
                            active
                              ? 'border-primary bg-primary/10 text-primary font-medium'
                              : 'border-border text-muted-foreground hover:text-foreground',
                          )}
                        >
                          {course} курс
                          <span className="ml-1.5 text-[11px] opacity-70">
                            ({count})
                          </span>
                        </button>
                      )
                    })
                  )}
                </div>
              )}

              {scope === 'groups' && (
                <div className="max-h-56 overflow-y-auto rounded-md border border-border divide-y divide-border">
                  {groups.map((g) => (
                    <label
                      key={g.groupId}
                      className="flex items-center gap-2.5 px-3 py-2 text-sm cursor-pointer hover:bg-muted/40"
                    >
                      <Checkbox
                        checked={selectedGroups.includes(g.groupId)}
                        onCheckedChange={() => toggleGroup(g.groupId)}
                      />
                      <span className="flex-1">{g.groupName}</span>
                      {g.course !== null && (
                        <span className="text-[11px] text-muted-foreground">
                          {g.course} курс
                        </span>
                      )}
                      {!g.hasWorkingCurriculum && (
                        <span className="text-[11px] text-amber-600 dark:text-amber-400">
                          немає РНП
                        </span>
                      )}
                    </label>
                  ))}
                  {groups.length === 0 && (
                    <p className="px-3 py-2 text-xs text-muted-foreground">
                      Немає доступних груп.
                    </p>
                  )}
                </div>
              )}

              {!result && (
                <ScheduleNotice>
                  Буде опрацьовано груп:{' '}
                  <span className="font-mono font-medium text-foreground tabular-nums">{affectedCount}</span>.
                  Операція може зайняти кілька секунд і перезапише наявні розклади цих груп на обраний
                  семестр.
                </ScheduleNotice>
              )}
            </>
          )}

          {result && (
            <div className="space-y-2">
              <div className="flex items-center gap-2 rounded-md border border-border bg-muted/30 px-3 py-2 text-sm">
                <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                Опрацьовано <b>{result.groupsProcessed}</b> груп · усього{' '}
                <b>{result.totalEntries}</b> занять
              </div>
              <ul className="max-h-56 overflow-y-auto rounded-md border border-border divide-y divide-border">
                {result.results.map((r) => (
                  <li
                    key={r.groupId}
                    className="flex items-start justify-between gap-2 px-3 py-1.5 text-xs"
                  >
                    <span className="font-medium">{r.groupName}</span>
                    <span className="text-right text-muted-foreground">
                      {r.entries} занять
                      {r.warnings.length > 0 && (
                        <span className="block text-amber-600 dark:text-amber-400">
                          {r.entries === 0 && r.semesterNumber === 0
                            ? r.warnings[0]
                            : `${r.warnings.length} попереджень`}
                        </span>
                      )}
                    </span>
                  </li>
                ))}
                {result.results.length === 0 && (
                  <li className="px-3 py-2 text-xs text-muted-foreground">
                    Немає груп із РНП на цей семестр.
                  </li>
                )}
              </ul>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {result ? 'Закрити' : 'Скасувати'}
          </Button>
          {!result && (
            <Button onClick={run} disabled={!canRun}>
              {generateAll.isPending && (
                <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
              )}
              Згенерувати
              {affectedCount > 0 && scope !== 'all' ? ` (${affectedCount})` : ''}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
