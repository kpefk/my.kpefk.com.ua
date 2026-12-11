/** Локальна дата → `YYYY-MM-DD` (без зсуву часового поясу, на відміну від toISOString). */
export function toDateOnly(date: Date): string {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

/** Початок дня `date + days` (локальний час). */
export function addDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days)
}

/** Понеділок тижня, до якого належить `date`, на початок дня. */
export function mondayOf(date: Date): Date {
  const wd = date.getDay() // 0=Нд..6=Сб
  return addDays(date, wd === 0 ? -6 : 1 - wd)
}
