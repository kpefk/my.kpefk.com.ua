// ─── Teacher load DTOs (mirror of backend teacher-load.dto.ts) ────────────────

export interface TeacherSummaryDto {
  id: string
  firstName: string
  lastName: string
  middleName: string | null
  skillName: string | null
  positionName: string | null
  departmentName: string | null
  /** Ставка (0.25–1.5). Визначає ліміт: 720 × rate год/рік. */
  rate: number
}

export interface HoursPerGroupDto {
  lecture: number
  practicalLab: number
  seminar: number
  independent: number
  examPrep: number
}

export interface TotalHoursDto {
  lecture: number
  practicalLab: number
  seminar: number
  independent: number
  examPrep: number
  /** Заліки/екзамени + перевірка контрольних робіт (Наказ МОН №686, п.11/12/14/16) */
  controlAndExam: number
  /** Керівництво практикою (Наказ МОН №686, п.17/18). Лише для componentType=PRACTICE. */
  practiceSupervision: number
  /** Керівництво курсовими роботами/проєктами (Наказ МОН №686, п.13). */
  courseWorkSupervision: number
  /**
   * Комісія захисту дипломних робіт (Наказ МОН №686, п.20). Персональне керівництво
   * дипломом (16 год/студента) сюди НЕ входить — рахується окремо, per-student
   * (вкладка «Керівництво дипломними»).
   */
  diplomaCommittee: number
  /** Перевірка (захист) курсових робіт — 0.33 год/здобувача кожному з двох викладачів. */
  courseWorkDefense: number
  /** Нормоконтроль дипломних робіт — 1 год/здобувача. */
  normControl: number
  subtotal: number
}

export interface LoadComponentDto {
  componentCode: string | null
  componentName: string
  semesterNumber: number
  groupCount: number
  studentCount: number
  hoursPerGroup: HoursPerGroupDto
  totalHours: TotalHoursDto
}

export interface TeacherLoadSummaryDto {
  /** Навчальне навантаження: всі типи занять (год) */
  totalTeachingHours: number
  /** Ліміт: 720 × rate год/рік (Ст. 60 №2745-VIII) */
  teachingHoursLimit: number
  /** true якщо totalTeachingHours > teachingHoursLimit */
  teachingHoursExceeded: boolean
  disciplineCount: number
  warnings: string[]
}

export interface TeacherLoadEntryDto {
  teacher: TeacherSummaryDto | null
  summary: TeacherLoadSummaryDto
  components: LoadComponentDto[]
}

export interface TeacherLoadDto {
  workingCurriculumId: string
  academicYear: string
  generatedAt: string
  teachers: TeacherLoadEntryDto[]
}

// ─── My load (teacher dashboard) ──────────────────────────────────────────────

export interface MyLoadPlanDto {
  workingCurriculumId: string
  academicYear: string
  label: string
  totalTeachingHours: number
  components: LoadComponentDto[]
}

export interface MyTeacherLoadDto {
  teacher: TeacherSummaryDto | null
  academicYear: string | null
  totalTeachingHours: number
  teachingHoursLimit: number
  teachingHoursExceeded: boolean
  disciplineCount: number
  /** Квота керівництва дипломами на рік, null — не встановлена або рік не задано. */
  diplomaQuota: number | null
  /** Планові години керівництва дипломами: quota × 16, доки факту менше за план. */
  diplomaHoursPlanned: number
  /** Фактичні години керівництва дипломами (реальні призначення студентів). */
  diplomaHoursActual: number
  /** Години рецензування кваліфікаційних робіт з тарифікації. */
  diplomaReviewHours: number
  plans: MyLoadPlanDto[]
}

// ─── All-teachers summary (manager overview) ──────────────────────────────────

export interface AllTeachersLoadRowDto {
  teacher: TeacherSummaryDto
  totalTeachingHours: number
  teachingHoursLimit: number
  teachingHoursExceeded: boolean
  disciplineCount: number
  workingCurriculumCount: number
  /** Квота керівництва дипломами на рік, null — не встановлена. */
  diplomaQuota: number | null
  /** Планові години керівництва дипломами: quota × 16, доки факту менше за план. */
  diplomaHoursPlanned: number
  /** Фактичні години керівництва дипломами (реальні призначення студентів). */
  diplomaHoursActual: number
  /** Години рецензування кваліфікаційних робіт з тарифікації. */
  diplomaReviewHours: number
}

export interface AllTeachersLoadDto {
  academicYear: string
  generatedAt: string
  rows: AllTeachersLoadRowDto[]
  unassignedComponents: number
}

// ─── Assignment DTOs (two-level model) ───────────────────────────────────────

export type LessonType =
  | 'LECTURE'
  | 'PRACTICE'
  | 'LAB'
  | 'SEMINAR'
  | 'CONSULTATION'
  | 'SPRS'
  | 'SEMESTER_CONTROL'
  | 'CONTROL_WORKS_CHECK'
  | 'PRACTICE_SUPERVISION'
  | 'COURSE_WORK_SUPERVISION'
  | 'DIPLOMA_COMMITTEE'
  | 'PRE_CONTROL_CONSULTATION'
  | 'ATTESTATION_COMMITTEE'
  | 'ATTESTATION_CONSULTATION'
  | 'COURSE_WORK_DEFENSE'
  | 'NORM_CONTROL'
export type LoadStatus = 'DRAFT' | 'CONFIRMED'
export type LoadDistributionMode = 'STREAM' | 'PER_GROUP'

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  LECTURE:                 'Лекції',
  PRACTICE:                'Практичні',
  LAB:                     'Лабораторні',
  SEMINAR:                 'Семінарські',
  CONSULTATION:            'Консультації',
  SPRS:                    'СПРС',
  SEMESTER_CONTROL:        'Залік/Екзамен',
  CONTROL_WORKS_CHECK:     'Контрольні роботи',
  PRACTICE_SUPERVISION:    'Керівництво практикою',
  COURSE_WORK_SUPERVISION: 'Керівництво курсовою/проєктом',
  DIPLOMA_COMMITTEE:       'Комісія захисту дипломних робіт',
  PRE_CONTROL_CONSULTATION: 'Консультації перед контролем',
  ATTESTATION_COMMITTEE:   'Комісія атестації',
  ATTESTATION_CONSULTATION: 'Консультації перед атестацією',
  COURSE_WORK_DEFENSE:     'Перевірка курсових робіт',
  NORM_CONTROL:            'Нормоконтроль',
}

// ─── Diploma supervision (п.20 Наказу №686) ──────────────────────────────────
// Персональна прив'язка «студент → керівник/консультант», поза DRAFT/CONFIRMED workflow.

export type SupervisionRole = 'SUPERVISOR' | 'CONSULTANT'

export const SUPERVISION_ROLE_LABELS: Record<SupervisionRole, string> = {
  SUPERVISOR: 'Керівник',
  CONSULTANT: 'Консультант',
}

/** Одне персональне призначення (керівник або консультант) на дипломну роботу студента. */
export interface DiplomaAssignmentDto {
  id: string
  teacherId: string
  teacherName: string
  role: SupervisionRole
  /** Обчислено: 16 / кількість призначених цьому студенту. */
  hours: number
}

/** Один студент зі списку доступних для призначення керівника дипломної роботи. */
export interface DiplomaStudentRowDto {
  studentId: string
  studentName: string
  assignments: DiplomaAssignmentDto[]
}

// ─── Diploma supervision quota (заздалегідь, до реального розподілу в березні) ──
// Одна квота на (викладач × навчальний рік), не прив'язана до конкретного плану —
// фіксує, скільки максимум робіт візьме викладач, поки реальний розподіл студентів
// невідомий (здобувачі обирають керівника лише в березні).

export interface DiplomaQuotaRowDto {
  id: string
  teacherId: string
  teacherName: string
  rate: number
  academicYear: string
  maxSupervisions: number
  /** Планові години в річне навантаження: з тарифікації або квота × 16. */
  plannedHours: number
  /** true — години взято з тарифікації (керівництво + загальне + консультування). */
  plannedHoursFromTariff: boolean
  /** Скільки студентів реально вже призначено цьому викладачу роллю SUPERVISOR. */
  assignedCount: number
  notes: string | null
  updatedAt: string
}

export interface UpsertDiplomaQuotaPayload {
  teacherId: string
  academicYear: string
  maxSupervisions: number
  notes?: string
}

/** Компактна відповідь про викладача (вкладена в assignment DTO) */
export interface TeacherRefDto {
  id: string
  firstName: string
  lastName: string
  middleName: string | null
  fullName: string
  positionName: string | null
  departmentName: string | null
  /** Ставка (0.25–1.5). Визначає ліміт: 720 × rate год/рік. */
  rate: number
}

/** Один вид заняття в рамках SubjectAssignmentDto */
export interface LessonAssignmentDto {
  id: string
  lessonType: LessonType
  subgroupNumber: number | null
  hours: number
  /** Викладач-виняток для цього виду. null → веде primaryTeacher батьківського subject. */
  overrideTeacher: TeacherRefDto | null
  /** Computed: overrideTeacher ?? parent.primaryTeacher */
  effectiveTeacher: TeacherRefDto | null
  createdAt: string
  updatedAt: string
}

/** Призначення навантаження на рівні освітнього компонента */
export interface SubjectAssignmentDto {
  id: string
  workingCurriculumId: string
  curriculumComponentTermId: string
  componentId: string
  componentCode: string | null
  componentName: string
  semesterNumber: number
  /** null = потоковий (лекції); string = конкретна група */
  groupId: string | null
  groupName: string | null
  academicYear: string
  /** Основний викладач компонента */
  primaryTeacher: TeacherRefDto | null
  status: LoadStatus
  orderNumber: string | null
  orderDate: string | null
  assignedById: string
  signedByDirectorId: string | null
  /** Режим розподілу практик/лаб для ОК-семестру */
  practiceMode: LoadDistributionMode
  labMode: LoadDistributionMode
  /** Кількість підгруп (1 = без поділу) */
  subgroupCount: number
  /** Сума годин по всіх lesson rows */
  totalHours: number
  lessons: LessonAssignmentDto[]
  /** Нормативні попередження (не блокуючі) */
  warnings: string[]
  createdAt: string
  updatedAt: string
}

export interface ConfirmAssignmentsPayload {
  workingCurriculumId: string
  orderNumber: string
  orderDate: string
}

export interface ConfirmResult {
  confirmed: number
  /** Нормативні попередження по наказу (не блокуючі) */
  warnings: string[]
}

export interface RevokeAssignmentsPayload {
  workingCurriculumId: string
  reason?: string
}

export interface RevokeResult {
  reverted: number
}

export interface SetDistributionModePayload {
  workingCurriculumId: string
  curriculumComponentTermId: string
  practiceMode?: LoadDistributionMode
  labMode?: LoadDistributionMode
  subgroupCount?: number
}

// ─── Display helpers ──────────────────────────────────────────────────────────

export function teacherShortName(t: Pick<TeacherSummaryDto, 'lastName' | 'firstName' | 'middleName'>): string {
  const i = t.firstName[0] ?? ''
  const p = t.middleName?.[0] ?? ''
  return `${t.lastName} ${i}.${p ? `${p}.` : ''}`.trim()
}

export function teacherFullName(t: Pick<TeacherSummaryDto, 'lastName' | 'firstName' | 'middleName'>): string {
  return `${t.lastName} ${t.firstName} ${t.middleName ?? ''}`.trim()
}

export function teacherRefShortName(t: Pick<TeacherRefDto, 'lastName' | 'firstName' | 'middleName'>): string {
  const i = t.firstName[0] ?? ''
  const p = t.middleName?.[0] ?? ''
  return `${t.lastName} ${i}.${p ? `${p}.` : ''}`.trim()
}

// ─── Імпорт тарифікації (.xlsx) ───────────────────────────────────────────────
// Дзеркало backend `teacher-load-import.types.ts`. Години з файлу не
// імпортуються — лише «хто що веде»; години система рахує сама.

export type TariffMatchStatus =
  | 'MATCHED'
  | 'ALREADY_ASSIGNED'
  | 'CONFLICT'
  | 'SUBGROUPS'
  | 'SHARED'
  | 'SECONDARY'
  | 'AMBIGUOUS'
  | 'TEACHER_NOT_FOUND'
  | 'VACANT'
  | 'GROUP_NOT_FOUND'
  | 'NO_WORKING_CURRICULUM'
  | 'NON_CURRICULUM'
  | 'DIPLOMA_SUPERVISION'
  | 'DIPLOMA_REVIEW'
  | 'DIPLOMA_COMMITTEE'
  | 'DIPLOMA_CONSULTATION'
  | 'UNMATCHED'

export type TariffTeacherRole = 'MAIN' | 'PRACTICE' | 'MINOR'
export type TariffOverrideLessonType = 'PRACTICE' | 'LAB'

export interface TariffCandidate {
  assignmentId: string
  workingCurriculumId: string
  componentName: string
  semesterNumber: number
  /** null = потоковий запис на всі групи РНП. */
  groupName: string | null
  currentTeacherId: string | null
  currentTeacherName: string | null
  isConfirmed: boolean
}

export interface TariffLessonOverride {
  assignmentId: string
  lessonTypes: TariffOverrideLessonType[]
}

export interface TariffPreviewRow {
  sourceRow: number
  rawTeacherName: string
  lastName: string | null
  firstName: string | null
  middleName: string | null
  subjectName: string
  groupTokens: string[]
  studyForm: string | null
  hours: {
    auditory: number
    practical: number
    lab: number
    courseWorkConsultation: number
    courseWorkCheck: number
    total: number
  }
  status: TariffMatchStatus
  role: TariffTeacherRole
  matchedTeacherId: string | null
  matchedTeacherName: string | null
  candidates: TariffCandidate[]
  selectedAssignmentIds: string[]
  lessonOverrides: TariffLessonOverride[]
  /** Розкладки по підгрупах/групах, у яких бере участь рядок (id з preview.splits). */
  splitIds: string[]
  notes: string[]
}

export interface TariffSplitTeacher {
  teacherId: string
  teacherName: string
  sourceRow: number
}

/**
 * Розкладка ОК-семестру між кількома викладачами: однакові групи → підгрупи,
 * різні групи → практичні «по групах». Порядок teachers = номер підгрупи.
 */
export interface TariffSplitPlan {
  id: string
  workingCurriculumId: string
  componentTermId: string
  componentName: string
  semesterNumber: number
  practicePerGroup: boolean
  subgroupCount: number
  changesWorkingCurriculum: boolean
  isApplied: boolean
  streamTeacher: TariffSplitTeacher | null
  /** Потік без практичних: частини потоку за групами, i-ту веде i-й викладач. */
  streamByGroup: TariffSplitTeacher[] | null
  groups: { groupId: string; groupName: string; teachers: TariffSplitTeacher[] }[]
}

export type TariffDiplomaChange = 'NEW' | 'SAME' | 'DIFFERENT'

/** Дипломне навантаження викладача з тарифікації: квота керівництва й години рецензування. */
export interface TariffDiplomaPlan {
  teacherId: string
  teacherName: string
  sourceRows: number[]
  supervision: {
    /** Години рядків «Керівник кваліфікаційної роботи». */
    hours: number
    /** «Загальне керівництво ДП». */
    generalHours: number
    /** Консультування ДП (напр. економічна частина). */
    consultationHours: number
    /** Планові години в річне навантаження: керівництво + загальне + консультування. */
    plannedHours: number
    currentPlannedHours: number | null
    /** ceil(години керівника / 16) (Наказ МОН №686, п.20); 0 — лише консультант. */
    proposedQuota: number
    currentQuota: number | null
    assignedCount: number
    change: TariffDiplomaChange
  } | null
  review: {
    hours: number
    currentHours: number | null
    change: TariffDiplomaChange
  } | null
  /** Лише довідково: години комісії система рахує сама з РНП. */
  committeeHours: number
  /** Лише довідково: консультанти ділять з керівником спільні 16 год на студента. */
  consultationHours: number
  warnings: string[]
}

export interface TeacherLoadImportPreview {
  academicYear: string
  sourceFile: string
  rows: TariffPreviewRow[]
  splits: TariffSplitPlan[]
  diplomaPlans: TariffDiplomaPlan[]
  warnings: string[]
  summary: { total: number; byStatus: Record<TariffMatchStatus, number> }
}

export interface TeacherLoadImportCommitPayload {
  resolutions: { sourceRow: number; assignmentId: string; teacherId: string }[]
  lessonOverrides: {
    sourceRow: number
    assignmentId: string
    teacherId: string
    lessonTypes: TariffOverrideLessonType[]
  }[]
  splits: {
    workingCurriculumId: string
    componentTermId: string
    practicePerGroup: boolean
    subgroupCount: number
    streamTeacherId?: string
    streamByGroupTeacherIds?: string[]
    groups: { groupId: string; teacherIds: string[] }[]
    sourceRows: number[]
  }[]
  academicYear?: string
  diplomaPlans?: {
    teacherId: string
    maxSupervisions?: number
    plannedHours?: number
    reviewHours?: number
    sourceRows: number[]
  }[]
}

export interface TeacherLoadImportCommitResult {
  updated: number
  lessonsOverridden: number
  splitsApplied: number
  diplomaQuotasApplied: number
  diplomaReviewsApplied: number
  skipped: { sourceRow: number; assignmentId: string | null; reason: string }[]
}
