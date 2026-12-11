import { ChevronDown, ChevronsUpDown, ChevronUp } from 'lucide-react'

import type { SortState } from '@/types/table'

interface SortIconProps<TColumn extends string> {
  column: TColumn
  sort: SortState<TColumn>
  /** Показувати приглушену подвійну стрілку на несортованих колонках. */
  showIdle?: boolean
}

/** Індикатор напряму сортування в заголовку колонки таблиці. */
export function SortIcon<TColumn extends string>({
  column,
  sort,
  showIdle = false,
}: SortIconProps<TColumn>) {
  if (sort.column !== column) {
    if (!showIdle) return null
    return (
      <ChevronsUpDown
        size={14}
        strokeWidth={1.5}
        className="ml-1 inline shrink-0 align-[-3px] text-muted-foreground/60"
      />
    )
  }
  const Icon = sort.direction === 'asc' ? ChevronUp : ChevronDown
  return showIdle ? (
    <Icon size={14} strokeWidth={1.5} className="ml-1 inline shrink-0 align-[-3px]" />
  ) : (
    <Icon size={14} className="inline ml-1" />
  )
}
