import type { SchedulePeriodDto } from '../types'

/**
 * Календарні тижні періоду дії розкладу — для навігації конструктора.
 * Дзеркало backend `src/schedule/schedule-period.ts`: тиждень, що містить
 * validFrom, — перший і непарний (чисельник), далі парності чергуються.
 *
 * Дати — локальна північ: `YYYY-MM-DD` без часу, тож зсув часового поясу
 * не переносить день.
 */

export interface PeriodDay {
  date: Date
  /** День потрапляє в межі validFrom…validTo (перший/останній тиждень бувають неповні). */
  inPeriod: boolean
}

export interface PeriodWeek {
  /** Номер тижня в періоді, з 1. */
  number: number
  monday: Date
  parity: 'ODD' | 'EVEN'
  /** Пн–Пт. */
  days: PeriodDay[]
  /** Субота тижня — додатковий день із прив'язкою до дат. */
  saturday: PeriodDay
}

export function parseDateOnly(value: string): Date {
  const [y = 1970, m = 1, d = 1] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

function mondayOf(date: Date): Date {
  const wd = date.getDay() // 0=Нд..6=Сб
  return addDays(date, wd === 0 ? -6 : 1 - wd)
}

export function buildPeriodWeeks(period: SchedulePeriodDto): PeriodWeek[] {
  const from = parseDateOnly(period.validFrom)
  const to = parseDateOnly(period.validTo)
  const firstMonday = mondayOf(from)

  return Array.from({ length: period.weeks }, (_, i) => {
    const monday = addDays(firstMonday, i * 7)
    return {
      number: i + 1,
      monday,
      parity: i % 2 === 0 ? 'ODD' : 'EVEN',
      days: Array.from({ length: 5 }, (_, d) => {
        const date = addDays(monday, d)
        return { date, inPeriod: date >= from && date <= to }
      }),
      saturday: (() => {
        const date = addDays(monday, 5)
        return { date, inPeriod: date >= from && date <= to }
      })(),
    }
  })
}

/** Локальна дата → `YYYY-MM-DD` (без зсуву часового поясу). */
export function toDateOnly(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

/** Суботи періоду, на які можна поставити пару: `YYYY-MM-DD`. */
export function periodSaturdays(weeks: PeriodWeek[]): string[] {
  return weeks.filter((w) => w.saturday.inPeriod).map((w) => toDateOnly(w.saturday.date))
}

/**
 * Тиждень, який показати за замовчуванням: поточний, якщо сьогодні в межах
 * періоду; до початку — перший; після завершення — останній.
 */
export function defaultWeekNumber(weeks: PeriodWeek[], today = new Date()): number {
  if (weeks.length === 0) return 1
  const day = new Date(today.getFullYear(), today.getMonth(), today.getDate())
  const index = weeks.findIndex((w) => day >= w.monday && day < addDays(w.monday, 7))
  if (index >= 0) return index + 1
  const first = weeks[0]
  return first && day < first.monday ? 1 : weeks.length
}

const SHORT = new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit' })
const FULL = new Intl.DateTimeFormat('uk-UA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
})

/** `07.09` */
export function formatShortDate(date: Date): string {
  return SHORT.format(date)
}

/** `07.09.2026` */
export function formatFullDate(value: string): string {
  return FULL.format(parseDateOnly(value))
}
