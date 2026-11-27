import type { AttendanceStatus, JournalGridCellDto } from '../types'

/** Значення клітинки зведеного журналу після редагування. */
export interface GridCellValue {
  status: AttendanceStatus
  grade: number | null
  madeUp: boolean
}

export type ParseResult = { ok: true; value: GridCellValue } | { ok: false; error: string }

/**
 * Розбір введеного в клітинку тексту (як у паперовому журналі):
 *   «5», «11»       — оцінка (студент присутній; запізнення зберігається);
 *   «н»             — відсутній;
 *   «нп»            — відсутній з поважної причини;
 *   «з»             — запізнився (можна з оцінкою: «з5»);
 *   «+» або порожньо — присутній без оцінки;
 *   суфікс «в»      — пропуск відпрацьовано: «нв», «нпв».
 * Якщо забули перемкнути розкладку — латиниця на тих самих клавішах ЙЦУКЕН теж
 * приймається (y → н, g → п, p → з, d → в, f → а).
 */
export function parseCellInput(
  raw: string,
  gradeMax: number,
  previous: JournalGridCellDto | null,
): ParseResult {
  const text = normalize(raw)

  if (text === '' || text === '+') {
    return { ok: true, value: { status: 'PRESENT', grade: null, madeUp: false } }
  }

  const absence = text.match(/^(нп|н)(в?)$/)
  if (absence) {
    return {
      ok: true,
      value: {
        status: absence[1] === 'нп' ? 'EXCUSED' : 'ABSENT',
        grade: null,
        madeUp: absence[2] === 'в',
      },
    }
  }

  const late = text.match(/^з(\d{0,2})$/)
  if (late) {
    const grade = late[1] === '' ? null : Number(late[1])
    if (grade !== null && !validGrade(grade, gradeMax)) return gradeError(gradeMax)
    return { ok: true, value: { status: 'LATE', grade, madeUp: false } }
  }

  if (/^\d{1,2}$/.test(text)) {
    const grade = Number(text)
    if (!validGrade(grade, gradeMax)) return gradeError(gradeMax)
    const status: AttendanceStatus = previous?.status === 'LATE' ? 'LATE' : 'PRESENT'
    return { ok: true, value: { status, grade, madeUp: false } }
  }

  return { ok: false, error: 'Введіть оцінку, «н», «нп», «з» або «+»' }
}

/** Текст клітинки для редагування (обернений до parseCellInput). */
export function cellToInput(cell: GridCellValue | JournalGridCellDto | null): string {
  if (!cell || cell.status === null) return ''
  const grade = cell.grade !== null ? String(cell.grade) : ''
  switch (cell.status) {
    case 'ABSENT':
      return cell.madeUp ? 'нв' : 'н'
    case 'EXCUSED':
      return cell.madeUp ? 'нпв' : 'нп'
    case 'LATE':
      return `з${grade}`
    case 'PRESENT':
      return grade
  }
}

/** Позначка клітинки для показу в таблиці. */
export function cellMark(cell: GridCellValue | JournalGridCellDto | null): string {
  if (!cell || cell.status === null) return ''
  if (cell.grade !== null) return String(cell.grade)
  switch (cell.status) {
    case 'ABSENT':
      return 'н'
    case 'EXCUSED':
      return 'нп'
    case 'LATE':
      return 'з'
    case 'PRESENT':
      return ''
  }
}

export function sameCell(
  a: GridCellValue,
  b: JournalGridCellDto | null,
): boolean {
  return (
    b !== null &&
    a.status === b.status &&
    a.grade === b.grade &&
    a.madeUp === b.madeUp
  )
}

const LATIN_TO_CYRILLIC: Record<string, string> = { y: 'н', g: 'п', p: 'з', d: 'в', f: 'а' }

function normalize(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[ygpdf]/g, (ch) => LATIN_TO_CYRILLIC[ch] ?? ch)
}

function validGrade(n: number, max: number): boolean {
  return Number.isInteger(n) && n >= 1 && n <= max
}

function gradeError(max: number): ParseResult {
  return { ok: false, error: `Оцінка з цієї дисципліни — від 1 до ${max}` }
}

// ─── Тематичні оцінки / проміжні атестації ───────────────────────────────────

export interface ThematicValue {
  value: number | null
  notAttested: boolean
}

export type ThematicParseResult =
  | { ok: true; value: ThematicValue }
  | { ok: false; error: string }

/**
 * Розбір клітинки атестації: число в межах шкали атестації (ОПП 2–5, ЗСО 1–12),
 * «на» / «н/а» — не атестований, порожньо — очистити.
 */
export function parseThematicInput(raw: string, min: number, max: number): ThematicParseResult {
  const text = normalize(raw).replace('/', '')
  if (text === '') return { ok: true, value: { value: null, notAttested: false } }
  if (text === 'на') return { ok: true, value: { value: null, notAttested: true } }
  if (/^\d{1,2}$/.test(text)) {
    const n = Number(text)
    if (n >= min && n <= max) return { ok: true, value: { value: n, notAttested: false } }
    return { ok: false, error: `Оцінка атестації з цієї дисципліни — від ${min} до ${max}` }
  }
  return { ok: false, error: 'Введіть оцінку атестації або «н/а»' }
}

export function thematicMark(v: ThematicValue | null): string {
  if (!v) return ''
  if (v.notAttested) return 'н/а'
  return v.value !== null ? String(v.value) : ''
}

export function sameThematic(a: ThematicValue, b: ThematicValue): boolean {
  return a.value === b.value && a.notAttested === b.notAttested
}
