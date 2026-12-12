'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { cn } from '@/lib/utils'
import { getAcademicYearStart } from '@/lib/academic-year'

import type { AttendanceCounts } from '../types'

/** Нижче цього порогу відвідуваність підсвічується як проблемна. */
export const LOW_ATTENDANCE_RATE = 0.75

export function formatRate(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`
}

export function isLowRate(rate: number | null): boolean {
  return rate !== null && rate < LOW_ATTENDANCE_RATE
}

/** Відсоток відвідуваності з тонкою смугою; порожньо, якщо відміток немає. */
export function RateBar({
  rate,
  className,
}: {
  rate: number | null
  className?: string
}) {
  const pct = rate === null ? 0 : Math.round(rate * 100)
  const low = isLowRate(rate)
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div
        className="h-1 min-w-12 flex-1 overflow-hidden rounded-full bg-foreground/10"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        aria-label="Відвідуваність"
      >
        {rate !== null && (
          <div
            className={cn('h-full rounded-full', low ? 'bg-destructive' : 'bg-primary')}
            style={{ width: `${pct}%` }}
          />
        )}
      </div>
      <span
        className={cn(
          'w-10 text-right text-sm tabular-nums',
          low ? 'text-destructive' : rate === null ? 'text-muted-foreground' : 'text-foreground',
        )}
      >
        {formatRate(rate)}
      </span>
    </div>
  )
}

/** Рядок «присутній / запізнився / відсутній» для підсумків. */
export function CountsLine({ counts }: { counts: AttendanceCounts }) {
  return (
    <span className="text-sm tabular-nums text-muted-foreground">
      {counts.present} прис. · {counts.late} запізн. ·{' '}
      <span className={cn(counts.absent > 0 && 'text-foreground')}>{counts.absent} пропусків</span>
    </span>
  )
}

/** Підсумкова «плитка» з великим числом. */
export function StatTile({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  tone?: 'default' | 'destructive'
}) {
  return (
    <div className="space-y-1 rounded-lg border p-4">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p
        className={cn(
          'text-2xl font-medium tabular-nums tracking-tight',
          tone === 'destructive' && 'text-destructive',
        )}
      >
        {value}
      </p>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

const MONTHS_UK = [
  'Січ',
  'Лют',
  'Бер',
  'Кві',
  'Тра',
  'Чер',
  'Лип',
  'Сер',
  'Вер',
  'Жов',
  'Лис',
  'Гру',
]

/** `2026-09` → `Вер 2026`. */
export function formatMonth(month: string): string {
  const [y, m] = month.split('-')
  const idx = Number(m) - 1
  return `${MONTHS_UK[idx] ?? m} ${y}`
}

/** `2026-2027` → `2026/2027`. */
export function formatAcademicYearLabel(academicYear: string): string {
  return academicYear.replace('-', '/')
}

const MONTHS_UK_FULL = [
  'Січень',
  'Лютий',
  'Березень',
  'Квітень',
  'Травень',
  'Червень',
  'Липень',
  'Серпень',
  'Вересень',
  'Жовтень',
  'Листопад',
  'Грудень',
]

/**
 * Період статистики: `YYYY-MM` — конкретний місяць, `null` — увесь поточний
 * навчальний рік.
 */
export type AttendancePeriod = string | null

function monthKey(year: number, monthIndex: number): string {
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}

/** Поточний місяць `YYYY-MM` (локальний час користувача). */
export function currentMonthKey(): string {
  const now = new Date()
  return monthKey(now.getFullYear(), now.getMonth())
}

/** Місяці поточного навчального року від вересня до поточного, найновіший першим. */
export function academicYearMonths(): string[] {
  const now = new Date()
  const startYear = getAcademicYearStart(now)
  const result: string[] = []
  for (let d = new Date(startYear, 8, 1); d <= now; d.setMonth(d.getMonth() + 1)) {
    result.push(monthKey(d.getFullYear(), d.getMonth()))
  }
  return result.reverse()
}

/** `2026-11` → `Листопад 2026`. */
export function formatMonthLong(month: string): string {
  const [y, m] = month.split('-')
  return `${MONTHS_UK_FULL[Number(m) - 1] ?? m} ${y}`
}

/** Підпис періоду: «за листопад 2026» / «з початку 2026/2027 н. р.». */
export function periodLabel(period: AttendancePeriod, academicYear?: string): string {
  if (period) return `за ${formatMonthLong(period).toLowerCase()}`
  return academicYear
    ? `з початку ${formatAcademicYearLabel(academicYear)} н. р.`
    : 'з початку навчального року'
}

const WHOLE_YEAR = 'year'

/** Вибір періоду статистики: місяць поточного н. р. або весь рік. */
export function PeriodPicker({
  value,
  onChange,
  className,
}: {
  value: AttendancePeriod
  onChange: (period: AttendancePeriod) => void
  className?: string
}) {
  const months = academicYearMonths()
  return (
    <Select value={value ?? WHOLE_YEAR} onValueChange={(v) => onChange(v === WHOLE_YEAR ? null : v)}>
      <SelectTrigger className={cn('w-56 bg-background', className)} aria-label="Період статистики">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {months.map((m) => (
          <SelectItem key={m} value={m}>
            {formatMonthLong(m)}
          </SelectItem>
        ))}
        <SelectItem value={WHOLE_YEAR}>З початку навчального року</SelectItem>
      </SelectContent>
    </Select>
  )
}
