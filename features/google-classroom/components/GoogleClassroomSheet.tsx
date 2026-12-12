'use client'

import { useMemo, useState } from 'react'
import { Archive, GraduationCap, Info, Loader2, Plus, RefreshCw, Search } from 'lucide-react'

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
import { Checkbox } from '@/components/ui/checkbox'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { getCurrentAcademicYear } from '@/lib/academic-year'
import { cn } from '@/lib/utils'

import {
  useArchiveClassroomCourses,
  useClassroomCourses,
  useCreateClassroomCourses,
  useSyncClassroomCourse,
} from '../api'
import type { ClassroomCourseRowDto } from '../types'
import { CourseStatusBadge, OpenCourseButton, formatSyncedAt, rowTitle } from './course-status'

const CURRENT_YEAR = getCurrentAcademicYear()
const YEAR_OPTIONS: string[] = Array.from({ length: 3 }, (_, i) => {
  const start = Number(CURRENT_YEAR.slice(0, 4)) - 1 + i
  return `${start}-${start + 1}`
})

type StatusFilter = 'all' | 'missing' | 'created'

function isCreatable(row: ClassroomCourseRowDto, writesAllowed: boolean): boolean {
  return writesAllowed && row.canManage && row.planned && row.course === null && row.blocker === null
}

/**
 * Кнопка «Google Classroom» у заголовку сторінок «Відвідуваність» і «Журнал групи».
 * Керівництво створює й архівує курси з навантаження; викладач бачить свої курси.
 */
export function GoogleClassroomSheetButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)}>
        <GraduationCap />
        Google Classroom
      </Button>
      {open && <GoogleClassroomSheet open={open} onOpenChange={setOpen} />}
    </>
  )
}

function GoogleClassroomSheet({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const [academicYear, setAcademicYear] = useState(CURRENT_YEAR)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<StatusFilter>('all')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [confirmArchive, setConfirmArchive] = useState(false)

  const { data, isLoading, isError, refetch, isFetching } = useClassroomCourses({ academicYear })
  const create = useCreateClassroomCourses()
  const sync = useSyncClassroomCourse()
  const archive = useArchiveClassroomCourses()

  const writesAllowed = data?.writesAllowed ?? false
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return (data?.rows ?? []).filter((r) => {
      if (status === 'missing' && r.course !== null) return false
      if (status === 'created' && r.course === null) return false
      if (!q) return true
      return `${r.groupName} ${r.subjectName} ${r.componentCode ?? ''} ${r.teachers.map((t) => t.name).join(' ')}`
        .toLowerCase()
        .includes(q)
    })
  }, [data, search, status])

  const creatable = rows.filter((r) => isCreatable(r, writesAllowed))
  const selectedKeys = creatable.filter((r) => selected.has(r.key)).map((r) => r.key)
  const archivable = rows.filter(
    (r) => writesAllowed && r.canManage && r.course?.state === 'ACTIVE',
  )
  const allSelected = creatable.length > 0 && selectedKeys.length === creatable.length

  function toggle(key: string, checked: boolean) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (checked) next.add(key)
      else next.delete(key)
      return next
    })
  }

  function toggleAll(checked: boolean) {
    setSelected(checked ? new Set(creatable.map((r) => r.key)) : new Set())
  }

  function createSelected() {
    create.mutate(
      { academicYear, keys: selectedKeys },
      { onSuccess: () => setSelected(new Set()) },
    )
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="flex flex-col gap-0 p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-[min(900px,95vw)]">
        <SheetHeader className="border-b">
          <SheetTitle>Google Classroom</SheetTitle>
          <SheetDescription>
            Курси освітніх компонентів груп на навчальний рік за підтвердженим навантаженням. Склад студентів
            синхронізується щоночі: відраховані й переведені зникають із курсу автоматично.
          </SheetDescription>
        </SheetHeader>

        <div className="flex flex-wrap items-end gap-3 border-b px-4 py-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Навчальний рік</span>
            <Select
              value={academicYear}
              onValueChange={(v) => {
                setAcademicYear(v)
                setSelected(new Set())
              }}
            >
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {YEAR_OPTIONS.map((y) => (
                  <SelectItem key={y} value={y}>
                    {y}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Стан</span>
            <Select value={status} onValueChange={(v) => setStatus(v as StatusFilter)}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Усі</SelectItem>
                <SelectItem value="missing">Не створені</SelectItem>
                <SelectItem value="created">Створені</SelectItem>
              </SelectContent>
            </Select>
          </label>
          <label className="flex min-w-56 flex-1 flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Пошук</span>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Група, ОК або викладач"
                className="pl-8"
              />
            </div>
          </label>
        </div>

        {data && !writesAllowed && (
          <div className="flex items-start gap-2 border-b bg-muted/50 px-4 py-2.5 text-sm text-muted-foreground">
            <Info className="mt-0.5 size-4 shrink-0" />
            <span>
              Створення, синхронізація й архівація курсів доступні лише на робочому сервері: Google
              Workspace коледжу спільний для всіх середовищ.
            </span>
          </div>
        )}

        <div className="flex-1 overflow-y-auto">
          {isLoading ? (
            <div className="flex flex-col gap-2 p-4">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : isError ? (
            <div className="flex flex-col items-center gap-3 px-4 py-16 text-center text-sm text-muted-foreground">
              <span>Не вдалося завантажити курси</span>
              <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
                {isFetching ? <Loader2 className="animate-spin" /> : <RefreshCw />}
                Спробувати ще раз
              </Button>
            </div>
          ) : rows.length === 0 ? (
            <p className="px-4 py-16 text-center text-sm text-muted-foreground">
              {data?.rows.length
                ? 'Нічого не знайдено за фільтром.'
                : 'Немає ОК у підтвердженому навантаженні цього навчального року, доступних вам.'}
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10 pl-4">
                    {creatable.length > 0 && (
                      <Checkbox
                        checked={allSelected}
                        onCheckedChange={(c) => toggleAll(c === true)}
                        aria-label="Вибрати всі"
                      />
                    )}
                  </TableHead>
                  <TableHead>Освітній компонент</TableHead>
                  <TableHead>Група</TableHead>
                  <TableHead>Викладачі</TableHead>
                  <TableHead>Стан</TableHead>
                  <TableHead className="w-20 pr-4" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.key}>
                    <TableCell className="pl-4">
                      {isCreatable(row, writesAllowed) && (
                        <Checkbox
                          checked={selected.has(row.key)}
                          onCheckedChange={(c) => toggle(row.key, c === true)}
                          aria-label={`Вибрати ${row.subjectName}`}
                        />
                      )}
                    </TableCell>
                    <TableCell className="max-w-72 whitespace-normal">
                      <div className="font-medium">{rowTitle(row)}</div>
                      <div className="text-xs text-muted-foreground">
                        {row.planned
                          ? `${row.semesterNumbers.join(', ')} сем.`
                          : 'Немає в чинному навантаженні'}
                        {row.course && ` · синхр.: ${formatSyncedAt(row.course.lastSyncedAt)}`}
                        {row.course && row.course.skippedStudents > 0 &&
                          ` · без корп. пошти: ${row.course.skippedStudents}`}
                      </div>
                    </TableCell>
                    <TableCell>{row.groupName}</TableCell>
                    <TableCell className="max-w-56 whitespace-normal text-sm">
                      {row.teachers.map((t) => t.name).join(', ') || '—'}
                    </TableCell>
                    <TableCell>
                      <CourseStatusBadge row={row} />
                    </TableCell>
                    <TableCell className="pr-4">
                      <div className="flex justify-end gap-1">
                        {row.course?.state === 'ACTIVE' && writesAllowed && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label="Синхронізувати склад"
                            title="Синхронізувати склад"
                            disabled={sync.isPending}
                            onClick={() => row.course && sync.mutate(row.course.id)}
                          >
                            <RefreshCw
                              className={cn(sync.isPending && sync.variables === row.course.id && 'animate-spin')}
                            />
                          </Button>
                        )}
                        <OpenCourseButton href={row.course?.alternateLink ?? null} />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>

        {data?.canManageAny && (
          <SheetFooter className="flex-row flex-wrap justify-between gap-2 border-t">
            <Button
              variant="outline"
              disabled={archivable.length === 0 || archive.isPending}
              onClick={() => setConfirmArchive(true)}
            >
              {archive.isPending ? <Loader2 className="animate-spin" /> : <Archive />}
              Архівувати активні ({archivable.length})
            </Button>
            <Button disabled={selectedKeys.length === 0 || create.isPending} onClick={createSelected}>
              {create.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
              Створити вибрані ({selectedKeys.length})
            </Button>
          </SheetFooter>
        )}

        <AlertDialog open={confirmArchive} onOpenChange={setConfirmArchive}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Заархівувати {archivable.length} курсів?</AlertDialogTitle>
              <AlertDialogDescription>
                Курси стануть доступні лише для перегляду, а склад студентів більше не
                синхронізуватиметься. Архівуйте наприкінці навчального року. Відновити курс можна
                вручну в Google Classroom.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Скасувати</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => {
                  setConfirmArchive(false)
                  archive.mutate(archivable.flatMap((r) => (r.course ? [r.course.id] : [])))
                }}
              >
                Заархівувати
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </SheetContent>
    </Sheet>
  )
}
