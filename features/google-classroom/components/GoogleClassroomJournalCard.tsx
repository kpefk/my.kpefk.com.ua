'use client'

import { useState } from 'react'
import { Download, GraduationCap, Loader2, Plus, RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import type { JournalGridKey } from '@/features/attendance/types'
import { cn } from '@/lib/utils'

import { useClassroomCourses, useCreateClassroomCourses, useSyncClassroomCourse } from '../api'
import type { ClassroomCourseRowDto } from '../types'
import { CourseStatusBadge, OpenCourseButton, formatSyncedAt } from './course-status'
import { GradeImportDialog } from './grade-import-dialog'

/** Картка прив'язана до тієї самої клітинки журналу, що й сітка. */
type GoogleClassroomJournalCardProps = JournalGridKey

/**
 * Курс(и) Google Classroom обраної в журналі дисципліни: посилання, стан
 * синхронізації, а для керівництва — створення курсу, якщо його ще немає.
 * Нічого не показує, якщо дисципліни немає в підтвердженому навантаженні.
 */
export function GoogleClassroomJournalCard({
  groupId,
  componentTermId,
  academicYear,
  semesterNumber,
}: GoogleClassroomJournalCardProps) {
  const [importCourseId, setImportCourseId] = useState<string | null>(null)
  const { data } = useClassroomCourses({ academicYear, groupId, componentTermId })
  const create = useCreateClassroomCourses()
  const sync = useSyncClassroomCourse()

  const rows = data?.rows ?? []
  if (rows.length === 0) return null
  const writesAllowed = data?.writesAllowed ?? false

  const creatable = rows.filter(
    (r) => writesAllowed && r.canManage && r.planned && r.course === null && r.blocker === null,
  )

  return (
    <div className="flex flex-col gap-2 rounded-lg border px-3 py-2.5">
      {rows.map((row) => (
        <CourseLine
          key={row.key}
          row={row}
          canSync={writesAllowed && row.course?.state === 'ACTIVE'}
          syncing={sync.isPending && sync.variables === row.course?.id}
          onSync={() => row.course && sync.mutate(row.course.id)}
          onImport={() => row.course && setImportCourseId(row.course.id)}
        />
      ))}
      {creatable.length > 0 && (
        <div>
          <Button
            size="sm"
            variant="outline"
            disabled={create.isPending}
            onClick={() => create.mutate({ academicYear, keys: creatable.map((r) => r.key) })}
          >
            {create.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
            {creatable.length === 1 ? 'Створити курс у Classroom' : `Створити курси (${creatable.length})`}
          </Button>
        </div>
      )}
      {importCourseId !== null && (
        <GradeImportDialog
          courseId={importCourseId}
          componentTermId={componentTermId}
          semesterNumber={semesterNumber}
          open
          onOpenChange={(open) => !open && setImportCourseId(null)}
        />
      )}
    </div>
  )
}

function CourseLine({
  row,
  canSync,
  syncing,
  onSync,
  onImport,
}: {
  row: ClassroomCourseRowDto
  canSync: boolean
  syncing: boolean
  onSync: () => void
  onImport: () => void
}) {
  const label = row.subgroupNumber > 0 ? `Підгрупа ${row.subgroupNumber}` : 'Google Classroom'
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <GraduationCap className="size-4 text-muted-foreground" />
      <span className="font-medium">{label}</span>
      <CourseStatusBadge row={row} />
      <span className="text-xs text-muted-foreground">
        {row.course
          ? `синхр.: ${formatSyncedAt(row.course.lastSyncedAt)}`
          : row.blocker ?? 'курс ще не створено'}
        {row.course && row.course.skippedStudents > 0 &&
          ` · без корп. пошти: ${row.course.skippedStudents}`}
      </span>
      <div className="ml-auto flex items-center gap-1">
        {row.course && (
          <Button variant="outline" size="sm" onClick={onImport}>
            <Download />
            Імпорт оцінок
          </Button>
        )}
        {canSync && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Синхронізувати склад"
            title="Синхронізувати склад"
            disabled={syncing}
            onClick={onSync}
          >
            <RefreshCw className={cn(syncing && 'animate-spin')} />
          </Button>
        )}
        <OpenCourseButton href={row.course?.alternateLink ?? null} />
      </div>
    </div>
  )
}
