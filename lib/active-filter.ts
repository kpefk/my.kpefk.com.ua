/** Значення селекта «статус» у фільтрах списків: усі / активні / неактивні. */
export type ActiveFilterValue = 'all' | 'active' | 'inactive'

/** `isActive` фільтра → значення селекта. */
export function toActiveFilterValue(isActive: boolean | null | undefined): ActiveFilterValue {
  if (isActive === true) return 'active'
  if (isActive === false) return 'inactive'
  return 'all'
}

/** Значення селекта → `isActive` фільтра (`null` — без обмеження). */
export function fromActiveFilterValue(value: string): boolean | null {
  if (value === 'active') return true
  if (value === 'inactive') return false
  return null
}
