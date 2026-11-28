'use client'

import { useMemo, useState } from 'react'
import { ArrowLeft } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { JournalGridClient } from '@/features/attendance/components/JournalGridClient'

import { useGroupAttendance, useGroupStudents } from '../api'
import type { AttendanceCounts, GroupStudentDto, GroupSummaryDto } from '../types'
import {
  formatRate,
  isLowRate,
  PeriodPicker,
  periodLabel,
  type AttendancePeriod,
} from './attendance-ui'
import { GroupAttendancePanel } from './GroupAttendancePanel'
import { GroupStudentTable } from './GroupStudentTable'
import { StudentDetailPanel, type StudentPanelTab } from './StudentDetailPanel'

export function pluralStudents(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'студент'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'студенти'
  return 'студентів'
}

function ParentInfoProgress({ filled, total }: { filled: number; total: number }) {
  const pct = total > 0 ? Math.round((filled / total) * 100) : 0
  return (
    <div className="w-full space-y-2 sm:w-64">
      <div className="flex items-baseline justify-between gap-4 text-sm">
        <span className="text-muted-foreground">Дані батьків</span>
        <span className="tabular-nums text-foreground">
          {filled} <span className="text-muted-foreground">з {total}</span>
        </span>
      </div>
      <div
        className="h-1 overflow-hidden rounded-full bg-foreground/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={filled}
        aria-label="Заповнено дані батьків"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-out"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

interface GroupViewProps {
  group: GroupSummaryDto
  /** Період статистики відвідуваності: місяць або (null) увесь н. р. */
  period: AttendancePeriod
  onPeriodChange: (period: AttendancePeriod) => void
  /** Повернення до списку груп (лише коли груп кілька). */
  onBack?: () => void
}

/** Сторінка однієї групи: студенти + відвідуваність за обраний період. */
export function GroupView({ group, period, onPeriodChange, onBack }: GroupViewProps) {
  const { data: detail, isLoading: detailLoading } = useGroupStudents(group.id)
  const { data: attendance, isLoading: attendanceLoading } = useGroupAttendance(group.id, period)
  const [selected, setSelected] = useState<{
    student: GroupStudentDto
    tab: StudentPanelTab
  } | null>(null)

  const attendanceByStudent = useMemo(
    () =>
      attendance
        ? new Map<string, AttendanceCounts>(attendance.students.map((s) => [s.studentId, s]))
        : undefined,
    [attendance],
  )

  const filledCount = detail?.students.filter((s) => s.hasParentInfo).length ?? 0
  const rate = attendance?.totals.rate ?? group.attendance?.rate ?? null

  return (
    <div className="space-y-6 p-6">
      {onBack && (
        <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={1.5} />
          Усі групи
        </Button>
      )}

      <header className="flex flex-wrap items-end justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">{group.name}</h1>
          <p className="text-sm text-muted-foreground">
            {group.speciality ?? '—'} · <span className="tabular-nums">{group.studentCount}</span>{' '}
            {pluralStudents(group.studentCount)} · відвідуваність {periodLabel(period)}{' '}
            <span
              className={
                isLowRate(rate) ? 'tabular-nums text-destructive' : 'tabular-nums text-foreground'
              }
            >
              {formatRate(rate)}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-end gap-6">
          {detail ? (
            <ParentInfoProgress filled={filledCount} total={detail.students.length} />
          ) : (
            <Skeleton className="h-8 w-64" />
          )}
          <PeriodPicker value={period} onChange={onPeriodChange} />
        </div>
      </header>

      {detailLoading || !detail ? (
        <div className="space-y-4">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : (
        <Tabs defaultValue="students">
          <TabsList>
            <TabsTrigger value="students">Студенти</TabsTrigger>
            <TabsTrigger value="attendance">Відвідуваність</TabsTrigger>
            <TabsTrigger value="journal">Журнал</TabsTrigger>
          </TabsList>

          <TabsContent value="students" className="mt-4">
            <GroupStudentTable
              groupId={detail.id}
              groupName={detail.name}
              students={detail.students}
              attendanceByStudent={attendanceByStudent}
              onSelect={(student) => setSelected({ student, tab: 'personal' })}
            />
          </TabsContent>

          <TabsContent value="attendance" className="mt-4">
            {attendanceLoading || !attendance ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  {[0, 1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-20" />
                  ))}
                </div>
                <Skeleton className="h-56 w-full" />
              </div>
            ) : (
              <GroupAttendancePanel
                attendance={attendance}
                period={period}
                onMonthSelect={onPeriodChange}
                students={detail.students}
                onStudentClick={(student) => setSelected({ student, tab: 'attendance' })}
              />
            )}
          </TabsContent>

          <TabsContent value="journal" className="mt-4">
            <JournalGridClient fixedGroupId={detail.id} />
          </TabsContent>
        </Tabs>
      )}

      <StudentDetailPanel
        student={selected?.student ?? null}
        groupId={group.id}
        open={!!selected}
        initialTab={selected?.tab}
        period={period}
        onClose={() => setSelected(null)}
      />
    </div>
  )
}
