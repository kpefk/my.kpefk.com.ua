import { useCallback, useState } from 'react'

import type { SortState } from '@/types/table'

/**
 * Клієнтське сортування таблиці: клік по тій самій колонці перемикає напрям,
 * по іншій — сортує її за зростанням.
 */
export function useTableSort<TColumn extends string>(
  initial: SortState<TColumn>,
): [SortState<TColumn>, (column: TColumn) => void] {
  const [sort, setSort] = useState<SortState<TColumn>>(initial)
  const toggle = useCallback((column: TColumn) => {
    setSort((prev) =>
      prev.column === column
        ? { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { column, direction: 'asc' },
    )
  }, [])
  return [sort, toggle]
}
