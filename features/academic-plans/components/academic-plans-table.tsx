'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { cn } from '@/lib/utils'
import type { SortState as TableSortState } from '@/types/table'

import {
  ADMISSION_BASIS_LABELS,
  EDUCATION_FORM_LABELS,
  formatDate,
  getLatestActiveVersion,
  type CurriculumFilters,
  type CurriculumListItemDto,
} from '../types'

type SortState = TableSortState<'specialty' | 'program' | 'year'>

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

function StatusMark({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
      <span
        aria-hidden
        className={cn(
          'size-2 rounded-full',
          active ? 'bg-foreground/70' : 'border border-muted-foreground/50',
        )}
      />
      {active ? 'Активний' : 'Архівний'}
    </span>
  )
}

function EmptyState({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 py-16 text-center">
      <p className="text-base font-medium text-foreground">{title}</p>
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  )
}

function sortItems(items: CurriculumListItemDto[], sort: SortState): CurriculumListItemDto[] {
  if (!sort.column) return items
  return [...items].sort((a, b) => {
    let aVal: string | number
    let bVal: string | number
    if (sort.column === 'specialty') {
      aVal = a.program.specialty.name.toLowerCase()
      bVal = b.program.specialty.name.toLowerCase()
    } else if (sort.column === 'program') {
      aVal = a.program.name.toLowerCase()
      bVal = b.program.name.toLowerCase()
    } else {
      aVal = a.entryYear
      bVal = b.entryYear
    }
    if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1
    if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1
    return 0
  })
}

function filterItems(
  items: CurriculumListItemDto[],
  filters: CurriculumFilters,
): CurriculumListItemDto[] {
  const q = filters.search.toLowerCase()
  return items.filter((item) => {
    const matchSearch =
      !q ||
      item.program.name.toLowerCase().includes(q) ||
      item.program.specialty.name.toLowerCase().includes(q) ||
      item.program.specialty.code.toLowerCase().includes(q)
    const matchForm = !filters.educationForm || item.educationForm === filters.educationForm
    const matchBasis = !filters.admissionBasis || item.admissionBasis === filters.admissionBasis
    const matchActive = filters.isActive === null || item.isActive === filters.isActive
    return matchSearch && matchForm && matchBasis && matchActive
  })
}

const SKELETON_ROWS = 8

interface AcademicPlansTableProps {
  curricula: CurriculumListItemDto[]
  isLoading: boolean
  filters: CurriculumFilters
}

export function AcademicPlansTable({ curricula, isLoading, filters }: AcademicPlansTableProps) {
  const router = useRouter()
  const [sort, setSort] = useState<SortState>({ column: 'year', direction: 'desc' })

  const handleSort = (column: SortState['column']) => {
    setSort((prev) =>
      prev.column === column
        ? { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { column, direction: 'asc' },
    )
  }

  const filtered = filterItems(curricula, filters)
  const sorted = sortItems(filtered, sort)

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead
              className="cursor-pointer select-none whitespace-nowrap"
              aria-sort={ariaSort('specialty', sort)}
              onClick={() => handleSort('specialty')}
            >
              Спеціальність <SortIcon column="specialty" sort={sort} />
            </TableHead>
            <TableHead
              className="hidden cursor-pointer select-none whitespace-nowrap sm:table-cell"
              aria-sort={ariaSort('program', sort)}
              onClick={() => handleSort('program')}
            >
              Освітня програма <SortIcon column="program" sort={sort} />
            </TableHead>
            <TableHead className="hidden md:table-cell whitespace-nowrap">Форма / Підстава</TableHead>
            <TableHead
              className="hidden cursor-pointer select-none whitespace-nowrap text-right lg:table-cell"
              aria-sort={ariaSort('year', sort)}
              onClick={() => handleSort('year')}
            >
              <SortIcon column="year" sort={sort} /> Рік вступу
            </TableHead>
            <TableHead className="hidden whitespace-nowrap text-right md:table-cell">ЄКТС</TableHead>
            <TableHead className="hidden sm:table-cell whitespace-nowrap">Остання версія</TableHead>
            <TableHead className="hidden whitespace-nowrap text-right lg:table-cell">Груп</TableHead>
            <TableHead className="hidden sm:table-cell whitespace-nowrap">Статус</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {/* Loading */}
          {isLoading &&
            Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <TableRow key={i}>
                <TableCell><Skeleton className="h-4 w-40" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-36" /></TableCell>
                <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell className="hidden lg:table-cell"><Skeleton className="ml-auto h-4 w-12" /></TableCell>
                <TableCell className="hidden md:table-cell"><Skeleton className="ml-auto h-4 w-10" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
                <TableCell className="hidden lg:table-cell"><Skeleton className="ml-auto h-4 w-6" /></TableCell>
                <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
              </TableRow>
            ))}

          {/* Empty – no data at all */}
          {!isLoading && curricula.length === 0 && (
            <TableRow>
              <TableCell colSpan={8}>
                <EmptyState
                  title="Навчальних планів ще немає"
                  text="Натисніть «Новий план», щоб створити перший"
                />
              </TableCell>
            </TableRow>
          )}

          {/* Empty – filtered */}
          {!isLoading && curricula.length > 0 && sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={8}>
                <EmptyState title="Планів не знайдено" text="Спробуйте змінити фільтри" />
              </TableCell>
            </TableRow>
          )}

          {/* Data */}
          {!isLoading &&
            sorted.map((item) => {
              const latestVersion = getLatestActiveVersion(item.versions ?? [])
              const hasDraft = (item.versions ?? []).some((v) => !v.isPublished)
              return (
                <TableRow
                  key={item.id}
                  className="cursor-pointer hover:bg-muted/50 transition-colors"
                  onClick={() => router.push(`/academic-plans/${item.id}`)}
                >
                  {/* Specialty */}
                  <TableCell>
                    <div className="flex max-w-64 flex-col gap-0.5 whitespace-normal">
                      <span className="text-sm font-medium">{item.program.specialty.name}</span>
                      <span className="text-xs text-muted-foreground font-mono">
                        {item.program.specialty.code}
                      </span>
                    </div>
                  </TableCell>

                  {/* Program */}
                  <TableCell className="hidden sm:table-cell">
                    <div className="flex max-w-56 flex-col gap-0.5">
                      <span className="text-sm truncate">{item.program.name}</span>
                      <span className="text-xs text-muted-foreground truncate">
                        {item.program.qualificationName}
                      </span>
                    </div>
                  </TableCell>

                  {/* Form / Basis */}
                  <TableCell className="hidden md:table-cell">
                    <div className="flex flex-col gap-0.5">
                      <span className="whitespace-nowrap text-sm">
                        {EDUCATION_FORM_LABELS[item.educationForm]}
                      </span>
                      <span className="whitespace-nowrap text-xs text-muted-foreground">
                        {ADMISSION_BASIS_LABELS[item.admissionBasis]}
                      </span>
                    </div>
                  </TableCell>

                  {/* Entry year */}
                  <TableCell className="hidden text-right text-sm tabular-nums lg:table-cell">
                    {item.entryYear}
                  </TableCell>

                  {/* ECTS */}
                  <TableCell className="hidden text-right text-sm tabular-nums md:table-cell">
                    {Number.isFinite(Number(item.totalEcts)) ? Number(item.totalEcts) : '—'}
                  </TableCell>

                  {/* Latest version */}
                  <TableCell className="hidden sm:table-cell">
                    {latestVersion ? (
                      <span className="whitespace-nowrap text-sm tabular-nums">
                        <span className="font-mono">v{latestVersion.versionNumber}</span>
                        <span className="text-muted-foreground"> · {formatDate(latestVersion.approvalDate)}</span>
                      </span>
                    ) : hasDraft ? (
                      <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm">
                        <span aria-hidden className="size-2 rounded-full bg-primary" />
                        Чернетка
                      </span>
                    ) : (
                      <span className="whitespace-nowrap text-sm text-muted-foreground">Немає версій</span>
                    )}
                  </TableCell>

                  {/* Groups count */}
                  <TableCell className="hidden text-right text-sm tabular-nums text-muted-foreground lg:table-cell">
                    {item._count?.groupAssignments ?? 0}
                  </TableCell>

                  {/* Status */}
                  <TableCell className="hidden sm:table-cell">
                    <StatusMark active={item.isActive} />
                  </TableCell>
                </TableRow>
              )
            })}
        </TableBody>
      </Table>
    </div>
  )
}
