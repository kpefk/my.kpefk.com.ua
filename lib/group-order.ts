/**
 * Порядок академічних груп у списках — як у конструкторі розкладу:
 * спочатку за курсом (1 курс першим), далі за назвою з натуральним порівнянням чисел.
 *
 * У системі співіснують два формати назв (дзеркало backend `src/groups/group-name.ts`):
 *   — новий:  `КН-11`, `ГМ-11` — перша цифра після дефіса це курс;
 *   — старий: `275-Д`, `219`   — перша цифра це курс.
 *
 * Сортування лише за назвою ставило нові назви 1 курсу в кінець, після «452»,
 * бо літери йдуть після цифр.
 */

/** `ГМ-11` — літерний префікс, далі курс і решта номера. */
const NEW_FORMAT = /^\D+-(\d)\d*$/u

/** `119-Д`, `219` — курс, решта номера, опційний суфікс форми навчання. */
const LEGACY_FORMAT = /^(\d)\d+(?:-[ДЗ])?$/u

/** Курс із назви групи або `null`, якщо назва не підходить під жоден формат. */
export function parseGroupCourse(name: string): number | null {
  const trimmed = name.trim()
  const match = NEW_FORMAT.exec(trimmed) ?? LEGACY_FORMAT.exec(trimmed)
  return match ? Number(match[1]) : null
}

export interface GroupOrderKey {
  name: string
  /** Курс з ЄДЕБО. Якщо не відомий — визначається з назви. */
  course?: number | null
}

function effectiveCourse({ name, course }: GroupOrderKey): number {
  return course ?? parseGroupCourse(name) ?? Number.MAX_SAFE_INTEGER
}

/** Компаратор для `Array.prototype.sort`. Групи без курсу — в кінці. */
export function compareGroups(a: GroupOrderKey, b: GroupOrderKey): number {
  return (
    effectiveCourse(a) - effectiveCourse(b) ||
    a.name.localeCompare(b.name, 'uk', { numeric: true })
  )
}

/**
 * Повертає новий масив груп у порядку конструктора розкладу.
 *
 * @param key — як дістати назву (і за наявності курс) з елемента;
 *              за замовчуванням використовуються поля `name` / `course`.
 */
export function sortGroups<T>(
  groups: readonly T[],
  key: (group: T) => GroupOrderKey = (group) => group as unknown as GroupOrderKey,
): T[] {
  return groups
    .map((group) => ({ group, key: key(group) }))
    .sort((a, b) => compareGroups(a.key, b.key))
    .map(({ group }) => group)
}
