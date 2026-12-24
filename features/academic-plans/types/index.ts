// ─── Enums ────────────────────────────────────────────────────────────────────

import type { ComboboxOption } from '@/components/ui/combobox'
import type { PracticeType, TermControlForm } from '@/types/academic'

export type { PracticeType, TermControlForm }

export type EducationForm =
  | 'FULL_TIME'
  | 'PART_TIME'
  | 'DUAL'
  | 'EVENING'
  | 'DISTANCE'
  | 'NETWORK'
export type AdmissionBasis =
  | 'AFTER_9TH_GRADE'
  | 'AFTER_11TH_GRADE'
  | 'QUALIFIED_WORKER'
  | 'JUNIOR_BACHELOR'
  | 'HIGHER_EDUCATION'
/** Хто обирає у вибірковому блоці: здобувач (вільний вибір) чи заклад. */
export type ElectiveChooser = 'STUDENT' | 'INSTITUTION'
export type CurriculumSectionType =
  // Профільна середня освіта
  | 'SECONDARY_EDUCATION'
  | 'BASIC_OPP'
  | 'ELECTIVE_OPP'
  | 'OPTIONAL_COURSES'
  // Фахова підготовка
  | 'GENERAL_COMPETENCY'
  | 'PROFESSIONAL_COMPETENCY'
  | 'ELECTIVE'
  | 'PRACTICE'
  | 'ATTESTATION'
  | 'CFP'
export type ComponentType =
  | 'DISCIPLINE'
  | 'PRACTICE'
  | 'COURSE_WORK'
  | 'COURSE_PROJECT'
  | 'DIPLOMA_PROJECT'
  | 'QUALIFICATION_WORK_DEFENSE'
  | 'QUALIFICATION_EXAM'
  | 'STATE_EXAM'

export type CurriculumComponentKind =
  | 'REGULAR'
  | 'PRACTICE'
  | 'ATTESTATION'
  | 'ELECTIVE_GROUP'

export type ExamFormat = 'ORAL' | 'WRITTEN'
export type CalendarWeekType =
  | 'INSTRUCTION'
  | 'EXAM_SESSION'
  | 'PRACTICE'
  | 'HOLIDAY'
  | 'NATIONAL_HOLIDAY'
  | 'STATE_ATTESTATION'
  | 'GRADUATION_WORK'
  | 'DEFENSE'

// ─── Core DTOs ────────────────────────────────────────────────────────────────

export interface SpecialtyDto {
  id: string
  code: string
  name: string
  shortName: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface EducationalProgramDto {
  id: string
  specialtyId: string
  specialty: { id: string; code: string; name: string }
  name: string
  qualificationName: string
  qualificationLevel: string | null
  edeboId: number | null
  approvalDate: string | null
  approvalOrderNumber: string | null
  isActive: boolean
  notes: string | null
  // EDEBO sync fields
  studyProgramNameEn: string | null
  qualificationGroupId: number | null
  universitySpecializationId: number | null
  specializationName: string | null
  syncedAt: string | null
  accrCertSeries: string | null
  accrCertNumber: string | null
  accrCertDate: string | null
  accrCertEndDate: string | null
  accrInstitutionName: string | null
  /** П. 4.2 додатка до диплома, вводиться вручну. */
  learningOutcomes: string | null
  learningOutcomesEn: string | null
  /** П. 5.2 додатка: «код назва» за ДК 003:2010, по одній у рядку. */
  occupationsUk: string | null
  occupationsEn: string | null
  createdAt: string
  updatedAt: string
}

/** Тексти ОПП, які друкуються в додатку до диплома. */
export type ProgramDiplomaTexts = Record<
  'learningOutcomes' | 'learningOutcomesEn' | 'occupationsUk' | 'occupationsEn',
  string
>

export interface CurriculumListItemDto {
  id: string
  programId: string
  program: {
    id: string
    name: string
    qualificationName: string
    specialty: { id: string; code: string; name: string }
  }
  educationForm: EducationForm
  admissionBasis: AdmissionBasis
  entryYear: number
  studyDurationMonths: number
  totalEcts: string
  isActive: boolean
  notes: string | null
  versions: CurriculumVersionSummaryDto[]
  _count: { versions: number; groupAssignments: number }
  createdAt: string
  updatedAt: string
}

// ─── Version DTOs ─────────────────────────────────────────────────────────────

export interface CurriculumVersionSummaryDto {
  id: string
  versionNumber: number
  approvalDate: string | null
  approvalOrderNumber: string | null
  approvedBy: string | null
  isPublished: boolean
  publishedAt: string | null
  deprecatedAt: string | null
  notes: string | null
  createdAt: string
}

export interface CurriculumVersionDetailDto {
  id: string
  curriculumId: string
  curriculum: CurriculumListItemDto
  versionNumber: number
  approvalDate: string | null
  approvalOrderNumber: string | null
  approvedBy: string | null
  isPublished: boolean
  publishedAt: string | null
  deprecatedAt: string | null
  notes: string | null
  sections: CurriculumSectionDto[]
  timeBudgetEntries: TimeBudgetEntryDto[]
  calendarEntries: AcademicCalendarEntryDto[]
  _count: { groupAssignments: number; workingCurricula: number }
  createdAt: string
}

// ─── Structure DTOs ───────────────────────────────────────────────────────────

export interface CurriculumSectionDto {
  id: string
  versionId: string
  code: string | null
  name: string
  orderIndex: number
  sectionType: CurriculumSectionType
  subtotalEcts: string | null
  electiveBlocks: ElectiveBlockDto[]
  components: CurriculumComponentDto[]
}

export interface ElectiveBlockDto {
  id: string
  sectionId: string
  name: string
  semesterNumber: number
  minSelections: number
  maxSelections: number
  /** Обсяг вибору в кредитах (Decimal рядком), якщо ОПП задає вибір кредитами. */
  selectionEcts: string | null
  chosenBy: ElectiveChooser
  orderIndex: number
}

/** Тіло створення/оновлення блоку ВК. */
export interface ElectiveBlockPayload {
  name: string
  semesterNumber: number
  minSelections: number
  maxSelections: number
  selectionEcts: number | null
  chosenBy: ElectiveChooser
  orderIndex: number
}

export interface CurriculumComponentDto {
  id: string
  sectionId: string
  electiveBlockId: string | null
  code: string | null
  name: string
  componentType: ComponentType
  componentKind: CurriculumComponentKind
  totalEcts: string
  totalHours: number
  orderIndex: number
  isMandatory: boolean
  practiceType: PracticeType | null
  courseWorkCount: number
  courseProjectCount: number
  notes: string | null
  /** Перезараховано на рівні плану для всієї когорти (може мати 0 ЄКТС). */
  isRecognizedAtPlanLevel: boolean
  recognitionNote: string | null
  // Hours breakdown
  auditoryHours: number | null
  lectureHours: number | null
  practicalHours: number | null
  seminarHours: number | null
  labHours: number | null
  selfStudyHours: number | null
  otherHours: number | null
  znoPreparationHours: number | null
  // (control form is now per-term, see CurriculumComponentTermDto)
  // Elective group
  groupCode: string | null
  parentComponentId: string | null
  terms: CurriculumComponentTermDto[]
  // ── Display projection fields ──────────────────────────────────────────────
  // Присутні на всіх компонентах. Для канонічних: isProjected = false,
  // countsInTotals = true. Для проекційних рядків: isProjected = true,
  // countsInTotals = false — вони не враховуються в підсумках розділу/плану.
  isProjected: boolean
  /** UUID основного розділу компонента (для projected rows = sectionId) */
  sourceSectionId: string | null
  /** false для display-only рядків; true для канонічних компонентів */
  countsInTotals: boolean
  /** Маркер поруч з назвою, наприклад «*» */
  displayMarker: string | null
  /** Пояснювальна нотатка */
  displayNote: string | null
  /** UUID рядка CurriculumComponentDisplayInSection (null для канонічних) */
  projectionId: string | null
}

export interface CurriculumComponentTermDto {
  id: string
  componentId: string
  semesterNumber: number
  ects: string
  hours: number
  hoursPerWeek: number | null
  controlForm: TermControlForm | null
  hasCourseWork: boolean
  hasCourseProject: boolean
}

export interface TimeBudgetEntryDto {
  id: string
  versionId: string
  label: string
  totalHours: number
  totalEcts: string | null
  orderIndex: number
}

export interface AcademicCalendarEntryDto {
  id: string
  versionId: string
  courseNumber: number
  semesterNumber: number
  weekNumber: number
  weekType: CalendarWeekType
}

// ─── Group assignment DTOs ────────────────────────────────────────────────────

export interface GroupCurriculumAssignmentDto {
  id: string
  groupId: string
  group: { id: string; name: string }
  curriculumId: string
  curriculum: {
    id: string
    educationForm: EducationForm
    admissionBasis: AdmissionBasis
    entryYear: number
  }
  versionId: string
  version: {
    id: string
    versionNumber: number
    approvalDate: string | null
    isPublished: boolean
  }
  effectiveFrom: string
  effectiveUntil: string | null
  isActive: boolean
  assignedBy: string | null
  reason: string | null
  createdAt: string
}

// ─── Working curriculum DTOs ──────────────────────────────────────────────────

export interface WorkingCurriculumSummaryDto {
  id: string
  versionId: string
  version: {
    id: string
    versionNumber: number
    isPublished: boolean
    curriculum: {
      id: string
      educationForm: EducationForm
      admissionBasis: AdmissionBasis
      entryYear: number
      program: {
        id: string
        name: string
        specialty: { code: string; name: string }
      }
    }
  }
  academicYear: string
  semesterNumbers: number[]
  isApproved: boolean
  approvedAt: string | null
  notes: string | null
  /**
   * true якщо розподіл годин не внесено (сума всіх погодинних полів = 0).
   * Обчислюється на backend; може бути відсутнє у старих відповідях.
   */
  isEmpty?: boolean
  /** Кількість активних нормативних призначень груп до версії цього плану. */
  activeGroupCount: number
  _count: { componentTerms: number }
  createdAt: string
  updatedAt: string
}

export interface WorkingCurriculumDetailDto extends WorkingCurriculumSummaryDto {
  componentTerms: WorkingComponentTermDto[]
  /** Групи з активним нормативним призначенням до цієї версії плану. */
  activeGroups: { id: string; group: { id: string; name: string }; effectiveFrom: string }[]
}

export interface WorkingComponentTermDto {
  id: string
  workingCurriculumId: string
  componentTermId: string
  componentTerm: {
    id: string
    semesterNumber: number
    ects: string
    hours: number
    controlForm: TermControlForm | null
    hasCourseWork: boolean
    hasCourseProject: boolean
    /** Не null — семестр доданий РНП, у затвердженому навчальному плані його немає. */
    addedByWorkingCurriculumId: string | null
    component: {
      id: string
      code: string | null
      name: string
      componentType: ComponentType
      practiceType: PracticeType | null
    }
  }
  lectureHours: number
  practicalHours: number
  labHours: number
  seminarHours: number
  independentHours: number
  consultationHours: number
  weeklyLectureHours: string | null
  weeklyPracticalHours: string | null
  /** null — викладач не призначений */
  teacherId: string | null
  teacher: { id: string; firstName: string; lastName: string; middleName: string | null } | null
  /** Формат семестрового екзамену (Наказ МОН №686, п.16). Лише для controlForm=EXAM. */
  examFormat: ExamFormat | null
  /** Кількість контрольних робіт: аудиторних (п.11) / самостійних (п.12) */
  controlWorksAuditoryCount: number
  controlWorksIndependentCount: number
  /** Тривалість практики в тижнях (Наказ МОН №686, п.17/18). Лише для componentType=PRACTICE. */
  practiceDurationWeeks: string | null
  /** Кількість членів комісії захисту дипломних робіт (Наказ МОН №686, п.20). */
  diplomaCommitteeSize: number
  // ── Відхилення РНП від навчального плану (null — як у плані) ────────────────
  ects: string | null
  controlForm: TermControlForm | null
  displayName: string | null
}

// ─── Filters ──────────────────────────────────────────────────────────────────

export interface CurriculumFilters {
  search: string
  educationForm: EducationForm | null
  admissionBasis: AdmissionBasis | null
  isActive: boolean | null
}

export const DEFAULT_CURRICULUM_FILTERS: CurriculumFilters = {
  search: '',
  educationForm: null,
  admissionBasis: null,
  isActive: null,
}

// ─── Display helpers ──────────────────────────────────────────────────────────

export const EDUCATION_FORM_LABELS: Record<EducationForm, string> = {
  FULL_TIME: 'Денна',
  PART_TIME: 'Заочна',
  DUAL: 'Дуальна',
  EVENING: 'Вечірня',
  DISTANCE: 'Дистанційна',
  NETWORK: 'Мережева',
}

export const ADMISSION_BASIS_LABELS: Record<AdmissionBasis, string> = {
  AFTER_9TH_GRADE: 'На основі 9 класів',
  AFTER_11TH_GRADE: 'На основі 11 класів',
  QUALIFIED_WORKER: 'На основі кваліфікованого робітника',
  JUNIOR_BACHELOR: 'На основі ФМБ / молодшого спеціаліста',
  HIGHER_EDUCATION: 'На основі вищої освіти',
}

export const ELECTIVE_CHOOSER_LABELS: Record<ElectiveChooser, string> = {
  STUDENT: 'Здобувач (вільний вибір)',
  INSTITUTION: 'Заклад освіти',
}

export const TERM_CONTROL_FORM_LABELS: Record<TermControlForm, string> = {
  EXAM: 'Екзамен',
  CREDIT: 'Залік',
  GRADED_CREDIT: 'Диференційований залік',
}

export const COMPONENT_KIND_LABELS: Record<CurriculumComponentKind, string> = {
  REGULAR: 'Звичайний ОК',
  PRACTICE: 'Практика',
  ATTESTATION: 'Атестація / ЗНО',
  ELECTIVE_GROUP: 'Вибіркова група',
}

export const COMPONENT_TYPE_LABELS: Record<ComponentType, string> = {
  DISCIPLINE: 'Дисципліна',
  PRACTICE: 'Практика',
  COURSE_WORK: 'Курсова робота',
  COURSE_PROJECT: 'Курсовий проект',
  DIPLOMA_PROJECT: 'Дипломне проектування',
  QUALIFICATION_WORK_DEFENSE: 'Захист кваліфікаційної роботи',
  QUALIFICATION_EXAM: 'Кваліфікаційний іспит',
  STATE_EXAM: 'Державний іспит',
}

export const SECTION_TYPE_LABELS: Record<CurriculumSectionType, string> = {
  // Профільна середня освіта
  SECONDARY_EDUCATION: 'Загальна середня освіта',
  BASIC_OPP: 'Базові компоненти ОПП',
  ELECTIVE_OPP: 'Вибірково-обов\'язкові компоненти ОПП',
  OPTIONAL_COURSES: 'Факультативні курси',
  // Фахова підготовка
  GENERAL_COMPETENCY: 'Загальні компетентності',
  PROFESSIONAL_COMPETENCY: 'Фахові компетентності',
  ELECTIVE: 'Вибіркова частина',
  PRACTICE: 'Практична підготовка',
  ATTESTATION: 'Атестація',
  CFP: 'ЦФП',
}

/** Section types that belong to the general secondary education block.
 *  Components in these sections do not carry ECTS credits. */
export const SECONDARY_EDUCATION_SECTION_TYPES = new Set<CurriculumSectionType>([
  'SECONDARY_EDUCATION',
  'BASIC_OPP',
  'ELECTIVE_OPP',
  'OPTIONAL_COURSES',
])

export function isSecondaryEducationSection(sectionType: CurriculumSectionType): boolean {
  return SECONDARY_EDUCATION_SECTION_TYPES.has(sectionType)
}

export const PRACTICE_TYPE_LABELS: Record<PracticeType, string> = {
  EDUCATIONAL: 'Навчальна',
  TECHNOLOGICAL: 'Технологічна',
  PRE_GRADUATION: 'Переддипломна',
}

/**
 * `specialty.code` — або академічний код («F3», «121»), або технічний
 * запасний код ЄДЕБО («EDEBO-2550»), який в UI не показуємо.
 */
export function formatSpecialtyCode(code: string): string {
  return code.startsWith('EDEBO-') ? '' : code
}

/** Опції вибору ОПП: код і назва спеціальності + ОПП, освітній рівень — у підрядку. */
export function toProgramOptions(programs: EducationalProgramDto[]): ComboboxOption[] {
  return programs
    .filter((p) => p.isActive)
    .map((p) => {
      const code = formatSpecialtyCode(p.specialty.code)
      const label = code
        ? `${code} ${p.specialty.name} (ОПП: ${p.name})`
        : `${p.specialty.name} (ОПП: ${p.name})`
      return { id: p.id, label, sublabel: p.qualificationLevel ?? undefined }
    })
}

export function formatDuration(months: number): string {
  const years = Math.floor(months / 12)
  const rem = months % 12
  if (rem === 0) return `${years} ${years === 1 ? 'рік' : 'роки'}`
  return `${years} ${years === 1 ? 'рік' : 'роки'} ${rem} міс.`
}

export { formatDate } from '@/lib/format'

export function getLatestActiveVersion(
  versions: CurriculumVersionSummaryDto[],
): CurriculumVersionSummaryDto | null {
  const published = versions.filter((v) => v.isPublished && !v.deprecatedAt)
  if (published.length === 0) return null
  return published.reduce((a, b) => (a.versionNumber > b.versionNumber ? a : b))
}

// ─── РНП: значення з урахуванням відхилень від навчального плану ─────────────
// РНП щороку уточнює план (Наказ МОН №510, п. 5.14): кредити, форма контролю й
// назва рядка РНП можуть відрізнятися від плану, а деяких семестрів у плані немає.

export function workingTermEcts(t: WorkingComponentTermDto): number {
  return parseFloat(t.ects ?? t.componentTerm.ects)
}

export function workingTermControlForm(t: WorkingComponentTermDto): TermControlForm | null {
  return t.controlForm ?? t.componentTerm.controlForm
}

export function workingTermName(t: WorkingComponentTermDto): string {
  return t.displayName ?? t.componentTerm.component.name
}

export function isAddedByWorkingCurriculum(t: WorkingComponentTermDto): boolean {
  return t.componentTerm.addedByWorkingCurriculumId !== null
}
