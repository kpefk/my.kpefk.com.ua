import type {
  GradeSheetOutcome,
  JournalGridEntryDto,
  JournalNationalGrade,
  SheetMode,
} from '../types'

/**
 * Введення в підсумкові колонки журналу (як у паперовій відомості).
 *
 * Результат контролю (екзамен / диф. залік / семестрова):
 *   «4», «11» — оцінка;  «ня» — не з'явився;  «нпя» / «няп» — не з'явився з поважної;
 *   «нд» — не допущений;  порожньо — очистити.
 * Залік: «з», «+», «зар» — зараховано;  «нз», «-» — не зараховано; плюс «ня», «нд».
 * Допуск: «+», «д» — допущений;  «-», «нд» — не допущений.
 * Латиниця на клавішах ЙЦУКЕН приймається (y→н, p→з, l→д, z→я, g→п).
 */

export interface EntryValue {
  admitted: boolean
  outcome: GradeSheetOutcome | null
  finalGrade: number | null
  nationalGrade: JournalNationalGrade | null
}

export type Parsed<T> = { ok: true; value: T } | { ok: false; error: string }

const LATIN: Record<string, string> = { y: 'н', p: 'з', l: 'д', z: 'я', g: 'п', f: 'а', h: 'р' }

function normalize(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/[yplzgfh]/g, (ch) => LATIN[ch] ?? ch)
}

export function parseResultInput(
  raw: string,
  mode: SheetMode,
  min: number,
  max: number,
): Parsed<EntryValue> {
  const t = normalize(raw)
  const none: EntryValue = { admitted: true, outcome: null, finalGrade: null, nationalGrade: null }
  if (t === '') return { ok: true, value: none }
  if (t === 'нд') return { ok: true, value: { ...none, admitted: false } }
  if (t === 'ня') return { ok: true, value: { ...none, outcome: 'ABSENT' } }
  if (t === 'нпя' || t === 'няп') return { ok: true, value: { ...none, outcome: 'ABSENT_EXCUSED' } }

  if (mode === 'CREDIT') {
    if (t === 'з' || t === '+' || t === 'зар')
      return { ok: true, value: { ...none, outcome: 'GRADED', nationalGrade: 'PASSED' } }
    if (t === 'нз' || t === '-' || t === 'незар')
      return { ok: true, value: { ...none, outcome: 'GRADED', nationalGrade: 'NOT_PASSED' } }
    return { ok: false, error: 'Залік: «з» — зараховано, «нз» — не зараховано, «ня», «нд»' }
  }

  if (/^\d{1,2}$/.test(t)) {
    const n = Number(t)
    if (n < min || n > max) return { ok: false, error: `Оцінка — від ${min} до ${max}` }
    return { ok: true, value: { ...none, outcome: 'GRADED', finalGrade: n } }
  }
  return { ok: false, error: 'Введіть оцінку, «ня», «нпя» або «нд»' }
}

export function parseAdmissionInput(raw: string): Parsed<boolean> {
  const t = normalize(raw)
  if (t === '' || t === '+' || t === 'д') return { ok: true, value: true }
  if (t === '-' || t === 'нд') return { ok: true, value: false }
  return { ok: false, error: 'Допуск: «+» — допущений, «нд» — не допущений' }
}

export function parseGradeInput(raw: string, min: number, max: number): Parsed<number | null> {
  const t = normalize(raw)
  if (t === '') return { ok: true, value: null }
  if (/^\d{1,2}$/.test(t)) {
    const n = Number(t)
    if (n >= min && n <= max) return { ok: true, value: n }
  }
  return { ok: false, error: `Оцінка — від ${min} до ${max}` }
}

const NATIONAL_SHORT: Record<JournalNationalGrade, string> = {
  EXCELLENT: 'відм.',
  GOOD: 'добре',
  SATISFACTORY: 'задов.',
  UNSATISFACTORY: 'незад.',
  PASSED: 'зар.',
  NOT_PASSED: 'незар.',
}

/** Позначка результату у клітинці. */
export function resultMark(e: EntryValue | JournalGridEntryDto | null): string {
  if (!e) return ''
  if (!e.admitted) return 'н/д'
  if (e.outcome === 'ABSENT') return 'н/я'
  if (e.outcome === 'ABSENT_EXCUSED') return 'н/я п'
  if (e.outcome !== 'GRADED') return ''
  if (e.finalGrade !== null) return String(e.finalGrade)
  return e.nationalGrade ? NATIONAL_SHORT[e.nationalGrade] : ''
}

/** Текст для редагування (обернений до parseResultInput). */
export function resultToInput(e: EntryValue | JournalGridEntryDto | null): string {
  if (!e) return ''
  if (!e.admitted) return 'нд'
  if (e.outcome === 'ABSENT') return 'ня'
  if (e.outcome === 'ABSENT_EXCUSED') return 'нпя'
  if (e.outcome !== 'GRADED') return ''
  if (e.finalGrade !== null) return String(e.finalGrade)
  if (e.nationalGrade === 'PASSED') return 'з'
  if (e.nationalGrade === 'NOT_PASSED') return 'нз'
  return ''
}

export function nationalShort(g: JournalNationalGrade): string {
  return NATIONAL_SHORT[g]
}

/** Чи результат незадовільний / заборгованість. */
export function isFailing(e: EntryValue | JournalGridEntryDto | null, passMark: number): boolean {
  if (!e) return false
  if (!e.admitted) return true
  if (e.outcome === 'ABSENT' || e.outcome === 'ABSENT_EXCUSED') return true
  if (e.nationalGrade === 'NOT_PASSED' || e.nationalGrade === 'UNSATISFACTORY') return true
  return e.finalGrade !== null && e.finalGrade < passMark
}
