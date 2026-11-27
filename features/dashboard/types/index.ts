import type { UserRole } from '@/lib/types/user-role.types'

/** Зведені лічильники головної сторінки адміністратора (mirror AdminDashboardStatsDto). */
export interface AdminDashboardStats {
  users: {
    total: number
    active: number
    inactive: number
    neverLoggedIn: number
    byRole: Record<UserRole, number>
  }
  students: {
    total: number
    studying: number
    withAccount: number
  }
  teachers: {
    total: number
    active: number
    withAccount: number
  }
  groups: {
    total: number
    active: number
    archived: number
    withoutCurator: number
  }
  /** Лічильники чек-листа первинного налаштування; 0 = крок не виконано. */
  setup: {
    university: number
    classrooms: number
    specialties: number
    educationalPrograms: number
    publishedCurriculumVersions: number
    groupCurriculumAssignments: number
    workingCurricula: number
    confirmedTeacherLoad: number
    publishedSchedules: number
  }
}

/** Навчальний рік у форматі `2025-2026` (вересень — межа переходу). */
export function currentAcademicYear(date = new Date()): string {
  const y = date.getMonth() >= 8 ? date.getFullYear() : date.getFullYear() - 1
  return `${y}-${y + 1}`
}

/** Поточний семестр: 1 — осінній (вересень–січень), 2 — весняний. */
export function currentSemester(date = new Date()): number {
  const m = date.getMonth()
  return m >= 8 || m === 0 ? 1 : 2
}

/** `2025-2026` → `2025–2026` для відображення. */
export function formatAcademicYear(year: string): string {
  return year.replace('-', '–')
}

/**
 * Українська форма слова за числом: 1 активний · 2 активні · 5 активних.
 * `forms` = [одна, кілька (2–4), багато].
 */
export function ukPlural(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last === 1) return forms[0]
  if (last >= 2 && last <= 4) return forms[1]
  return forms[2]
}
