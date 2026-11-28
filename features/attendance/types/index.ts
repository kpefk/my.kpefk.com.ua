// ─── Attendance DTOs (mirror backend src/attendance/dto/attendance.dto.ts) ────

import type { LessonType } from '@/features/schedule/types'

/** EXCUSED — відсутній з поважної причини («нп»), Положення про оцінювання п.3.7. */
export type AttendanceStatus = 'ABSENT' | 'PRESENT' | 'LATE' | 'EXCUSED'

/** Група на практиці в обрану дату — заняття в ці дні/пари не проводяться. */
export interface PracticeNoticeDto {
  groupId: string
  groupName: string
  practiceName: string
  mode: 'FULL_TIME' | 'WEEKDAYS' | 'PARTIAL_DAY'
  dateFrom: string
  dateTo: string
  /** Для практики на частину дня — пари практики; інакше null (увесь день). */
  slotFrom: number | null
  slotTo: number | null
}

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
  /** Пропуск відпрацьовано. */
  madeUp: boolean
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
  /** Максимальна поточна оцінка за шкалою дисципліни (ОПП — 5, ЗСО — 12). */
  gradeMax: number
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
  /** Не передано — сервер залишає як було. */
  madeUp?: boolean
}

export interface SaveRecordsPayload {
  records: AttendanceRecordInput[]
}

// ─── Display constants ────────────────────────────────────────────────────────

export const ATTENDANCE_STATUS_LABELS: Record<AttendanceStatus, string> = {
  ABSENT: 'Відсутній',
  PRESENT: 'Присутній',
  LATE: 'Запізнився',
  EXCUSED: 'Відсутній з поважної причини',
}

/** Журнальна позначка статусу — як у паперовому журналі («н» — відсутній). */
export const ATTENDANCE_STATUS_MARK: Record<AttendanceStatus, string> = {
  PRESENT: 'п',
  LATE: 'з',
  EXCUSED: 'нп',
  ABSENT: 'н',
}

/** Тон обраного сегмента: приглушені семантичні кольори (зелений / бурштиновий / червоний). */
export const ATTENDANCE_STATUS_COLOR: Record<AttendanceStatus, string> = {
  PRESENT:
    'data-[state=checked]:bg-emerald-600/10 data-[state=checked]:text-emerald-700 dark:data-[state=checked]:bg-emerald-400/15 dark:data-[state=checked]:text-emerald-300',
  LATE:
    'data-[state=checked]:bg-amber-500/15 data-[state=checked]:text-amber-800 dark:data-[state=checked]:bg-amber-400/15 dark:data-[state=checked]:text-amber-300',
  EXCUSED:
    'data-[state=checked]:bg-sky-600/10 data-[state=checked]:text-sky-700 dark:data-[state=checked]:bg-sky-400/15 dark:data-[state=checked]:text-sky-300',
  ABSENT:
    'data-[state=checked]:bg-red-600/10 data-[state=checked]:text-red-700 dark:data-[state=checked]:bg-red-400/15 dark:data-[state=checked]:text-red-300',
}

export const ATTENDANCE_STATUS_ORDER: AttendanceStatus[] = ['PRESENT', 'LATE', 'EXCUSED', 'ABSENT']

// ─── Attendance Summary DTOs (mirror backend dto/attendance-summary.dto.ts) ──

export interface AttendanceSummaryStudentDto {
  studentId: string
  fullName: string
  totalLessons: number
  attended: number
  late: number
  absent: number
  /** Відсутній з поважної причини. */
  excused: number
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
  /** Відсутній з поважної причини. */
  excused: number
  attendancePercent: number
  averageGrade: number | null
}

export interface StudentSemesterSummaryDto {
  studentId: string
  fullName: string
  disciplines: StudentDisciplineSummaryDto[]
}

// ─── Journal grid DTOs (mirror backend dto/journal-grid.dto.ts) ──────────────

export type GradeScale = 'TWELVE_POINT' | 'FIVE_POINT'

/** Звідки користувач має доступ до журналу дисципліни групи. */
export type JournalGridAccess = 'TEACHER' | 'CURATOR' | 'DEPARTMENT' | 'FULL'

export interface JournalGridOptionDto {
  groupId: string
  groupName: string
  componentTermId: string
  subjectName: string
  componentCode: string | null
  academicYear: string
  semesterNumber: number
  sessionCount: number
  /** Користувач веде хоча б одне заняття цієї дисципліни в групі. */
  isOwn: boolean
}

export interface JournalGridColumnDto {
  sessionId: string
  date: string
  slotNumber: number
  subgroupNumber: number
  lessonType: LessonType
  topic: string | null
  teacherId: string
  teacherName: string
  canEdit: boolean
}

export interface JournalGridCellDto {
  /** null — відмітки ще немає. */
  status: AttendanceStatus | null
  grade: number | null
  comment: string | null
  madeUp: boolean
}

export interface JournalGridStudentStatsDto {
  lessons: number
  present: number
  late: number
  absent: number
  excused: number
  madeUp: number
  gradesCount: number
  averageGrade: number | null
}

/** Колонка тематичної оцінки / проміжної атестації. */
export interface JournalGridThematicColumnDto {
  columnId: string
  title: string
  /** Колонка стоїть після занять з датою ≤ date. */
  date: string
  canEdit: boolean
  canManage: boolean
}

export interface JournalGridThematicSuggestionDto {
  value: number | null
  notAttested: boolean
  gradesCount: number
  unexcusedAbsences: number
  /** Менше двох поточних оцінок — потрібен контрольний зріз. */
  insufficient: boolean
}

export interface JournalGridThematicCellDto {
  value: number | null
  notAttested: boolean
  comment: string | null
  suggestion: JournalGridThematicSuggestionDto
}

// ─── Підсумкові колонки: відомості семестрового контролю ─────────────────────

export type SheetMode = 'EXAM' | 'CREDIT' | 'GRADED'
export type GradeSheetKind = 'REGULAR' | 'RETAKE' | 'COMMISSION'
export type GradeSheetStatus = 'OPEN' | 'CLOSED'
export type GradeSheetOutcome = 'GRADED' | 'ABSENT' | 'ABSENT_EXCUSED'
export type JournalNationalGrade =
  | 'EXCELLENT'
  | 'GOOD'
  | 'SATISFACTORY'
  | 'UNSATISFACTORY'
  | 'PASSED'
  | 'NOT_PASSED'

export interface JournalGridSheetDto {
  /** null — основна відомість ще не створена (з'явиться з першою оцінкою). */
  id: string | null
  kind: GradeSheetKind
  status: GradeSheetStatus
  number: string | null
  controlDate: string | null
  closedAt: string | null
  reopenReason: string | null
  canEdit: boolean
  canClose: boolean
  canReopen: boolean
}

export interface JournalGridFinalsDto {
  mode: SheetMode
  controlForm: 'EXAM' | 'CREDIT' | 'GRADED_CREDIT'
  finalMin: number
  finalMax: number
  passMark: number
  sheets: JournalGridSheetDto[]
  nextKind: GradeSheetKind | null
  nextDebtors: number
  showAnnual: boolean
  canEditAnnual: boolean
}

export interface JournalGridEntryDto {
  admitted: boolean
  outcome: GradeSheetOutcome | null
  finalGrade: number | null
  nationalGrade: JournalNationalGrade | null
}

export interface JournalGridStudentFinalDto {
  currentGrade: number | null
  currentSuggestion: { value: number | null; incomplete: boolean }
  admissionSuggestion: boolean
  finalSuggestion: { finalGrade: number | null; nationalGrade: JournalNationalGrade | null }
  /** Вирівняно з finals.sheets; null — студента немає у відомості. */
  entries: (JournalGridEntryDto | null)[]
  result: {
    finalGrade: number | null
    nationalGrade: JournalNationalGrade
    attempt: number
    isAdjusted: boolean
    origin: 'REGULAR' | 'RECOGNIZED' | 'MOBILITY'
    fromJournal: boolean
  } | null
  recognized: boolean
  annual: { value: number | null; suggestion: number | null } | null
}

export interface JournalGridStudentDto {
  studentId: string
  fullName: string
  subgroupNumber: number
  /** Вирівняно з columns; null — студент не належить до підгрупи заняття. */
  cells: (JournalGridCellDto | null)[]
  /** Вирівняно з thematicColumns. */
  thematic: JournalGridThematicCellDto[]
  final: JournalGridStudentFinalDto
  stats: JournalGridStudentStatsDto
}

export interface JournalGridDto {
  groupId: string
  groupName: string
  componentTermId: string
  subjectName: string
  componentCode: string | null
  academicYear: string
  semesterNumber: number
  gradeScale: GradeScale
  gradeMax: number
  /** Шкала атестацій: ЗСО 1..12, ОПП 2..5. */
  thematicMin: number
  thematicMax: number
  access: JournalGridAccess
  canManageColumns: boolean
  columns: JournalGridColumnDto[]
  thematicColumns: JournalGridThematicColumnDto[]
  finals: JournalGridFinalsDto
  students: JournalGridStudentDto[]
}

export interface JournalGridKey {
  groupId: string
  componentTermId: string
  academicYear: string
  semesterNumber: number
}

export interface GridCellUpdate extends AttendanceRecordInput {
  sessionId: string
}

export interface ThematicGradeUpdate {
  columnId: string
  studentId: string
  value: number | null
  notAttested: boolean
}

/** Поле не передано — не змінюється; null — очистити. */
export interface FinalsUpdate {
  kind: GradeSheetKind
  studentId: string
  currentGrade?: number | null
  admitted?: boolean
  outcome?: GradeSheetOutcome | null
  finalGrade?: number | null
  nationalGrade?: JournalNationalGrade | null
}

export interface AnnualUpdate {
  studentId: string
  value: number | null
}

export interface SaveGridCellsPayload {
  cells?: GridCellUpdate[]
  thematic?: ThematicGradeUpdate[]
  key?: JournalGridKey
  finals?: FinalsUpdate[]
  annual?: AnnualUpdate[]
}

export interface CreateGradeSheetPayload extends JournalGridKey {
  kind: GradeSheetKind
}

export interface UpdateGradeSheetPayload {
  number?: string | null
  controlDate?: string | null
}

export const SHEET_KIND_SHORT: Record<GradeSheetKind, string> = {
  REGULAR: 'Основна',
  RETAKE: 'Перескл.',
  COMMISSION: 'Комісія',
}

export const SHEET_KIND_LABEL: Record<GradeSheetKind, string> = {
  REGULAR: 'Основна відомість',
  RETAKE: 'Відомість перескладання',
  COMMISSION: 'Комісійна відомість',
}

export interface CreateJournalColumnPayload extends JournalGridKey {
  title: string
  date: string
}

export interface UpdateJournalColumnPayload {
  title?: string
  date?: string
}

export interface JournalColumnDto {
  id: string
  title: string
  date: string
}

// ─── Мої оцінки (студент) — mirror backend dto/my-journal.dto.ts ─────────────

export interface MyJournalLessonDto {
  date: string
  lessonType: LessonType
  topic: string | null
  status: AttendanceStatus | null
  grade: number | null
  madeUp: boolean
}

export interface MyJournalThematicDto {
  title: string
  date: string
  value: number | null
  notAttested: boolean
}

export interface MyJournalSheetDto {
  kind: GradeSheetKind
  admitted: boolean
  outcome: GradeSheetOutcome | null
  finalGrade: number | null
  nationalGrade: JournalNationalGrade | null
  controlDate: string | null
}

export interface MyJournalDisciplineDto {
  componentTermId: string
  subjectName: string
  componentCode: string | null
  semesterNumber: number
  gradeScale: GradeScale
  controlForm: 'EXAM' | 'CREDIT' | 'GRADED_CREDIT' | null
  lessons: MyJournalLessonDto[]
  thematic: MyJournalThematicDto[]
  stats: {
    lessons: number
    present: number
    late: number
    absent: number
    excused: number
    madeUp: number
    averageGrade: number | null
  }
  currentGrade: number | null
  sheets: MyJournalSheetDto[]
  result: {
    finalGrade: number | null
    nationalGrade: JournalNationalGrade
    attempt: number
    isAdjusted: boolean
  } | null
}

export interface MyJournalDto {
  academicYear: string
  groupName: string | null
  semesters: number[]
  disciplines: MyJournalDisciplineDto[]
}
