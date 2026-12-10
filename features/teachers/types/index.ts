export interface TeacherDto {
  id: string
  /** Адреса публічного профілю /teachers/<slug> (транслітерація ПІБ). */
  slug: string | null
  userId: string | null
  // Особисті поля бекенд віддає лише керівництву (HEAD_OF_DEPARTMENT,
  // DEPUTY_DIRECTOR, DIRECTOR, ADMINISTRATOR); для інших ролей їх немає.
  personId?: number
  staffId: number

  // Personal
  lastName: string
  firstName: string
  middleName: string | null
  birthday?: string | null
  countryName?: string | null
  personSexName?: string | null

  // Position
  isActive: boolean
  positionName: string | null
  positionPluralityName: string | null
  positionPlace: string | null

  // Faculty
  universityFacultyId: number | null
  universityFacultyFullName: string | null
  universityFacultyShortName: string | null

  // Chair
  universityFacultyChairId: number | null
  universityFacultyChairFullName: string | null
  universityFacultyChairShortName: string | null

  // Qualification
  profession: string | null
  rang: string | null
  dignityNames: string | null
  skillName: string | null

  // Experience
  stageTypeName: string | null
  stage: number | null
  startDate: string | null

  // Work dates
  dateRecruit: string | null
  dateFire: string | null

  // Other
  coursesInfo: string | null
  createdAt: string
  modifyDate: string | null
}

export interface QualificationUpgradeDto {
  id: string
  source: 'EDEBO_PARSED' | 'MANUAL'
  rawText: string | null
  courseName: string
  organizationName: string | null
  startDate: string
  endDate: string
  hours: number
  certificateNumber: string | null
  /** Вид документа: сертифікат, свідоцтво… */
  documentType: string | null
  /** Кредити ЄКТС; Prisma Decimal приходить рядком («1.5») */
  ectsCredits: string | number | null
  /** Коли ручний запис дописано в CoursesInfo ЄДЕБО; після цього — лише читання */
  edboPushedAt: string | null
  /** Посилання на сертифікат/курс, додане в профілі (дані ЄДЕБО не змінює). */
  url: string | null
  createdAt: string
}

/** Ручний запис ПК — в порядку відомостей; дата видачі — YYYY-MM-DD. */
export interface QualificationUpgradePayload {
  organizationName: string
  documentType: string
  certificateNumber: string | null
  courseName: string
  issueDate: string
  hours: number
  ectsCredits: number | null
}

export const QUALIFICATION_DOCUMENT_TYPES = [
  'Сертифікат',
  'Свідоцтво',
  'Посвідчення',
  'Довідка',
  'Диплом',
] as const

/** 1 ЄКТС = 30 год (постанова КМУ № 800) — підказка для автозаповнення. */
export const HOURS_PER_ECTS_CREDIT = 30

/** 1 кредит · 2 кредити · 5 кредитів · 1,5 кредиту */
export function creditsWord(credits: number): string {
  if (!Number.isInteger(credits)) return 'кредиту'
  const mod10 = credits % 10
  const mod100 = credits % 100
  if (mod10 === 1 && mod100 !== 11) return 'кредит'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'кредити'
  return 'кредитів'
}

export function parseCredits(value: string | number | null): number | null {
  if (value === null) return null
  const n = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(n) && n > 0 ? n : null
}

/** «45 год./1,5 кредиту (ЄКТС)» */
export function formatUpgradeVolume(u: QualificationUpgradeDto): string {
  const credits = parseCredits(u.ectsCredits)
  if (credits === null) return `${u.hours} год.`
  const num = String(Math.round(credits * 100) / 100).replace('.', ',')
  return `${u.hours} год./${num} ${creditsWord(credits)} (ЄКТС)`
}

/** Дата видачі — день без часу (північ UTC), тож форматуємо в UTC. */
export function formatUpgradeDate(date: string): string {
  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(date))
}

/** «Сертифікат №AIAFEC3-7406» */
export function formatUpgradeDocument(u: QualificationUpgradeDto): string | null {
  const parts = [
    u.documentType?.trim() || null,
    u.certificateNumber?.trim() ? `№${u.certificateNumber.trim()}` : null,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(' ') : null
}

/** Тема в «», без подвоєння лапок, якщо вони вже є в назві. */
export function formatUpgradeTopic(courseName: string): string {
  return `«${courseName.trim().replace(/^[«"]+|[»"]+$/g, '')}»`
}

/**
 * Рядок як у відомостях (і як він дописується в ЄДЕБО):
 * заклад - документ - «тема» - дата · години/кредити.
 */
export function formatQualificationUpgrade(u: QualificationUpgradeDto): string {
  return [u.organizationName?.trim() || null, formatUpgradeDocument(u), formatUpgradeTopic(u.courseName)]
    .filter(Boolean)
    .concat(`${formatUpgradeDate(u.endDate)} · ${formatUpgradeVolume(u)}`)
    .join(' - ')
}

// ─── Attestation (атестація педпрацівників) ───────────────────────────────────

export type AttestationType = 'REGULAR' | 'EXTRAORDINARY'
export type AttestationStatus = 'NEVER' | 'OVERDUE' | 'DUE' | 'OK'

export interface TeacherAttestationDto {
  id: string
  teacherId: string
  attestationDate: string
  type: AttestationType
  resultCategory: string
  resultTitle: string | null
  correspondsToPosition: boolean
  orderNumber: string | null
  orderDate: string | null
  nextAttestationDate: string
  notes: string | null
  createdAt: string
}

export interface AttestationDueRowDto {
  teacher: {
    id: string
    fullName: string
    positionName: string | null
    skillName: string | null
    dignityNames: string | null
  }
  lastAttestationDate: string | null
  nextAttestationDate: string | null
  status: AttestationStatus
}

export interface CreateAttestationPayload {
  attestationDate: string
  type: AttestationType
  resultCategory: string
  resultTitle?: string
  correspondsToPosition?: boolean
  orderNumber?: string
  orderDate?: string
  nextAttestationDate?: string
  notes?: string
}

export const ATTESTATION_TYPE_LABELS: Record<AttestationType, string> = {
  REGULAR: 'Чергова',
  EXTRAORDINARY: 'Позачергова',
}

export const ATTESTATION_STATUS_LABELS: Record<AttestationStatus, string> = {
  NEVER: 'Не атестований',
  OVERDUE: 'Прострочено',
  DUE: 'Цього року',
  OK: 'Актуально',
}

/** Довідники для випадайок (можна ввести «Інше»). */
export const STANDARD_CATEGORIES: readonly string[] = [
  'Спеціаліст',
  'Спеціаліст другої категорії',
  'Спеціаліст першої категорії',
  'Спеціаліст вищої категорії',
]

export const STANDARD_TITLES: readonly string[] = [
  'Старший викладач',
  'Викладач-методист',
]

export interface TeacherFilters {
  search: string
  facultyId: number | null
  chairId: number | null
  isActive: boolean | null
}

export const DEFAULT_FILTERS: TeacherFilters = {
  search: '',
  facultyId: null,
  chairId: null,
  isActive: null,
}

export function getFullName(t: TeacherDto): string {
  return `${t.lastName} ${t.firstName} ${t.middleName ?? ''}`.trim()
}

export const formatDate = (date: string | null | undefined): string =>
  date
    ? new Intl.DateTimeFormat('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(date))
    : '—'

/** stage у ЄДЕБО — кількість повних років стажу. */
export function formatStage(years: number | null | undefined): string {
  if (years == null) return '—'
  return `${years} р.`
}

// ─── Профіль викладача (перенесено з kpefk.com.ua) ────────────────────────────

export type TeacherProfileSection =
  | 'PEDAGOGICAL_ACTIVITY'
  | 'PUBLICATION'
  | 'ACHIEVEMENT'
  | 'STUDENT_ACHIEVEMENT'
  | 'EDUCATIONAL_WORK'
  | 'ADDITIONAL_INFO'

/** Порядок і підписи розділів — як на сторінці викладача на сайті коледжу. */
export const TEACHER_PROFILE_SECTIONS: readonly {
  key: TeacherProfileSection
  title: string
  /** Чи має запис рік (для «Додаткової інформації» — ні). */
  withYear: boolean
  placeholder: string
}[] = [
  { key: 'PEDAGOGICAL_ACTIVITY', title: 'Педагогічна діяльність', withYear: true, placeholder: 'Викладач, спеціаліст першої категорії' },
  { key: 'PUBLICATION', title: 'Публікації', withYear: true, placeholder: 'Назва публікації, видання, сторінки' },
  { key: 'ACHIEVEMENT', title: 'Досягнення викладача', withYear: true, placeholder: 'Грамота ВСП «КПЕФК ЛНТУ»' },
  { key: 'STUDENT_ACHIEVEMENT', title: 'Досягнення здобувачів освіти', withYear: true, placeholder: 'Призери олімпіади…, ПІБ, місце' },
  { key: 'EDUCATIONAL_WORK', title: 'Виховна робота', withYear: true, placeholder: 'Відкритий виховний захід на тему…' },
  { key: 'ADDITIONAL_INFO', title: 'Додаткова інформація', withYear: false, placeholder: 'член циклової комісії з…' },
]

export interface TeacherProfileEntryDto {
  id: string
  year: number | null
  text: string
  /** Необов'язкове посилання (публікація, сертифікат): текст стає лінком. */
  url: string | null
}

export interface TeacherEducationDocumentDto {
  id: string
  edboDocumentId: number
  documentTypeName: string
  documentDateGet: string | null
  issuedBy: string | null
  yearEnd: number | null
  specialtyCode: string | null
  specialtyName: string | null
  qualificationName: string | null
  awardTypeName: string | null
  scienceDegree: string | null
  scienceSpeciality: string | null
  dissertationTopic: string | null
  academicTitle: string | null
}

export interface TeacherProfileDto {
  teacher: {
    id: string
    slug: string | null
    lastName: string
    firstName: string
    middleName: string | null
    isActive: boolean
    positionName: string | null
    chairName: string | null
    facultyName: string | null
    skillName: string | null
    dignityNames: string | null
    stage: number | null
    dateRecruit: string | null
  }
  photoUrl: string | null
  phone: string | null
  publicEmail: string | null
  socialLinks: string[]
  educationSyncedAt: string | null
  educationDocuments: TeacherEducationDocumentDto[]
  entries: Record<TeacherProfileSection, TeacherProfileEntryDto[]>
  components: { academicYear: string; items: { name: string; isMandatory: boolean }[] }
  qualificationUpgrades: QualificationUpgradeDto[]
  canEdit: boolean
}

export interface UpdateTeacherContactsPayload {
  phone: string | null
  publicEmail: string | null
  socialLinks: string[]
}

export interface ProfileEntryInput {
  year: number | null
  text: string
  url: string | null
}

/** Посилання на публічний профіль: slug, а до його призначення — UUID. */
export function teacherProfileHref(teacher: { id: string; slug?: string | null }): string {
  return `/teachers/${teacher.slug ?? teacher.id}`
}
