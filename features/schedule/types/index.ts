import type { EducationForm } from '@/features/academic-plans/types'
// ─── Schedule DTOs (mirror of backend src/schedule/dto/schedule.dto.ts) ───────

import {
  CLASSROOM_TYPE_LABELS,
  type ClassroomType,
  type PracticeType,
} from '@/types/academic'

export { CLASSROOM_TYPE_LABELS }
export type { ClassroomType, PracticeType }

export type WeekParity = 'ODD' | 'EVEN' | 'EVERY'
export type ScheduleStatus = 'DRAFT' | 'PUBLISHED'
export type LessonType =
  | 'LECTURE'
  | 'PRACTICE'
  | 'LAB'
  | 'SEMINAR'
  | 'CONSULTATION'
  | 'SPRS'

export type SubstitutionType =
  | 'CANCELLED'
  | 'TEACHER_CHANGE'
  | 'ROOM_CHANGE'
  | 'MOVED'

export interface ScheduleTeacherRef {
  id: string
  lastName: string
  firstName: string
  middleName: string | null
  shortName: string
}

export interface ScheduleClassroomRef {
  id: string
  number: string
  name: string
}

export interface ScheduleSubstitutionDto {
  id: string
  entryId: string
  date: string
  type: SubstitutionType
  newDayOfWeek: number | null
  newSlotNumber: number | null
  replacementTeacher: ScheduleTeacherRef | null
  replacementClassroom: ScheduleClassroomRef | null
  reason: string | null
  createdAt: string
}

export interface ScheduleEntryDto {
  id: string
  /** 1 = Пн ... 5 = Пт, 6 = Сб (додатковий день із прив'язкою до дат). */
  dayOfWeek: number
  slotNumber: number
  weekParity: WeekParity
  /** Лише субота: перша субота дії, `YYYY-MM-DD`; для Пн–Пт — null. */
  dateFrom: string | null
  /** Лише субота: остання субота включно; null — до кінця графіку. */
  dateTo: string | null
  lessonType: LessonType
  subgroupNumber: number | null
  curriculumComponentTermId: string
  componentCode: string | null
  subjectName: string
  teacher: ScheduleTeacherRef | null
  classroom: ScheduleClassroomRef | null
  onlineUrl: string | null
  /** Закріплене диспетчером — перегенерація його не чіпає. */
  isLocked: boolean
  substitutions: ScheduleSubstitutionDto[]
  conflicts: string[]
  /**
   * Чи є серед конфліктів такий, що блокує публікацію (зайнятий викладач
   * або аудиторія). Решта конфліктів — лише попередження.
   */
  hasBlockingConflict: boolean
  createdAt: string
  updatedAt: string
}

// ─── Прогрес і пул нерозставлених пар (Фаза 5) ────────────────────────────────

export interface ScheduleProgressItemDto {
  curriculumComponentTermId: string
  componentCode: string | null
  subjectName: string
  lessonType: LessonType
  subgroupCount: number
  requiredPairs: number
  placedPairs: number
  remainingPairs: number
  defaultTeacher: ScheduleTeacherRef | null
}

export interface ScheduleProgressDto {
  hasWorkingCurriculum: boolean
  totalRequiredPairs: number
  totalPlacedPairs: number
  totalRemainingPairs: number
  items: ScheduleProgressItemDto[]
}

export type PlacementBlockerKind =
  | 'GROUP_BUSY'
  | 'TEACHER_BUSY'
  | 'CLASSROOM_BUSY'
  | 'DAILY_LIMIT'

export interface PlacementOptionDto {
  dayOfWeek: number
  slotNumber: number
  available: boolean
  blockers: { kind: PlacementBlockerKind; message: string }[]
}

export interface PlacementOptionsDto {
  weekParity: WeekParity
  maxSlotNumber: number
  options: PlacementOptionDto[]
}

/** Що саме тягне диспетчер: пару з пулу або наявне заняття сітки. */
export type DragPayload =
  | { source: 'pool'; item: ScheduleProgressItemDto }
  | { source: 'grid'; entry: ScheduleEntryDto }

// ─── Денна сітка всіх груп і очищення (Фаза 7) ────────────────────────────────

export interface DayScheduleGroupDto {
  groupId: string
  groupName: string
  scheduleId: string
  status: ScheduleStatus
  /** Наскрізний семестр групи (3, 4, 5…). */
  planSemesterNumber: number
  shift: number
  entries: ScheduleEntryDto[]
}

export interface DayScheduleDto {
  academicYear: string
  term: number
  dayOfWeek: number
  weekParity: WeekParity
  maxSlotNumber: number
  /** Чи є в сітці групи різних змін — тоді єдиний час колонки показувати не можна. */
  mixedShifts: boolean
  groups: DayScheduleGroupDto[]
}

export type ClearScheduleMode = 'ALL' | 'KEEP_LOCKED'

export interface ClearSchedulePayload {
  mode: ClearScheduleMode
}

/** Тиждень-джерело копіювання; протилежний тиждень стає його копією. */
export type CopyWeekSource = 'ODD' | 'EVEN'

export interface CopyWeekResultDto {
  schedule: ScheduleDto
  copiedCount: number
  replacedCount: number
}

export interface ClearScheduleResultDto {
  schedule: ScheduleDto
  deletedCount: number
  keptLockedCount: number
}

export type BlockingConflictKind = 'TEACHER_BUSY' | 'CLASSROOM_BUSY'

/** Конфлікт, що не дає опублікувати розклад (тіло помилки 400). */
export interface BlockingConflictDto {
  entryId: string
  dayOfWeek: number
  slotNumber: number
  weekParity: WeekParity
  subjectName: string
  lessonType: LessonType
  subgroupNumber: number | null
  kind: BlockingConflictKind
  message: string
}

/** Дістає blockingConflicts із тіла помилки публікації; [] якщо їх там немає. */
export function readBlockingConflicts(details: unknown): BlockingConflictDto[] {
  if (typeof details !== 'object' || details === null) return []
  const raw = (details as { blockingConflicts?: unknown }).blockingConflicts
  return Array.isArray(raw) ? (raw as BlockingConflictDto[]) : []
}

/** Розклад, не затверджений під час масової публікації. */
export interface PublishManySkippedDto {
  scheduleId: string
  groupName: string
  blockingConflicts: BlockingConflictDto[]
}

/** Одна автоматична заміна аудиторії. */
export interface RoomReassignmentDto {
  entryId: string
  groupName: string
  subjectName: string
  dayOfWeek: number
  slotNumber: number
  fromRoom: string
  /** null — вільної аудиторії не знайшлося. */
  toRoom: string | null
  /** Пара отримала кабінет, завідувач якого — її викладач. */
  ownRoom: boolean
}

/** Відповідь POST /schedule/auto-assign-rooms. */
export interface AutoAssignRoomsResultDto {
  reassigned: number
  ownRoom: number
  unresolved: number
  changes: RoomReassignmentDto[]
}

/** Відповідь POST /schedule/publish-many. */
export interface PublishManyResultDto {
  published: number
  alreadyPublished: number
  skipped: PublishManySkippedDto[]
}

/** Запис у перегляді за викладачем/аудиторією (з прив'язкою до групи). */
export interface CrossScheduleEntryDto extends ScheduleEntryDto {
  groupId: string
  groupName: string
}

/** Період дії розкладу — з якого по яке число діє тижнева сітка. */
export interface SchedulePeriodDto {
  /** Перший день дії, `YYYY-MM-DD`. Його тиждень — перший (непарний). */
  validFrom: string
  /** Останній день дії включно, `YYYY-MM-DD`. */
  validTo: string
  /** Скільки календарних тижнів охоплює період. */
  weeks: number
  /** Тижнів теоретичного навчання за графіком навчального процесу (типово 16). */
  teachingWeeks: number
  /** true — задано диспетчером; false — розраховано автоматично. */
  isCustom: boolean
}

export interface ScheduleDto {
  id: string
  groupId: string
  groupName: string
  workingCurriculumId: string
  academicYear: string
  /** Семестр навчального року: 1 = осінній, 2 = весняний. */
  semesterNumber: number
  /** Наскрізний семестр групи (3, 4, 5…). */
  planSemesterNumber: number
  status: ScheduleStatus
  generatedAt: string | null
  /** Зміна навчання групи: 1 = ранкова, 2 = післяобідня. */
  shift: number
  homeroomDayOfWeek: number | null
  /** Коли зроблено знімок для «Скасувати генерацію»; null — відкат недоступний. */
  undoAvailableAt: string | null
  period: SchedulePeriodDto
  entries: ScheduleEntryDto[]
}

export interface UndoGenerationResultDto {
  schedule: ScheduleDto
  restoredEntries: number
  warnings: string[]
}

export interface ScheduleSettingsDto {
  maxPairsFullTime: number
  maxPairsPartTime: number | null
  homeroomCountsToLimit: boolean
}

export interface ScheduleResponseDto {
  hasWorkingCurriculum: boolean
  workingCurriculumId: string | null
  schedule: ScheduleDto | null
  warnings: string[]
}

export interface GenerateScheduleResultDto {
  schedule: ScheduleDto
  warnings: string[]
}

export interface GenerateAllGroupResultDto {
  groupId: string
  groupName: string
  /** Наскрізний семестр групи (3, 4, 5…); 0 — РНП без цього семестру. */
  planSemesterNumber: number
  entries: number
  warnings: string[]
}

export interface GenerateAllResultDto {
  academicYear: string
  /** Позиція семестру в навчальному році: 1 = осінній, 2 = весняний. */
  term: number
  groupsProcessed: number
  totalEntries: number
  results: GenerateAllGroupResultDto[]
}

export interface EligibleGroupDto {
  groupId: string
  groupName: string
  hasWorkingCurriculum: boolean
  workingCurriculumId: string | null
  /** Наскрізні семестри РНП групи на рік (3, 4…). */
  planSemesterNumbers: number[]
  /** Зміна навчання групи: 1 = ранкова, 2 = післяобідня. */
  shift: number
  /** Форма навчання; заочній (PART_TIME) розклад складають на період сесії. */
  educationForm: EducationForm
  /** Курс (паралель): з ЄДЕБО, за відсутності — з назви групи. */
  course: number | null
}

export interface AvailableLessonOptionDto {
  lessonType: LessonType
  defaultTeacher: ScheduleTeacherRef | null
}

export interface AvailableSubjectDto {
  curriculumComponentTermId: string
  componentCode: string | null
  componentName: string
  /** Наскрізний семестр (3, 4, 5…). */
  planSemesterNumber: number
  subgroupCount: number
  lessonOptions: AvailableLessonOptionDto[]
}

// ─── Request payloads ─────────────────────────────────────────────────────────

export interface GenerateSchedulePayload {
  groupId: string
  academicYear: string
  semesterNumber: number
}

export interface GenerateAllPayload {
  academicYear: string
  semesterNumber: number
  /** Явний список груп. Не можна поєднувати з `courses`. */
  groupIds?: string[]
  /** Курси (паралелі). Не можна поєднувати з `groupIds`. */
  courses?: number[]
}

export interface CreateEntryPayload {
  groupId: string
  academicYear: string
  semesterNumber: number
  dayOfWeek: number
  slotNumber: number
  weekParity: WeekParity
  lessonType: LessonType
  subgroupNumber?: number | null
  curriculumComponentTermId: string
  teacherId?: string | null
  classroomId?: string | null
  onlineUrl?: string | null
  /** Лише субота: `YYYY-MM-DD`. */
  dateFrom?: string | null
  /** Лише субота: остання субота; null — до кінця графіку. */
  dateTo?: string | null
}

export interface SwapEntriesPayload {
  entryAId: string
  entryBId: string
}

export interface UpdateEntryPayload {
  dayOfWeek?: number
  slotNumber?: number
  weekParity?: WeekParity
  lessonType?: LessonType
  subgroupNumber?: number | null
  teacherId?: string | null
  classroomId?: string | null
  onlineUrl?: string | null
  dateFrom?: string | null
  dateTo?: string | null
}

export interface UpdateScheduleSettingsPayload {
  maxPairsFullTime?: number
  maxPairsPartTime?: number | null
  homeroomCountsToLimit?: boolean
}

export interface SetHomeroomPayload {
  groupId: string
  academicYear: string
  semesterNumber: number
  dayOfWeek: number | null
}

export interface SetSchedulePeriodPayload {
  groupId: string
  academicYear: string
  semesterNumber: number
  /** `YYYY-MM-DD`; null разом із validTo — повернути типовий період. */
  validFrom: string | null
  validTo: string | null
}

export interface CopySchedulePayload {
  fromScheduleId: string
  toGroupId: string
  toAcademicYear: string
  toSemesterNumber: number
  overwrite?: boolean
}

export interface MassReplacePayload {
  entryIds: string[]
  teacherId?: string | null
  classroomId?: string | null
}

/** Закріпити/зняти закріплення занять. Одне заняття = масив із одного id. */
export interface SetEntryLockPayload {
  entryIds: string[]
  isLocked: boolean
}

export interface CreateSubstitutionPayload {
  entryId: string
  date: string
  type: SubstitutionType
  newDayOfWeek?: number | null
  newSlotNumber?: number | null
  replacementTeacherId?: string | null
  replacementClassroomId?: string | null
  reason?: string | null
}

// ─── Display constants (mirror backend schedule.constants.ts) ─────────────────

export interface BellTime {
  slot: number
  start: string
  end: string
}

export const BELL_TIMES: BellTime[] = [
  { slot: 1, start: '08:30', end: '09:50' },
  { slot: 2, start: '10:00', end: '11:20' },
  { slot: 3, start: '11:50', end: '13:10' },
  { slot: 4, start: '13:20', end: '14:40' },
]

/** Дзвінки 2-ї зміни — починаються після завершення 1-ї. */
export const BELL_TIMES_SHIFT_2: BellTime[] = [
  { slot: 1, start: '14:50', end: '16:10' },
  { slot: 2, start: '16:20', end: '17:40' },
  { slot: 3, start: '18:10', end: '19:30' },
  { slot: 4, start: '19:40', end: '21:00' },
]

/** Виховна година 2-ї зміни. */
export const HOMEROOM_BELL_SHIFT_2: BellTime = {
  slot: 5,
  start: '21:10',
  end: '21:50',
}

/** Розклад дзвінків для зміни (усе, крім 2, вважається 1-ю). */
export function bellsForShift(shift: number): BellTime[] {
  return shift === 2 ? BELL_TIMES_SHIFT_2 : BELL_TIMES
}

/** Виховна година для зміни. */
export function homeroomBellForShift(shift: number): BellTime {
  return shift === 2 ? HOMEROOM_BELL_SHIFT_2 : HOMEROOM_BELL
}

/** Виховна година (5-й слот, раз на тиждень). */
export const HOMEROOM_BELL: BellTime = { slot: 5, start: '14:50', end: '15:30' }

export const WORKING_DAYS: { day: number; short: string; long: string }[] = [
  { day: 1, short: 'Пн', long: 'Понеділок' },
  { day: 2, short: 'Вт', long: 'Вівторок' },
  { day: 3, short: 'Ср', long: 'Середа' },
  { day: 4, short: 'Чт', long: 'Четвер' },
  { day: 5, short: 'Пт', long: "П'ятниця" },
]

/** Субота — додатковий день: пари прив'язані до конкретних дат, не до парності. */
export const SATURDAY = 6

export const SATURDAY_DAY = { day: SATURDAY, short: 'Сб', long: 'Субота' }

/** Усі дні сітки: Пн–Пт + субота. */
export const SCHEDULE_DAYS: { day: number; short: string; long: string }[] = [
  ...WORKING_DAYS,
  SATURDAY_DAY,
]

/** Назва дня за номером (1–6). */
export function dayLabel(day: number, form: 'short' | 'long' = 'long'): string {
  return SCHEDULE_DAYS.find((d) => d.day === day)?.[form] ?? ''
}

export const LESSON_TYPE_LABELS: Record<LessonType, string> = {
  LECTURE: 'Лекція',
  PRACTICE: 'Практична',
  LAB: 'Лабораторна',
  SEMINAR: 'Семінар',
  CONSULTATION: 'Консультація',
  SPRS: 'СПРС',
}

/** Кольори бейджа типу заняття (узгоджено з components/schedule/ScheduleClient.tsx). */
export const LESSON_TYPE_COLOR: Record<LessonType, string> = {
  LECTURE: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
  PRACTICE: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
  LAB: 'bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400',
  SEMINAR: 'bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400',
  CONSULTATION: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-400',
  SPRS: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300',
}

export const WEEK_PARITY_LABELS: Record<WeekParity, string> = {
  EVERY: 'Щотижня',
  ODD: 'Чисельник (непарний)',
  EVEN: 'Знаменник (парний)',
}

export const SUBSTITUTION_TYPE_LABELS: Record<SubstitutionType, string> = {
  CANCELLED: 'Скасовано',
  TEACHER_CHANGE: 'Заміна викладача',
  ROOM_CHANGE: 'Заміна аудиторії',
  MOVED: 'Перенесено',
}

/** Чи видиме заняття на тижні обраної парності. */
const PAIRS_FORMAT = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 2 })

/**
 * Пари 2-тижневого циклу для показу. Суботні пари рахуються за фактичною
 * кількістю субот, тож норма й залишок бувають дробовими: «36,75».
 */
export function formatPairs(value: number): string {
  return PAIRS_FORMAT.format(value)
}

/** Чи діє заняття в дату `YYYY-MM-DD` (Пн–Пт без меж — завжди). */
export function isActiveOnDate(
  entry: Pick<ScheduleEntryDto, 'dateFrom' | 'dateTo'>,
  date: string,
): boolean {
  if (entry.dateFrom && date < entry.dateFrom) return false
  if (entry.dateTo && date > entry.dateTo) return false
  return true
}

/** «лише 14.11», «з 14.11 до кінця», «14.11–19.12» — для суботньої пари. */
export function describeSaturdayRange(
  entry: Pick<ScheduleEntryDto, 'dateFrom' | 'dateTo'>,
): string {
  if (!entry.dateFrom) return ''
  const fmt = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`
  if (!entry.dateTo) return `з ${fmt(entry.dateFrom)} до кінця`
  if (entry.dateTo === entry.dateFrom) return `лише ${fmt(entry.dateFrom)}`
  return `${fmt(entry.dateFrom)}–${fmt(entry.dateTo)}`
}

export function isVisibleOnParity(
  entryParity: WeekParity,
  viewParity: 'ODD' | 'EVEN',
): boolean {
  return entryParity === 'EVERY' || entryParity === viewParity
}

// ─── Практика (періоди за наказом; пари в ці дні не проводяться) ───────────────

/** Як практика співвідноситься з парами групи (наказ МОН № 510, п. 2.3). */
export type PracticeScheduleMode = 'FULL_TIME' | 'WEEKDAYS' | 'PARTIAL_DAY'

export const PRACTICE_MODE_LABELS: Record<PracticeScheduleMode, string> = {
  FULL_TIME: 'Суцільно',
  WEEKDAYS: 'Обрані дні тижня',
  PARTIAL_DAY: 'Частина дня',
}

export const PRACTICE_TYPE_LABELS: Record<PracticeType, string> = {
  EDUCATIONAL: 'Навчальна',
  TECHNOLOGICAL: 'Виробнича',
  PRE_GRADUATION: 'Переддипломна',
}

export interface PracticePeriodDto {
  id: string
  groupId: string
  groupName: string
  academicYear: string
  /** Наскрізний семестр (3, 4, 5…). */
  planSemesterNumber: number
  curriculumComponentTermId: string
  componentCode: string | null
  practiceName: string
  practiceType: PracticeType | null
  durationWeeks: number | null
  dateFrom: string
  dateTo: string
  mode: PracticeScheduleMode
  daysOfWeek: number[]
  slotFrom: number | null
  slotTo: number | null
  orderNumber: string | null
  orderDate: string | null
  notes: string | null
  warnings: string[]
}

export interface PracticeOptionDto {
  curriculumComponentTermId: string
  componentCode: string | null
  practiceName: string
  practiceType: PracticeType | null
  /** Наскрізний семестр (3, 4, 5…). */
  planSemesterNumber: number
  durationWeeks: number | null
}

export interface PracticeOptionsDto {
  workingCurriculumId: string | null
  practices: PracticeOptionDto[]
  siblingGroups: { groupId: string; groupName: string }[]
}

export interface PracticePeriodFields {
  curriculumComponentTermId: string
  dateFrom: string
  dateTo: string
  mode: PracticeScheduleMode
  daysOfWeek: number[]
  slotFrom: number | null
  slotTo: number | null
  orderNumber: string | null
  orderDate: string | null
  notes: string | null
}

export interface CreatePracticePeriodsPayload extends PracticePeriodFields {
  academicYear: string
  groupIds: string[]
}

type PracticeWindow = Pick<
  PracticePeriodDto,
  'dateFrom' | 'dateTo' | 'mode' | 'daysOfWeek' | 'slotFrom' | 'slotTo'
>

/** ISO-день тижня дати `YYYY-MM-DD`: 1 = Пн … 7 = Нд. */
function isoWeekdayOf(date: string): number {
  const wd = new Date(`${date}T00:00:00Z`).getUTCDay()
  return wd === 0 ? 7 : wd
}

/**
 * Чи забирає практика дату (і пару). `slot = null` — день загалом: для
 * «частини дня» він зайнятий, якщо входить в обрані дні. Дзеркало
 * `practiceBlocks` бекенду (src/schedule/schedule-practice.ts).
 */
export function practiceBlocks(practice: PracticeWindow, date: string, slot: number | null): boolean {
  if (date < practice.dateFrom || date > practice.dateTo) return false
  const weekday = isoWeekdayOf(date)
  if (practice.mode === 'FULL_TIME') return weekday <= 6
  if (!practice.daysOfWeek.includes(weekday)) return false
  if (practice.mode === 'WEEKDAYS' || slot === null) return true
  return slot >= (practice.slotFrom ?? 1) && slot <= (practice.slotTo ?? Number.MAX_SAFE_INTEGER)
}

export function findPractice<T extends PracticeWindow>(
  periods: readonly T[],
  date: string,
  slot: number | null,
): T | undefined {
  return periods.find((p) => practiceBlocks(p, date, slot))
}

const PRACTICE_DAY_SHORT = ['', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']

/** «02.11–27.11 · суцільно» / «… · ср» / «… · ср, пари 3–4». */
export function describePractice(p: PracticePeriodDto): string {
  const fmt = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`
  const range = `${fmt(p.dateFrom)}–${fmt(p.dateTo)}`
  const days = p.daysOfWeek.map((d) => PRACTICE_DAY_SHORT[d]).join(', ')
  if (p.mode === 'FULL_TIME') return `${range} · суцільно`
  if (p.mode === 'WEEKDAYS') return `${range} · ${days}`
  return `${range} · ${days}, пари ${p.slotFrom}–${p.slotTo}`
}
