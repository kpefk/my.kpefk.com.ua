'use client'

import { useMemo, useState } from 'react'
import { ArrowLeft, Download, Loader2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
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
import { LESSON_TYPE_LABELS, type LessonType } from '@/features/schedule/types'

import {
  useClassroomCourseWork,
  useClassroomLessons,
  useImportGrades,
  usePreviewGradeImport,
} from '../api'
import type {
  ClassroomCourseWorkDto,
  ClassroomLessonDto,
  GradeImportIssue,
  GradeImportPreviewDto,
  GradeImportRowDto,
} from '../types'

interface GradeImportDialogProps {
  courseId: string
  componentTermId: string
  semesterNumber: number
  open: boolean
  onOpenChange: (open: boolean) => void
}

const DATE_FORMAT = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short' })

function formatDate(ymd: string): string {
  return DATE_FORMAT.format(new Date(`${ymd}T00:00:00`))
}

const ISSUE_LABELS: Record<GradeImportIssue, string> = {
  NOT_GRADED: 'Не оцінено',
  NOT_IN_JOURNAL: 'Немає в журналі',
  NO_RECORD: 'Немає відмітки на занятті',
}

const STATUS_LABELS: Record<NonNullable<GradeImportRowDto['status']>, string> = {
  PRESENT: 'присутній',
  LATE: 'запізнився',
  ABSENT: 'відсутній',
  EXCUSED: 'н/п',
}

function lessonLabel(l: ClassroomLessonDto): string {
  const type = LESSON_TYPE_LABELS[l.lessonType as LessonType] ?? l.lessonType
  const subgroup = l.subgroupNumber > 0 ? ` · підгр. ${l.subgroupNumber}` : ''
  const topic = l.topic ? ` · ${l.topic}` : ''
  return `${formatDate(l.date)} · ${l.slotNumber} пара · ${type}${subgroup}${topic}`
}

function courseWorkLabel(w: ClassroomCourseWorkDto): string {
  const points = w.maxPoints === null ? 'без балів' : `макс. ${w.maxPoints}`
  const due = w.dueDate ? ` · до ${formatDate(w.dueDate)}` : ''
  return `${w.title} · ${points}${due}`
}

/** Найближче до терміну здачі заняття, яке можна редагувати. */
function defaultLesson(
  lessons: readonly ClassroomLessonDto[],
  work: ClassroomCourseWorkDto | undefined,
): string {
  const editable = lessons.filter((l) => l.editable)
  if (editable.length === 0) return ''
  const anchor = work?.dueDate ?? work?.createdAt?.slice(0, 10) ?? null
  if (!anchor) return editable[0]?.id ?? ''
  const target = new Date(`${anchor}T00:00:00`).getTime()
  const nearest = [...editable].sort(
    (a, b) =>
      Math.abs(new Date(`${a.date}T00:00:00`).getTime() - target) -
      Math.abs(new Date(`${b.date}T00:00:00`).getTime() - target),
  )[0]
  return nearest?.id ?? ''
}

/**
 * Імпорт оцінок завдання Classroom у заняття журналу: вибір завдання й заняття →
 * попередній перегляд із можливістю змінити оцінки → підтвердження.
 */
export function GradeImportDialog({
  courseId,
  componentTermId,
  semesterNumber,
  open,
  onOpenChange,
}: GradeImportDialogProps) {
  const [courseWorkId, setCourseWorkId] = useState('')
  const [lessonId, setLessonId] = useState('')
  const [preview, setPreview] = useState<GradeImportPreviewDto | null>(null)

  const works = useClassroomCourseWork(courseId, open)
  const lessons = useClassroomLessons(courseId, componentTermId, semesterNumber, open)
  const previewMutation = usePreviewGradeImport(courseId)

  const gradable = (works.data ?? []).filter((w) => w.maxPoints !== null)
  const selectedWork = gradable.find((w) => w.id === courseWorkId)
  const effectiveLessonId =
    lessonId !== '' ? lessonId : defaultLesson(lessons.data ?? [], selectedWork)

  function runPreview() {
    previewMutation.mutate(
      { courseWorkId, sessionId: effectiveLessonId },
      { onSuccess: setPreview },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90vh] flex-col sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Імпорт оцінок із Google Classroom</DialogTitle>
          <DialogDescription>
            Оцінка за завдання стане поточною оцінкою обраного заняття. Відмітки присутності не
            змінюються. Беруться лише оцінки, повернені студентам.
          </DialogDescription>
        </DialogHeader>

        {preview ? (
          <PreviewStep
            key={`${preview.courseWork.id}:${preview.lesson.id}`}
            courseId={courseId}
            preview={preview}
            onBack={() => setPreview(null)}
            onDone={() => onOpenChange(false)}
          />
        ) : (
          <>
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">Завдання в Classroom</span>
                {works.isLoading ? (
                  <Skeleton className="h-8 w-full" />
                ) : (
                  <Select
                    value={courseWorkId}
                    onValueChange={(v) => {
                      setCourseWorkId(v)
                      setLessonId('')
                    }}
                    disabled={gradable.length === 0}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          works.isError
                            ? 'Не вдалося завантажити завдання'
                            : gradable.length === 0
                              ? 'Немає опублікованих завдань із балами'
                              : 'Оберіть завдання'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {gradable.map((w) => (
                        <SelectItem key={w.id} value={w.id}>
                          {courseWorkLabel(w)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs text-muted-foreground">Заняття в журналі</span>
                {lessons.isLoading ? (
                  <Skeleton className="h-8 w-full" />
                ) : (
                  <Select
                    value={effectiveLessonId}
                    onValueChange={setLessonId}
                    disabled={(lessons.data ?? []).length === 0}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue
                        placeholder={
                          (lessons.data ?? []).length === 0
                            ? 'Цього семестру ще немає занять у журналі'
                            : 'Оберіть заняття'
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      {(lessons.data ?? []).map((l) => (
                        <SelectItem key={l.id} value={l.id} disabled={!l.editable}>
                          {lessonLabel(l)}
                          {l.editable ? '' : ' (недоступне для редагування)'}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </label>
            </div>

            <DialogFooter>
              <Button
                disabled={courseWorkId === '' || effectiveLessonId === '' || previewMutation.isPending}
                onClick={runPreview}
              >
                {previewMutation.isPending && <Loader2 className="animate-spin" />}
                Переглянути оцінки
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function PreviewStep({
  courseId,
  preview,
  onBack,
  onDone,
}: {
  courseId: string
  preview: GradeImportPreviewDto
  onBack: () => void
  onDone: () => void
}) {
  const importable = useMemo(
    () => preview.rows.filter((r): r is GradeImportRowDto & { studentId: string } =>
      r.issue === null && r.studentId !== null,
    ),
    [preview],
  )
  // Конфлікти за замовчуванням не відмічені: перезапис наявної оцінки — свідоме рішення.
  const [checked, setChecked] = useState<ReadonlySet<string>>(
    () => new Set(importable.filter((r) => !r.conflict).map((r) => r.studentId)),
  )
  const [grades, setGrades] = useState<Record<string, string>>(() =>
    Object.fromEntries(importable.map((r) => [r.studentId, String(r.suggestedGrade ?? '')])),
  )
  const importMutation = useImportGrades(courseId)

  const payload = importable.flatMap((r) => {
    if (!checked.has(r.studentId)) return []
    const grade = Number(grades[r.studentId])
    return Number.isInteger(grade) && grade >= 1 && grade <= preview.gradeMax
      ? [{ studentId: r.studentId, grade }]
      : []
  })
  const invalid = importable.some((r) => {
    if (!checked.has(r.studentId)) return false
    const grade = Number(grades[r.studentId])
    return !Number.isInteger(grade) || grade < 1 || grade > preview.gradeMax
  })

  function toggle(studentId: string, value: boolean) {
    setChecked((prev) => {
      const next = new Set(prev)
      if (value) next.add(studentId)
      else next.delete(studentId)
      return next
    })
  }

  return (
    <>
      <div className="flex flex-col gap-1 text-sm">
        <span className="font-medium">{preview.courseWork.title}</span>
        <span className="text-muted-foreground">
          {lessonLabel(preview.lesson)} · макс. {preview.courseWork.maxPoints} балів → шкала 1–
          {preview.gradeMax}
        </span>
        {!preview.lesson.editable && (
          <span className="text-destructive">Це заняття зараз не можна редагувати.</span>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10" />
              <TableHead>Студент</TableHead>
              <TableHead className="text-right">Бал</TableHead>
              <TableHead className="text-right">Зараз</TableHead>
              <TableHead className="w-24">Нова</TableHead>
              <TableHead>Стан</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {preview.rows.map((row) => {
              const id = row.studentId
              const canImport = row.issue === null && id !== null
              return (
                <TableRow key={id ?? row.email ?? row.studentName}>
                  <TableCell>
                    {canImport && (
                      <Checkbox
                        checked={checked.has(id)}
                        onCheckedChange={(c) => toggle(id, c === true)}
                        aria-label={`Імпортувати оцінку: ${row.studentName}`}
                      />
                    )}
                  </TableCell>
                  <TableCell className="whitespace-normal">
                    <div>{row.studentName}</div>
                    {row.status && (
                      <div className="text-xs text-muted-foreground">{STATUS_LABELS[row.status]}</div>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{row.points ?? '—'}</TableCell>
                  <TableCell className="text-right tabular-nums">{row.currentGrade ?? '—'}</TableCell>
                  <TableCell>
                    {canImport ? (
                      <Input
                        type="number"
                        min={1}
                        max={preview.gradeMax}
                        value={grades[id] ?? ''}
                        onChange={(e) => setGrades((prev) => ({ ...prev, [id]: e.target.value }))}
                        className="h-7 w-16 tabular-nums"
                        aria-label={`Нова оцінка: ${row.studentName}`}
                      />
                    ) : (
                      '—'
                    )}
                  </TableCell>
                  <TableCell>
                    {row.issue ? (
                      <Badge variant="outline">{ISSUE_LABELS[row.issue]}</Badge>
                    ) : row.conflict ? (
                      <Badge variant="warning">Перезапис {row.currentGrade}</Badge>
                    ) : (
                      <Badge variant="success">Готово</Badge>
                    )}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </div>

      <DialogFooter className="sm:justify-between">
        <Button variant="outline" onClick={onBack}>
          <ArrowLeft />
          Назад
        </Button>
        <Button
          disabled={
            payload.length === 0 || invalid || !preview.lesson.editable || importMutation.isPending
          }
          onClick={() =>
            importMutation.mutate(
              {
                courseWorkId: preview.courseWork.id,
                sessionId: preview.lesson.id,
                grades: payload,
              },
              { onSuccess: onDone },
            )
          }
        >
          {importMutation.isPending ? <Loader2 className="animate-spin" /> : <Download />}
          Імпортувати ({payload.length})
        </Button>
      </DialogFooter>
    </>
  )
}
