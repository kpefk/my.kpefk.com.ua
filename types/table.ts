import type { SortOrder } from './api'

/** Стан клієнтського сортування таблиці: колонка (або без сортування) і напрям. */
export interface SortState<TColumn extends string> {
  column: TColumn | null
  direction: SortOrder
}
