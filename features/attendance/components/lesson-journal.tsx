'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Copy, Edit2, Loader2, RotateCw, Save, Users } from 'lucide-react'
import { RadioGroup as RadioGroupPrimitive } from 'radix-ui'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { LESSON_TYPE_LABELS } from '@/features/schedule/types'
import { SubgroupSplitDialog } from '@/features/subgroups/components/subgroup-split-dialog'
import { canManageSubgroups } from '@/features/subgroups/types'
import { useUser } from '@/store/auth.store'

import { useCarryOver, useSaveRecords, useSession } from '../api'
import {
  ATTENDANCE_STATUS_COLOR,
  ATTENDANCE_STATUS_LABELS,
  ATTENDANCE_STATUS_MARK,
  ATTENDANCE_STATUS_ORDER,
  type AttendanceStatus,
} from '../types'

import { LessonDetailsDialog } from './lesson-details-dialog'

interface RowEdit {
  status: AttendanceStatus
  grade: string
  comment: string
}

interface EditState {
  sessionId: string
  rows: Record<string, RowEdit>
}

function parseGrade(value: string, max: number): number | null {
  const s = value.trim()
  if (s === '') return null
  const n = Number(s)
  return Number.isInteger(n) && n >= 1 && n <= max ? n : null
}

export function LessonJournal({ sessionId }: { sessionId: string }) {
  const { data: session, isLoading, isError, isFetching, refetch } = useSession(sessionId)
  const saveMut = useSaveRecords()
  const carryMut = useCarryOver()
  const user = useUser()
  const [subgroupsOpen, setSubgroupsOpen] = useState(false)

  const [edit, setEdit] = useState<EditState>({ sessionId: '', rows: {} })
  const [detailsOpen, setDetailsOpen] = useState(false)

  // Синхронізація локального стану з новою сесією — без useEffect (React 19):
  // коригуємо стан під час рендеру, коли id сесії змінився.
  if (session && session.id !== edit.sessionId) {
    const rows: Record<string, RowEdit> = {}
    for (const r of session.rows) {
      rows[r.studentId] = {
        status: r.status,
        grade: r.grade != null ? String(r.grade) : '',
        comment: r.comment ?? '',
      }
    }
    setEdit({ sessionId: session.id, rows })
    setDetailsOpen(false)
  }

  if (isError && !session) {
    return (
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <span>Не вдалося відкрити журнал заняття</span>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? <Loader2 className="animate-spin" /> : <RotateCw />}
          Спробувати ще раз
        </Button>
      </div>
    )
  }

  if (isLoading || !session) {
    return <Skeleton className="h-64 w-full" />
  }

  const canEdit = session.canEdit
  const isSubgroupLesson = session.subgroupNumber > 0
  const canSplit = isSubgroupLesson && canManageSubgroups(user?.role)

  function setRow(studentId: string, patch: Partial<RowEdit>) {
    setEdit((prev) => {
      const base: RowEdit = prev.rows[studentId] ?? {
        status: 'ABSENT',
        grade: '',
        comment: '',
      }
      return { ...prev, rows: { ...prev.rows, [studentId]: { ...base, ...patch } } }
    })
  }

  const tally: Record<AttendanceStatus, number> = { PRESENT: 0, LATE: 0, EXCUSED: 0, ABSENT: 0 }
  for (const row of session.rows) {
    const status = edit.rows[row.studentId]?.status
    if (status) tally[status] += 1
  }

  function handleSave() {
    if (!session) return
    const max = session.gradeMax
    const invalid = Object.values(edit.rows).some(
      (r) => r.grade.trim() !== '' && parseGrade(r.grade, max) === null,
    )
    if (invalid) {
      toast.error(`Поточна оцінка з цієї дисципліни — ціле число від 1 до ${max}`)
      return
    }
    saveMut.mutate({
      id: session.id,
      data: {
        records: Object.entries(edit.rows).map(([studentId, r]) => ({
          studentId,
          status: r.status,
          grade: parseGrade(r.grade, session.gradeMax),
          comment: r.comment.trim() || null,
        })),
      },
    })
  }

  return (
    <div className="flex flex-col gap-4">
      {/* ── Інфо про заняття ── */}
      <div className="flex flex-col gap-1">
        <InfoRow label="Предмет">
          <span className="text-sm">
            {session.componentCode ? `${session.componentCode}. ` : ''}
            {session.subjectName}
          </span>
        </InfoRow>

        <InfoRow label="Група">
          <span className="text-sm">
            {session.groupName}
            {isSubgroupLesson && ` · ${session.subgroupNumber} підгрупа`}
          </span>
          {canSplit && (
            <Button
              variant="outline"
              size="sm"
              className="ml-1"
              onClick={() => setSubgroupsOpen(true)}
            >
              <Users />
              Підгрупи
            </Button>
          )}
        </InfoRow>

        <InfoRow label="Вид заняття">
          <span className="text-sm">{LESSON_TYPE_LABELS[session.lessonType]}</span>
        </InfoRow>

        <InfoRow label="Тема уроку">
          <span className="text-sm">
            {session.topic || <span className="text-muted-foreground">не вказано</span>}
          </span>
          {canEdit && (
            <Button
              variant="ghost"
              size="icon-xs"
              className="ml-1"
              onClick={() => setDetailsOpen(true)}
              title="Змінити тему і вид заняття"
              aria-label="Змінити тему і вид заняття"
            >
              <Edit2 className="size-3.5" />
            </Button>
          )}
        </InfoRow>
      </div>

      {!canEdit && (
        <p className="text-sm text-amber-700 dark:text-amber-300">
          Редагування недоступне — поза дозволеним періодом для вашої ролі
        </p>
      )}

      {session.rows.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground tabular-nums">
          {ATTENDANCE_STATUS_ORDER.map((s) => (
            <span key={s} className="flex items-center gap-1.5">
              <span
                aria-hidden
                data-state="checked"
                className={cn(
                  'flex size-5 items-center justify-center rounded font-mono text-xs',
                  ATTENDANCE_STATUS_COLOR[s],
                )}
              >
                {ATTENDANCE_STATUS_MARK[s]}
              </span>
              {TALLY_LABELS[s]}
              <span className="font-medium text-foreground">{tally[s]}</span>
            </span>
          ))}
          <span>
            з <span className="text-foreground">{session.rows.length}</span>
          </span>
        </p>
      )}

      {/* ── Таблиця студентів ── */}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-10">№</TableHead>
            <TableHead>Студент</TableHead>
            <TableHead className="w-40">Присутність</TableHead>
            <TableHead className="w-20" title={`Поточна оцінка: від 1 до ${session.gradeMax}`}>
              Оцінка (1–{session.gradeMax})
            </TableHead>
            <TableHead>Коментар</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {session.rows.map((row, i) => {
            const r = edit.rows[row.studentId]
            if (!r) return null
            const gradeInvalid = r.grade.trim() !== '' && parseGrade(r.grade, session.gradeMax) === null
            return (
              <TableRow key={row.studentId}>
                <TableCell className="font-mono text-xs text-muted-foreground tabular-nums">
                  {i + 1}
                </TableCell>
                <TableCell>
                  {row.userId ? (
                    <Link href={`/profile/${row.userId}`} className="hover:underline">
                      {row.fullName}
                    </Link>
                  ) : (
                    row.fullName
                  )}
                </TableCell>
                <TableCell>
                  <RadioGroupPrimitive.Root
                    value={r.status}
                    onValueChange={(v) =>
                      setRow(row.studentId, { status: v as AttendanceStatus })
                    }
                    orientation="horizontal"
                    aria-label={`Присутність: ${row.fullName}`}
                    className="inline-flex h-8 gap-0.5 rounded-lg border border-border p-0.5"
                    disabled={!canEdit}
                  >
                    {ATTENDANCE_STATUS_ORDER.map((s) => (
                      <RadioGroupPrimitive.Item
                        key={s}
                        value={s}
                        aria-label={ATTENDANCE_STATUS_LABELS[s]}
                        title={ATTENDANCE_STATUS_LABELS[s]}
                        className={cn(
                          'flex h-full w-8 items-center justify-center rounded-md font-mono text-sm text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50',
                          ATTENDANCE_STATUS_COLOR[s],
                        )}
                      >
                        {ATTENDANCE_STATUS_MARK[s]}
                      </RadioGroupPrimitive.Item>
                    ))}
                  </RadioGroupPrimitive.Root>
                </TableCell>
                <TableCell>
                  <Input
                    value={r.grade}
                    onChange={(e) => setRow(row.studentId, { grade: e.target.value })}
                    inputMode="numeric"
                    placeholder="—"
                    aria-invalid={gradeInvalid || undefined}
                    title={gradeInvalid ? `Оцінка від 1 до ${session.gradeMax}` : undefined}
                    className="h-8 w-16 text-center tabular-nums"
                    disabled={!canEdit}
                  />
                </TableCell>
                <TableCell>
                  <Input
                    value={r.comment}
                    onChange={(e) => setRow(row.studentId, { comment: e.target.value })}
                    placeholder="—"
                    className="h-8"
                    maxLength={1000}
                    disabled={!canEdit}
                  />
                </TableCell>
              </TableRow>
            )
          })}
          {session.rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={5} className="py-8 text-center text-sm text-muted-foreground">
                {isSubgroupLesson ? (
                  <div className="flex flex-col items-center gap-2">
                    <span>
                      У {session.subgroupNumber} підгрупі немає студентів — імовірно, групу ще не
                      поділено на підгрупи з цієї дисципліни
                    </span>
                    {canSplit ? (
                      <Button size="sm" onClick={() => setSubgroupsOpen(true)}>
                        <Users />
                        Розподілити на підгрупи
                      </Button>
                    ) : (
                      <span className="text-xs">
                        Зверніться до диспетчера розкладу, щоб розподілити студентів
                      </span>
                    )}
                  </div>
                ) : (
                  'У цій групі немає активних студентів'
                )}
              </TableCell>
            </TableRow>
          )}
        </TableBody>
      </Table>

      {canEdit && session.rows.length > 0 && (
        <div className="flex items-center gap-2">
          <Button onClick={handleSave} disabled={saveMut.isPending}>
            {saveMut.isPending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Save />
            )}
            Зберегти
          </Button>
          {session.canCarryOver && (
            <Button
              variant="outline"
              onClick={() => carryMut.mutate(session.id)}
              disabled={carryMut.isPending}
              title="Перенести позначки присутності з попереднього заняття цієї групи сьогодні"
            >
              {carryMut.isPending ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Copy />
              )}
              Перенести відвідуваність
            </Button>
          )}
        </div>
      )}

      {canEdit && (
        <LessonDetailsDialog open={detailsOpen} onOpenChange={setDetailsOpen} session={session} />
      )}

      {canSplit && (
        <SubgroupSplitDialog
          open={subgroupsOpen}
          onOpenChange={setSubgroupsOpen}
          componentTermId={session.curriculumComponentTermId}
          groupId={session.groupId}
          groupName={session.groupName}
          academicYear={session.academicYear}
          highlightSubgroup={session.subgroupNumber}
        />
      )}
    </div>
  )
}

const TALLY_LABELS: Record<AttendanceStatus, string> = {
  PRESENT: 'присутні',
  LATE: 'запізнились',
  EXCUSED: 'з поважної',
  ABSENT: 'відсутні',
}

function InfoRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 min-h-7">
      <span className="w-28 shrink-0 text-sm text-muted-foreground">{label}</span>
      {children}
    </div>
  )
}
