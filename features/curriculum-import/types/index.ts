// Дзеркало backend ParsedCurriculum (src/curriculum/import/curriculum-import.types.ts).
// Тримати синхронно з бекендом.

import type { AdmissionBasis, EducationForm } from '@/features/academic-plans/types'

export type CurriculumPart = 'SECONDARY' | 'PROFESSIONAL'

export interface ParsedSemester {
  semesterNumber: number
  courseNumber: number
  weeks: number | null
}

export interface ParsedTerm {
  semesterNumber: number
  hours: number
  hoursPerWeek: number | null
}

export interface ParsedComponent {
  code: string | null
  name: string
  displayMarker: string | null
  integratedWithCode: string | null
  isElectivePlaceholder: boolean
  isRecognizedAtPlanLevel?: boolean
  recognitionNote?: string | null
  isElective: boolean
  electiveGroupCode: string | null
  examSemesters: number[]
  creditSemesters: number[]
  /** Семестри з диф. заліком; немає у відповідях старих версій парсера. */
  gradedCreditSemesters?: number[]
  courseWorkSemesters: number[]
  rawExam: string | null
  totalHours: number | null
  ects: number | null
  auditoryHours: number | null
  lectureHours: number | null
  practicalHours: number | null
  seminarHours: number | null
  labHours: number | null
  selfStudyHours: number | null
  otherHours: number | null
  terms: ParsedTerm[]
  sourceRow: number
}

export interface ParsedSubtotal {
  label: string
  totalHours: number | null
  ects: number | null
  sourceRow: number
}

export interface ParsedSection {
  name: string
  part: CurriculumPart
  components: ParsedComponent[]
  subtotal: ParsedSubtotal | null
  sourceRow: number
}

export interface ParsedTimeBudgetRow {
  courseLabel: string
  theoryWeeks: number | null
  sessionWeeks: number | null
  practiceWeeks: number | null
  attestationWeeks: number | null
  holidayWeeks: number | null
  totalWeeks: number | null
}

export interface ParsedCurriculum {
  meta: {
    sourceFile: string
    academicYear: string | null
    specialtyName: string | null
  }
  semesters: ParsedSemester[]
  sections: ParsedSection[]
  timeBudget: ParsedTimeBudgetRow[]
  /** Правила вибору вибіркових блоків; блок без правила — «обрати 1». */
  electiveBlocks?: ParsedElectiveBlockRule[]
  warnings: string[]
}

/** Скільки дисциплін здобувач обирає у вибірковому блоці (ВКn). */
export interface ParsedElectiveBlockRule {
  groupCode: string
  minSelections: number
  maxSelections: number
  /** Обсяг вибору в кредитах, якщо ОПП задає вибір кредитами. */
  selectionEcts?: number | null
  chosenBy?: 'STUDENT' | 'INSTITUTION'
}

export type EducationFormValue = EducationForm
export type AdmissionBasisValue = AdmissionBasis

export interface ImportCommitPayload {
  programId: string
  educationForm: EducationFormValue
  admissionBasis: AdmissionBasisValue
  entryYear: number
  studyDurationMonths: number
  /** Обсяг ОПП з тексту програми; якщо не задано — бекенд обчислює сам. */
  declaredTotalEcts?: number
  parsed: ParsedCurriculum
}

export interface ImportCommitResult {
  curriculumId: string
  versionId: string
  versionNumber: number
  stats: { sections: number; components: number; terms: number; projections: number }
}
