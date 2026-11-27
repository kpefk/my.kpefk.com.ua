// ─── Attendance DTOs (mirror backend src/attendance/dto/attendance.dto.ts) ────

import type { LessonType } from '@/features/schedule/types'

export type AttendanceStatus = 'ABSENT' | 'PRESENT' | 'LATE'

/** Один слот заняття на дату (для списку «заняття дня»). */
export interface LessonSlotDto {
  scheduleEntryId: string
  groupId: string
  groupName: string
  curriculumComponentTermId: string
  componentCode: string | null
  subjectName: string
  slotNumber: number
  startTime: string
  endTime: string
  subgroupNumber: number | null
  classroomNumber: string | null
  isSubstituteTeacher: boolean
  hasSession: boolean
  sessionId: string | null
  topic: string | null
}

export interface AttendanceRowDto {
  studentId: string
  fullName: string
  userId: string | null
  status: AttendanceStatus
  grade: number | null
  comment: string | null
}

export interface LessonSessionDto {
  id: string
  date: string
  academicYear: string
  semesterNumber: number
  groupId: string
  groupName: string
  curriculumComponentTermId: string
  subjectName: string
  componentCode: string | null
  slotNumber: number
  startTime: string
  endTime: string
  subgroupNumber: number
  lessonType: LessonType
  topic: string | null
  teacherId: string
  canEdit: boolean
  /** Є попереднє заняття групи сьогодні з відмітками для цих студентів. */
  canCarryOver: boolean
  rows: AttendanceRowDto[]
}

// ─── Request payloads ─────────────────────────────────────────────────────────

export interface OpenSessionPayload {
  scheduleEntryId: string
  date: string
  lessonType?: LessonType
  topic?: string
}

export interface UpdateSessionPayload {
  topic?: string
  lessonType?: LessonType
}

export interface AttendanceRecordInput {
  studentId: string
  status: AttendanceStatus
  grade?: number | null
  comment?: string | null
}

export interface SaveRecordsPayload {
  records: AttendanceRecordInput[]
}

// ─── Display constants ────────────────────────────────────────────────────────

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  ABSENT: 'Відсутній',
  PRESENT: 'Присутній',
  LATE: 'Запізнився',
}

/** Журнальна позначка статусу — як у паперовому журналі («н» — відсутній). */
export const ATTENDANCE_STATUS_MARK: Record<AttendanceStatus, string> = {
  PRESENT: 'п',
  LATE: 'з',
  ABSENT: 'н',
}

/** Тон обраного сегмента: приглушені семантичні кольори (зелений / бурштиновий / червоний). */
export const ATTENDANCE_STATUS_COLOR: Record<AttendanceStatus, string> = {
  PRESENT:
    'data-[state=checked]:bg-emerald-600/10 data-[state=checked]:text-emerald-700 dark:data-[state=checked]:bg-emerald-400/15 dark:data-[state=checked]:text-emerald-300',
  LATE:
    'data-[state=checked]:bg-amber-500/15 data-[state=checked]:text-amber-800 dark:data-[state=checked]:bg-amber-400/15 dark:data-[state=checked]:text-amber-300',
  ABSENT:
    'data-[state=checked]:bg-red-600/10 data-[state=checked]:text-red-700 dark:data-[state=checked]:bg-red-400/15 dark:data-[state=checked]:text-red-300',
}

export const ATTENDANCE_STATUS_ORDER: AttendanceStatus[] = ['PRESENT', 'LATE', 'ABSENT']

// ─── Attendance Summary DTOs (mirror backend dto/attendance-summary.dto.ts) ──

export interface AttendanceSummaryStudentDto {
  studentId: string
  fullName: string
  totalLessons: number
  attended: number
  late: number
  absent: number
  attendancePercent: number
  averageGrade: number | null
}

export interface AttendanceSummaryDto {
  componentTermId: string
  subjectName: string
  students: AttendanceSummaryStudentDto[]
}

export interface StudentDisciplineSummaryDto {
  componentTermId: string
  subjectName: string
  componentCode: string | null
  totalLessons: number
  attended: number
  late: number
  absent: number
  attendancePercent: number
  averageGrade: number | null
}

export interface StudentSemesterSummaryDto {
  studentId: string
  fullName: string
  disciplines: StudentDisciplineSummaryDto[]
}
