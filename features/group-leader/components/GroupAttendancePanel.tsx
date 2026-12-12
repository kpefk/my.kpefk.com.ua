import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

import type { GroupAttendanceDto, GroupStudentDto } from '../types'
import {
  CountsLine,
  formatMonth,
  formatRate,
  isLowRate,
  LOW_ATTENDANCE_RATE,
  periodLabel,
  RateBar,
  StatTile,
  type AttendancePeriod,
} from './attendance-ui'

interface GroupAttendancePanelProps {
  attendance: GroupAttendanceDto
  period: AttendancePeriod
  /** Перехід до статистики конкретного місяця з помісячної таблиці. */
  onMonthSelect: (month: string) => void
  students: GroupStudentDto[]
  onStudentClick: (student: GroupStudentDto) => void
}

/** Статистика відвідуваності групи за місяць або з початку навчального року. */
export function GroupAttendancePanel({
  attendance,
  period,
  onMonthSelect,
  students,
  onStudentClick,
}: GroupAttendancePanelProps) {
  const { totals } = attendance
  const label = periodLabel(period, attendance.academicYear)

  if (totals.total === 0) {
    return (
      <div className="rounded-lg border px-4 py-12 text-center">
        <p className="text-sm font-medium">Відміток ще немає</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Викладачі не відмічали відвідуваність цієї групи в журналі {label}
        </p>
      </div>
    )
  }

  const byId = new Map(students.map((s) => [s.id, s]))
  const lowStudents = attendance.students
    .filter((s) => isLowRate(s.rate) && byId.has(s.studentId))
    .sort((a, b) => (a.rate ?? 0) - (b.rate ?? 0))

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Відвідуваність"
          value={formatRate(totals.rate)}
          hint={label}
          tone={isLowRate(totals.rate) ? 'destructive' : 'default'}
        />
        <StatTile label="Проведено занять" value={attendance.sessions} />
        <StatTile label="Пропусків" value={totals.absent} hint={`із ${totals.total} відміток`} />
        <StatTile label="Запізнень" value={totals.late} />
      </div>

      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-base font-medium">
            Нижче {Math.round(LOW_ATTENDANCE_RATE * 100)}%
          </h2>
          <span className="text-sm tabular-nums text-muted-foreground">
            {lowStudents.length} з {students.length}
          </span>
        </div>
        {lowStudents.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Усі студенти відвідують заняття не менше ніж на{' '}
            {Math.round(LOW_ATTENDANCE_RATE * 100)}%
          </p>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableBody>
                {lowStudents.map((s) => {
                  const student = byId.get(s.studentId)
                  if (!student) return null
                  return (
                    <TableRow
                      key={s.studentId}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => onStudentClick(student)}
                    >
                      <TableCell className="font-medium">{student.fullName}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <CountsLine counts={s} />
                      </TableCell>
                      <TableCell className="w-48">
                        <RateBar rate={s.rate} />
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-medium">За освітніми компонентами</h2>
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Освітній компонент</TableHead>
                <TableHead className="w-24 text-right">Занять</TableHead>
                <TableHead className="hidden w-28 text-right sm:table-cell">Пропусків</TableHead>
                <TableHead className="w-48">Відвідуваність</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {attendance.subjects.map((s) => (
                <TableRow key={s.subjectName}>
                  <TableCell>{s.subjectName}</TableCell>
                  <TableCell className="text-right tabular-nums">{s.sessions}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {s.absent}
                  </TableCell>
                  <TableCell>
                    <RateBar rate={s.rate} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* Помісячна розбивка має сенс лише для всього навчального року. */}
      {period === null && (
        <section className="space-y-3">
          <h2 className="text-base font-medium">За місяцями</h2>
          <div className="rounded-lg border">
            <Table>
              <TableBody>
                {attendance.months.map((m) => (
                  <TableRow
                    key={m.month}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => onMonthSelect(m.month)}
                  >
                    <TableCell className="w-32 tabular-nums">{formatMonth(m.month)}</TableCell>
                    <TableCell className="hidden sm:table-cell">
                      <CountsLine counts={m} />
                    </TableCell>
                    <TableCell className="w-48">
                      <RateBar rate={m.rate} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  )
}
