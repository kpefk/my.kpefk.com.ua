// ─── Спільні академічні енуми (дзеркало Prisma-схеми бекенду) ─────────────────
//
// Енуми, які однаково повертають кілька модулів бекенду (оцінки, журнал,
// навчальні плани, перезарахування, мобільність, розклад, аудиторії).
// Фічі реекспортують їх зі своїх `types/index.ts` — тож імпорти виду
// `@/features/grades/types` працюють як раніше, а визначення одне.

/** Prisma `NationalGrade` — оцінка за національною шкалою. */
export type NationalGrade =
  | 'EXCELLENT'
  | 'GOOD'
  | 'SATISFACTORY'
  | 'UNSATISFACTORY'
  | 'PASSED'
  | 'NOT_PASSED'

/** Prisma `GradeScale` — шкала поточного оцінювання. */
export type GradeScale = 'TWELVE_POINT' | 'FIVE_POINT'

/** Prisma `TermControlForm` — форма семестрового контролю. */
export type TermControlForm = 'EXAM' | 'CREDIT' | 'GRADED_CREDIT'

/** Prisma `PracticeType` — вид практики. */
export type PracticeType = 'EDUCATIONAL' | 'TECHNOLOGICAL' | 'PRE_GRADUATION'

/** Prisma `RecognitionStatus` — статус перезарахування / академічної мобільності. */
export type RecognitionStatus = 'DRAFT' | 'CONFIRMED'

export const RECOGNITION_STATUS_LABELS: Record<RecognitionStatus, string> = {
  DRAFT: 'Чернетка',
  CONFIRMED: 'Підтверджено',
}

/** Prisma `ClassroomType` — тип аудиторії. */
export type ClassroomType =
  | 'LECTURE'
  | 'PRACTICE'
  | 'LAB'
  | 'COMPUTER'
  | 'SPORTS'
  | 'OTHER'

export const CLASSROOM_TYPE_LABELS: Record<ClassroomType, string> = {
  LECTURE: 'Лекційна',
  PRACTICE: 'Практична',
  LAB: 'Лабораторна',
  COMPUTER: "Комп'ютерний клас",
  SPORTS: 'Спортивна зала',
  OTHER: 'Універсальна',
}
