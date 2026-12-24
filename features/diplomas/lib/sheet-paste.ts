import type { DiplomaComponentType, DiplomaGrade, SheetRowInput } from '../types'

/** Що означає стовпець вставленої таблиці. */
export type ColumnRole = 'skip' | 'code' | 'nameUk' | 'nameEn' | 'ects' | 'grade'

export const COLUMN_ROLE_LABELS: Record<ColumnRole, string> = {
  skip: 'Не брати',
  code: 'Код',
  nameUk: 'Назва',
  nameEn: 'Назва англ.',
  ects: 'Кредити',
  grade: 'Оцінка',
}

// ─── Буфер обміну → таблиця ───────────────────────────────────────────────────

function clean(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** Текст клітинки: абзаци Word без пробілу між ними злиплися б в одне слово. */
function cellText(cell: Element): string {
  const copy = cell.cloneNode(true) as Element
  copy.querySelectorAll('p, br, div, li').forEach((el) => el.after(' '))
  return clean(copy.textContent ?? '')
}

/** Рядки таблиці з буфера: HTML (Word, Excel, Google Docs) або текст із табуляцією. */
export function readTable(html: string, text: string): string[][] {
  if (/<table/i.test(html)) {
    // DOMParser не виконує скриптів і не вставляє вміст у сторінку.
    const doc = new DOMParser().parseFromString(html, 'text/html')
    const rows = [...doc.querySelectorAll('tr')].map((tr) => [...tr.cells].map(cellText))
    return square(rows)
  }
  const lines = text.split(/\r?\n/).filter((line) => line.trim())
  const separator = lines.some((l) => l.includes('\t')) ? '\t' : / {2,}|;/
  return square(lines.map((line) => line.split(separator).map(clean)))
}

function square(rows: string[][]): string[][] {
  const filled = rows.filter((row) => row.some(Boolean))
  const width = Math.max(0, ...filled.map((row) => row.length))
  return filled.map((row) => Array.from({ length: width }, (_, i) => row[i] ?? ''))
}

// ─── Розпізнавання значень ────────────────────────────────────────────────────

/** null — оцінку не розпізнано: краще порожня клітинка, ніж вигадана оцінка. */
export function parseGrade(raw: string): DiplomaGrade | null {
  const text = raw.toLowerCase().trim()
  if (/незадов|не\s*зарах|not passed|fail/.test(text)) return null
  if (/відм|excellent/.test(text)) return 'EXCELLENT'
  if (/добр|good/.test(text)) return 'GOOD'
  if (/задов|satisf/.test(text)) return 'SATISFACTORY'
  if (/зарах|^зар\.?$|^з$|^\+$|passed/.test(text)) return 'PASSED'
  if (text === '5') return 'EXCELLENT'
  if (text === '4') return 'GOOD'
  if (text === '3') return 'SATISFACTORY'
  return null
}

export function parseEcts(raw: string): number | null {
  const match = /^\d+(?:[.,]\d+)?/.exec(raw.trim())
  return match ? Math.round(Number(match[0].replace(',', '.')) * 10) / 10 : null
}

export function guessType(code: string | null, nameUk: string): DiplomaComponentType {
  if (/курсов/i.test(nameUk)) return 'COURSE_WORK'
  if (/практик[аи](?!\p{L})/iu.test(nameUk)) return 'PRACTICE'
  if (
    /кваліфікаційн|атестаці|єдкі|дипломн\p{L}* (робот|про[єе]кт)|державн\p{L}* (іспит|екзамен)/iu.test(
      nameUk,
    )
  ) {
    return 'ATTESTATION'
  }
  return /^в/i.test(code ?? '') ? 'ELECTIVE' : 'REGULAR'
}

// ─── Призначення стовпців ─────────────────────────────────────────────────────

const CODE = /^\p{Lu}{1,4}\.?\s*\d+(?:\.\d+)*(?:\s*\/.*)?$/u
const NUMBER = /^\d+(?:[.,]\d+)?$/

function headerRole(text: string): ColumnRole | null {
  if (/кредит|єктс|ects/i.test(text)) return 'ects'
  if (/оцін|grade/i.test(text)) return 'grade'
  if (/код|шифр/i.test(text)) return 'code'
  if (/англ/i.test(text)) return 'nameEn'
  if (/назв|дисциплін|компонент|предмет/i.test(text)) return 'nameUk'
  return null
}

/** Рядок заголовків — той, де впізнано щонайменше два стовпці. */
function headerIndex(table: string[][]): number {
  return table.findIndex(
    (row, i) =>
      i < 5 &&
      !row.some((cell) => parseGrade(cell)) &&
      new Set(row.map(headerRole).filter(Boolean)).size >= 2,
  )
}

function share(values: string[], test: (value: string) => boolean): number {
  return values.length === 0 ? 0 : values.filter(test).length / values.length
}

/**
 * Здогад за заголовком і вмістом; людина бачить його над таблицею й може
 * виправити, тож неоднозначне лишаємо «не брати».
 */
export function guessColumns(table: string[][]): ColumnRole[] {
  const header = headerIndex(table)
  const headerRow = table[header] ?? []
  const body = table.slice(header + 1)
  const columns = (table[0] ?? []).map((_, i) => {
    const values = body.map((row) => row[i] ?? '').filter(Boolean)
    const numbers = values.filter((v) => NUMBER.test(v)).map((v) => Number(v.replace(',', '.')))
    return {
      i,
      header: headerRole(headerRow[i] ?? ''),
      isCode: share(values, (v) => CODE.test(v)) > 0.5,
      gradeShare: share(values, (v) => parseGrade(v) !== null),
      hasGradeWords: share(values, (v) => /\p{L}/u.test(v) && parseGrade(v) !== null) > 0.4,
      isNumeric: values.length > 0 && numbers.length / values.length > 0.6,
      isSerial: numbers.length > 2 && numbers.every((n, k) => k === 0 || n - (numbers[k - 1] ?? n) === 1),
      isWholeGrades: numbers.length > 0 && numbers.every((n) => [3, 4, 5].includes(n)),
      isLarge: share(values, (v) => Number(v.replace(',', '.')) > 60) > 0.5,
      isLatin: share(values, (v) => /[a-z]{3}/i.test(v) && !/[а-яіїєґ]/i.test(v)) > 0.6,
      length: values.reduce((sum, v) => sum + v.length, 0) / Math.max(1, values.length),
    }
  })
  type Column = (typeof columns)[number]
  const roles: ColumnRole[] = columns.map(() => 'skip')
  const free = (test: (c: Column) => boolean) =>
    columns.filter((c) => roles[c.i] === 'skip' && test(c))
  const take = (role: ColumnRole, column: Column | undefined) => {
    if (column) roles[column.i] = role
  }
  const best = (list: Column[], value: (c: Column) => number) =>
    [...list].sort((a, b) => value(b) - value(a))[0]

  take('code', free((c) => c.header === 'code')[0] ?? free((c) => c.isCode)[0])
  take(
    'grade',
    best(
      free((c) => (c.header === 'grade' && c.gradeShare > 0.3) || c.hasGradeWords),
      (c) => c.gradeShare,
    ),
  )
  take('nameEn', free((c) => c.header === 'nameEn' || (c.isLatin && c.length > 6))[0])
  take(
    'nameUk',
    free((c) => c.header === 'nameUk' && !c.isNumeric)[0] ??
      best(
        free((c) => !c.isNumeric && c.length > 4),
        (c) => c.length,
      ),
  )

  const numeric = () => free((c) => c.isNumeric && !c.isSerial && !c.isLarge && c.header === null)
  const ectsByHeader = free((c) => c.header === 'ects')[0]
  if (!roles.includes('grade')) {
    // «4 | 5»: кредити стоять перед оцінкою. Єдиний стовпець — оцінка, лише
    // якщо в ньому самі 3, 4, 5.
    const candidates = numeric().filter((c) => c.isWholeGrades)
    if (ectsByHeader || numeric().length > 1 || candidates.length === numeric().length) {
      take('grade', candidates.at(-1))
    }
  }
  take('ects', ectsByHeader ?? numeric()[0])
  return roles
}

// ─── Таблиця → рядки відомості ────────────────────────────────────────────────

const TOTAL = /^(загальна кількість|всього|усього|разом|total)/i
const SECTION = /цикл|компоненти|блок|розділ|дисципліни/i
const BILINGUAL = /^(.*[а-яіїєґ].*?)\s*\/\s*([a-z][^а-яіїєґ]*)$/i

export interface PasteResult {
  rows: SheetRowInput[]
  /** Тексти оцінок, яких система не впізнала. */
  unknownGrades: string[]
}

export function rowsFrom(table: string[][], roles: readonly ColumnRole[]): PasteResult {
  const rows: SheetRowInput[] = []
  const unknownGrades: string[] = []
  const at = (row: string[], role: ColumnRole): string => row[roles.indexOf(role)] ?? ''
  const hasValues = roles.includes('ects') || roles.includes('grade')

  for (const row of table.slice(headerIndex(table) + 1)) {
    const name = at(row, 'nameUk')
    if (!/\p{L}/u.test(name) || TOTAL.test(row.find(Boolean) ?? '')) continue
    const ects = parseEcts(at(row, 'ects'))
    const gradeText = at(row, 'grade')
    const code = at(row, 'code').replace(/\/.*$/, '').trim() || null
    if (hasValues && !code && ects === null && !gradeText && SECTION.test(name)) continue

    const grade = parseGrade(gradeText)
    if (gradeText && !grade) unknownGrades.push(gradeText)
    const both = BILINGUAL.exec(name)
    const nameUk = (both?.[1] ?? name).replace(/\s*\/$/, '')
    rows.push({
      code,
      nameUk,
      nameEn: at(row, 'nameEn') || both?.[2] || null,
      ects,
      type: guessType(code, nameUk),
      controlForm: null,
      grade,
    })
  }
  return { rows, unknownGrades }
}

// ─── Злиття ───────────────────────────────────────────────────────────────────

function nameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/['’ʼ`‘]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Додає рядки до наявних. Компонент із тією самою назвою не дублюється:
 * порожні в новому рядку значення не затирають уже внесених.
 */
export function mergeRows<T extends SheetRowInput>(
  current: readonly T[],
  incoming: readonly SheetRowInput[],
  create: (row: SheetRowInput) => T,
): T[] {
  const result = [...current]
  const used = new Set<number>()
  for (const row of incoming) {
    const index = result.findIndex(
      (r, i) => i < current.length && !used.has(i) && nameKey(r.nameUk) === nameKey(row.nameUk),
    )
    const old = result[index]
    if (!old) {
      result.push(create(row))
      continue
    }
    used.add(index)
    result[index] = {
      ...old,
      code: row.code ?? old.code,
      nameEn: old.nameEn || row.nameEn,
      ects: row.ects ?? old.ects,
      controlForm: old.controlForm ?? row.controlForm,
      grade: row.grade ?? old.grade,
    }
  }
  return result
}
