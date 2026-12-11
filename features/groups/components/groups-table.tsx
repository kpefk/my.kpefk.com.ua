'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'

import { EmptyState } from '@/components/common/empty-state'
import { StatusMark } from '@/components/common/status-mark'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { compareGroups } from '@/lib/group-order'
import { cn } from '@/lib/utils'

import { getGroupCuratorName, isGroupArchived, type GroupDto } from '../types'
import { GroupSyncButton } from './sync-button'

interface SortState {
  column: 'name' | 'course' | null
  direction: 'asc' | 'desc'
}

interface GroupsTableProps {
  groups: GroupDto[]
  isLoading: boolean
  totalCount: number
  onRowClick: (g: GroupDto) => void
}

function SortIcon({ column, sort }: { column: SortState['column']; sort: SortState }) {
  const cls = 'ml-1 inline shrink-0 align-[-3px]'
  if (sort.column !== column) {
    return <ChevronsUpDown size={14} strokeWidth={1.5} className={cn(cls, 'text-muted-foreground/60')} />
  }
  return sort.direction === 'asc' ? (
    <ChevronUp size={14} strokeWidth={1.5} className={cls} />
  ) : (
    <ChevronDown size={14} strokeWidth={1.5} className={cls} />
  )
}

function ariaSort(column: SortState['column'], sort: SortState) {
  if (sort.column !== column) return 'none' as const
  return sort.direction === 'asc' ? ('ascending' as const) : ('descending' as const)
}

function sortGroups(groups: GroupDto[], sort: SortState): GroupDto[] {
  if (!sort.column) return groups
  const direction = sort.direction === 'asc' ? 1 : -1
  // Обидві колонки — у порядку конструктора розкладу (курс, далі назва);
  // для колонки «Назва» рядки одного курсу не розкидаються між новими й старими кодами.
  return [...groups].sort((a, b) => {
    if (sort.column === 'course') {
      return direction * ((a.course ?? 0) - (b.course ?? 0)) || compareGroups(a, b)
    }
    return direction * compareGroups(a, b)
  })
}

const SKELETON_ROWS = 8

export function GroupsTable({
  groups,
  isLoading,
  totalCount,
  onRowClick,
}: GroupsTableProps) {
  const [sort, setSort] = useState<SortState>({ column: 'name', direction: 'asc' })

  const handleSort = (column: SortState['column']) => {
    setSort((prev) =>
      prev.column === column
        ? { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { column, direction: 'asc' }
    )
  }

  const sorted = sortGroups(groups, sort)

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead
              className="cursor-pointer select-none whitespace-nowrap"
              aria-sort={ariaSort('name', sort)}
              onClick={() => handleSort('name')}
            >
              Група <SortIcon column="name" sort={sort} />
            </TableHead>
            <TableHead
              className="hidden cursor-pointer select-none whitespace-nowrap text-right sm:table-cell"
              aria-sort={ariaSort('course', sort)}
              onClick={() => handleSort('course')}
            >
              Курс <SortIcon column="course" sort={sort} />
            </TableHead>
            <TableHead className="hidden md:table-cell">Спеціальність</TableHead>
            <TableHead className="hidden lg:table-cell">Форма</TableHead>
            <TableHead className="hidden whitespace-nowrap text-right sm:table-cell">Студентів</TableHead>
            <TableHead className="hidden md:table-cell">Куратор</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {isLoading &&
            Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <TableRow key={i}>
                <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-4 w-6" /></TableCell>
                <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-40" /></TableCell>
                <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-16" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-4 w-8" /></TableCell>
                <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-32" /></TableCell>
              </TableRow>
            ))}

          {!isLoading && totalCount === 0 && (
            <TableRow>
              <TableCell colSpan={6}>
                <EmptyState
                  title="Груп ще немає"
                  text="Групи з'являться після синхронізації з ЄДЕБО"
                  action={<GroupSyncButton />}
                />
              </TableCell>
            </TableRow>
          )}

          {!isLoading && totalCount > 0 && sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={6}>
                <EmptyState title="Груп не знайдено" text="Спробуйте змінити фільтри" />
              </TableCell>
            </TableRow>
          )}


          {!isLoading &&
            sorted.map((group) => (
              <TableRow
                key={group.id}
                className="cursor-pointer hover:bg-muted/50 transition-colors"
                onClick={() => onRowClick(group)}
              >
                <TableCell>
                  <span className="inline-flex items-baseline gap-2 whitespace-nowrap">
                    <span className="font-medium">{group.name}</span>
                    {isGroupArchived(group) && (
                      <span className="text-xs text-muted-foreground">архів</span>
                    )}
                  </span>
                </TableCell>

                <TableCell className="hidden text-right text-sm tabular-nums text-muted-foreground sm:table-cell">
                  {group.course ?? '—'}
                </TableCell>

                <TableCell className="hidden md:table-cell max-w-64 text-sm text-muted-foreground">
                  <span className="block truncate" title={group.fullSpecialityName ?? undefined}>{group.fullSpecialityName ?? '—'}</span>
                </TableCell>

                <TableCell className="hidden whitespace-nowrap text-sm text-muted-foreground lg:table-cell">
                  {group.educationFormName ?? '—'}
                </TableCell>

                <TableCell className="hidden text-right text-sm tabular-nums sm:table-cell">
                  {group.studentsCount ?? '—'}
                </TableCell>

                <TableCell className="hidden md:table-cell">
                  {group.curator ? (
                    <span className="text-sm">{getGroupCuratorName(group.curator)}</span>
                  ) : (
                    <StatusMark tone="hollow">Не призначено</StatusMark>
                  )}
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
    </div>
  )
}
