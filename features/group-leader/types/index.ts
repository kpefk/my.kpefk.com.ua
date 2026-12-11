import type { AttendanceStatus } from '@/features/attendance/types'
import type { LessonType } from '@/features/schedule/types'

export type { AttendanceStatus }

export interface ParentInfoDto {
  id: string
  studentId: string
  motherFullName: string | null
  motherPhone: string | null
  motherWorkplace: string | null
  fatherFullName: string | null
  fatherPhone: string | null
  fatherWorkplace: string | null
  guardianFullName: string | null
  guardianPhone: string | null
  guardianWorkplace: string | null
  guardianRelation: string | null
  address: string | null
  notes: string | null
  updatedById: string | null
  createdAt: string
  updatedAt: string
}

/** Звідки доступ до групи: власна (куратор) чи група спеціальності завідувача. */
export type GroupAccessSource = 'CURATOR' | 'DEPARTMENT'

export interface AttendanceCounts {
  present: number
  late: number
  absent: number
  total: number
  /** (присутній + запізнився) / усі відмітки, 0..1; null — відміток ще немає. */
  rate: number | null
}

export interface GroupAttendanceSummary extends AttendanceCounts {
  sessions: number
}

export interface GroupSummaryDto {
  id: string
  name: string
  studentCount: number
  speciality: string | null
  courseName: string | null
  educationForm: string | null
  access: GroupAccessSource
  attendance: GroupAttendanceSummary | null
}

export interface GroupAttendanceDto {
  groupId: string
  academicYear: string
  /** YYYY-MM або null — увесь навчальний рік. */
  month: string | null
  sessions: number
  totals: AttendanceCounts
  students: (AttendanceCounts & { studentId: string })[]
  subjects: (AttendanceCounts & { subjectName: string; sessions: number })[]
  /** Ключ — YYYY-MM. */
  months: (AttendanceCounts & { month: string })[]
}

export interface StudentAttendanceMissDto {
  date: string
  slotNumber: number
  subjectName: string
  lessonType: LessonType
  status: AttendanceStatus
  comment: string | null
}

export interface StudentAttendanceDto {
  studentId: string
  academicYear: string
  /** YYYY-MM або null — увесь навчальний рік. */
  month: string | null
  totals: AttendanceCounts
  subjects: (AttendanceCounts & { subjectName: string })[]
  misses: StudentAttendanceMissDto[]
}

export interface GroupStudentDto {
  id: string
  fullName: string
  email: string | null
  birthday: string | null
  courseName: string | null
  groupName: string | null
  educationFormName: string | null
  personEducationPaymentTypeName: string | null
  hasParentInfo: boolean
  parentInfo: ParentInfoDto | null
}

export interface GroupDetailDto {
  id: string
  name: string
  studentCount: number
  students: GroupStudentDto[]
}

export interface UpdateParentInfoPayload {
  motherFullName?: string
  motherPhone?: string
  motherWorkplace?: string
  fatherFullName?: string
  fatherPhone?: string
  fatherWorkplace?: string
  guardianFullName?: string
  guardianPhone?: string
  guardianWorkplace?: string
  guardianRelation?: string
  address?: string
  notes?: string
}
