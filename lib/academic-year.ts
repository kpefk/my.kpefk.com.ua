/**
 * Calendar year in which the academic year containing `date` began.
 * The academic year starts in September.
 */
export function getAcademicYearStart(date: Date = new Date()): number {
  return date.getMonth() >= 8 ? date.getFullYear() : date.getFullYear() - 1
}

/**
 * Returns the Ukrainian academic year string (e.g. '2025-2026') for `date`,
 * the current one by default. The academic year starts in September.
 */
export function getCurrentAcademicYear(date: Date = new Date()): string {
  const startYear = getAcademicYearStart(date)
  return `${startYear}-${startYear + 1}`
}

/**
 * Returns the next academic year string (e.g. '2026-2027').
 * Per §1.9 / §3.2 of the KPEFK elective regulations, students choose
 * elective components for the NEXT academic year.
 */
export function getNextAcademicYear(): string {
  const startYear = Number(getCurrentAcademicYear().slice(0, 4)) + 1
  return `${startYear}-${startYear + 1}`
}
