// Відповідає backend src/google-classroom/dto/google-classroom.dto.ts

export type GoogleClassroomCourseState = 'ACTIVE' | 'ARCHIVED'

export interface ClassroomTeacherDto {
  id: string
  name: string
}

export interface ClassroomCourseStateDto {
  id: string
  name: string
  state: GoogleClassroomCourseState
  alternateLink: string | null
  lastSyncedAt: string | null
  lastSyncError: string | null
  skippedStudents: number
}

export interface ClassroomCourseRowDto {
  key: string
  groupId: string
  groupName: string
  componentId: string
  componentCode: string | null
  subjectName: string
  academicYear: string
  subgroupNumber: number
  semesterNumbers: number[]
  owner: ClassroomTeacherDto | null
  teachers: ClassroomTeacherDto[]
  /** Курс відповідає чинному (підтвердженому) навантаженню. */
  planned: boolean
  canManage: boolean
  /** Чому курс не можна створити (null — можна). */
  blocker: string | null
  course: ClassroomCourseStateDto | null
}

export interface ClassroomCoursesDto {
  rows: ClassroomCourseRowDto[]
  /** Зміни в Classroom дозволені лише в production. */
  writesAllowed: boolean
  canManageAny: boolean
}

export interface ClassroomCoursesQuery {
  academicYear: string
  groupId?: string
  componentTermId?: string
}

export type CreateCourseOutcome = 'CREATED' | 'EXISTS' | 'ERROR'

export interface CreateCourseResultDto {
  key: string
  outcome: CreateCourseOutcome
  courseId: string | null
  message: string | null
}

export interface ArchiveCoursesResultDto {
  archived: number
  failed: Array<{ courseId: string; message: string }>
}

// ─── Імпорт оцінок (фаза 2) ───────────────────────────────────────────────────

export interface ClassroomCourseWorkDto {
  id: string
  title: string
  /** null — завдання без балів (імпортувати нічого). */
  maxPoints: number | null
  dueDate: string | null
  createdAt: string | null
  alternateLink: string | null
}

export interface ClassroomLessonDto {
  id: string
  /** YYYY-MM-DD */
  date: string
  slotNumber: number
  lessonType: string
  subgroupNumber: number
  topic: string | null
  editable: boolean
}

export type GradeImportIssue = 'NOT_GRADED' | 'NOT_IN_JOURNAL' | 'NO_RECORD'

export interface GradeImportRowDto {
  studentId: string | null
  studentName: string
  email: string | null
  points: number | null
  currentGrade: number | null
  status: 'ABSENT' | 'PRESENT' | 'LATE' | 'EXCUSED' | null
  suggestedGrade: number | null
  conflict: boolean
  issue: GradeImportIssue | null
}

export interface GradeImportPreviewDto {
  courseWork: ClassroomCourseWorkDto
  lesson: ClassroomLessonDto
  gradeMax: number
  rows: GradeImportRowDto[]
}

export interface GradeImportPayload {
  courseWorkId: string
  sessionId: string
  grades: Array<{ studentId: string; grade: number }>
}
