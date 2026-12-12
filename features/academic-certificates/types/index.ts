// Дзеркало backend src/grades/academic-certificates/academic-certificate.types.ts.

import type { TermControlForm } from '@/features/academic-plans/types'
import type { NationalGrade } from '@/features/grades/types'

export interface AcademicCertificateResult {
  componentCode: string | null
  componentName: string
  semesterNumber: number
  ects: number
  controlForm: TermControlForm
  finalGrade: number | null
  nationalGrade: NationalGrade
  /** Оцінку перезараховано (визнання / академічна мобільність). */
  recognized: boolean
}

export interface AcademicCertificateContent {
  student: { fullName: string; birthday: string | null }
  study: {
    specialty: string | null
    program: string | null
    qualification: string | null
    educationForm: string | null
    dateBegin: string | null
    dateEnd: string | null
    course: string | null
    group: string | null
  }
  results: AcademicCertificateResult[]
  totalEcts: number
}

/** Академічна довідка (Наказ МОН № 510, п. 10.2) — знімок на момент видачі. */
export interface AcademicCertificateDto {
  id: string
  number: string
  issuedAt: string
  reason: string | null
  studentId: string
  issuedBy: { id: string; email: string }
  content: AcademicCertificateContent
}

export interface IssueAcademicCertificatePayload {
  studentId: string
  reason?: string
}
