'use client'

import { useState } from 'react'
import { BookMarked, ListChecks } from 'lucide-react'

import { SortIcon } from '@/components/common/sort-icon'
import { useTableSort } from '@/hooks/use-table-sort'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
import { formatDate } from '@/lib/format'
import { useUser } from '@/store/auth.store'
import type { SortState as TableSortState } from '@/types/table'

import { type EducationalProgramDto } from '../types'
import { ProgramDiplomaTextsDialog } from './program-diploma-texts-dialog'

// ─── Sort ─────────────────────────────────────────────────────────────────────

type SortColumn = 'name' | 'specialty' | 'qualificationLevel'

type SortState = TableSortState<SortColumn>

function sortPrograms(
  programs: EducationalProgramDto[],
  sort: SortState,
): EducationalProgramDto[] {
  if (!sort.column) return programs
  return [...programs].sort((a, b) => {
    let aVal: string
    let bVal: string
    switch (sort.column) {
      case 'name':
        aVal = a.name.toLowerCase()
        bVal = b.name.toLowerCase()
        break
      case 'specialty':
        aVal = a.specialty.name.toLowerCase()
        bVal = b.specialty.name.toLowerCase()
        break
      case 'qualificationLevel':
        aVal = (a.qualificationLevel ?? a.qualificationName ?? '').toLowerCase()
        bVal = (b.qualificationLevel ?? b.qualificationName ?? '').toLowerCase()
        break
      default:
        return 0
    }
    if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1
    if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1
    return 0
  })
}

// ─── Component ────────────────────────────────────────────────────────────────

const SKELETON_ROWS = 8
const MANAGE_ROLES = ['DIRECTOR', 'DEPUTY_DIRECTOR', 'ADMINISTRATOR']

function filledTexts(p: EducationalProgramDto): number {
  return [p.learningOutcomes, p.learningOutcomesEn, p.occupationsUk, p.occupationsEn].filter(Boolean)
    .length
}

function AccreditationCell({ program }: { program: EducationalProgramDto }) {
  const number = [program.accrCertSeries, program.accrCertNumber].filter(Boolean).join(' № ')
  if (!number && !program.accrInstitutionName) {
    return <span className="text-muted-foreground/40 text-xs">—</span>
  }
  const expired =
    !!program.accrCertEndDate && new Date(program.accrCertEndDate) < new Date()
  return (
    <div className="flex flex-col gap-0.5" title={program.accrInstitutionName ?? undefined}>
      <span className="text-sm">{number || 'Рішення без сертифіката'}</span>
      {program.accrCertEndDate && (
        <span className={cn('text-xs', expired ? 'text-destructive' : 'text-muted-foreground')}>
          {expired ? 'сплила ' : 'до '}
          {formatDate(program.accrCertEndDate)}
        </span>
      )}
    </div>
  )
}

interface EducationalProgramsTableProps {
  programs: EducationalProgramDto[]
  isLoading: boolean
}

export function EducationalProgramsTable({
  programs,
  isLoading,
}: EducationalProgramsTableProps) {
  const [sort, handleSort] = useTableSort<SortColumn>({ column: 'name', direction: 'asc' })

  const user = useUser()
  const canManage = !!user && MANAGE_ROLES.includes(user.role)
  const [editing, setEditing] = useState<EducationalProgramDto | null>(null)

  const sorted = sortPrograms(programs, sort)

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead
              className="cursor-pointer select-none whitespace-nowrap"
              onClick={() => handleSort('name')}
            >
              Освітня програма <SortIcon column="name" sort={sort} />
            </TableHead>
            <TableHead
              className="cursor-pointer select-none whitespace-nowrap hidden sm:table-cell"
              onClick={() => handleSort('specialty')}
            >
              Спеціальність <SortIcon column="specialty" sort={sort} />
            </TableHead>
            <TableHead
              className="cursor-pointer select-none whitespace-nowrap hidden md:table-cell"
              onClick={() => handleSort('qualificationLevel')}
            >
              Рівень <SortIcon column="qualificationLevel" sort={sort} />
            </TableHead>
            <TableHead className="hidden 2xl:table-cell whitespace-nowrap">
              Спеціалізація
            </TableHead>
            <TableHead className="text-center hidden sm:table-cell whitespace-nowrap">
              ЄДЕБО ID
            </TableHead>
            <TableHead className="hidden md:table-cell whitespace-nowrap">Акредитація</TableHead>
            <TableHead className="whitespace-nowrap">Тексти для диплома</TableHead>
            <TableHead>Статус</TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {/* Loading */}
          {isLoading &&
            Array.from({ length: SKELETON_ROWS }).map((_, i) => (
              <TableRow key={i}>
                <TableCell>
                  <Skeleton className="h-4 w-52" />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Skeleton className="h-4 w-36" />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-4 w-44" />
                </TableCell>
                <TableCell className="hidden 2xl:table-cell">
                  <Skeleton className="h-4 w-32" />
                </TableCell>
                <TableCell className="hidden sm:table-cell">
                  <Skeleton className="h-4 w-16 mx-auto" />
                </TableCell>
                <TableCell className="hidden md:table-cell">
                  <Skeleton className="h-4 w-24" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-4 w-20" />
                </TableCell>
                <TableCell>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </TableCell>
              </TableRow>
            ))}

          {/* Empty */}
          {!isLoading && sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={8}>
                <div className="flex flex-col items-center justify-center py-16 gap-3 text-center">
                  <BookMarked size={48} className="text-muted-foreground/40" />
                  <p className="font-semibold text-foreground">
                    Освітніх програм не знайдено
                  </p>
                  <p className="text-sm text-muted-foreground max-w-xs">
                    Спробуйте змінити параметри пошуку або запустіть синхронізацію з ЄДЕБО
                  </p>
                </div>
              </TableCell>
            </TableRow>
          )}

          {/* Data */}
          {!isLoading &&
            sorted.map((program) => (
              <TableRow
                key={program.id}
                className="hover:bg-muted/50 transition-colors"
              >
                {/* Program name */}
                <TableCell>
                  <div className="flex flex-col gap-0.5">
                    <span className="font-medium">{program.name}</span>
                    {program.studyProgramNameEn && (
                      <span className="text-xs text-muted-foreground/70 truncate max-w-[280px]">
                        {program.studyProgramNameEn}
                      </span>
                    )}
                  </div>
                </TableCell>

                {/* Specialty */}
                <TableCell className="hidden sm:table-cell">
                  <div className="flex flex-col gap-0.5">
                    <span className="text-sm">{program.specialty.name}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {program.specialty.code}
                    </span>
                  </div>
                </TableCell>

                {/* Qualification level */}
                <TableCell className="text-sm text-muted-foreground hidden md:table-cell">
                  {program.qualificationLevel ?? program.qualificationName ?? '—'}
                </TableCell>

                {/* Specialization */}
                <TableCell className="text-sm text-muted-foreground hidden 2xl:table-cell">
                  {program.specializationName ?? '—'}
                </TableCell>

                {/* EDEBO ID */}
                <TableCell className="text-center hidden sm:table-cell">
                  {program.edeboId ? (
                    <span className="font-mono text-xs text-muted-foreground">
                      {program.edeboId}
                    </span>
                  ) : (
                    <span className="text-muted-foreground/40 text-xs">—</span>
                  )}
                </TableCell>

                {/* Accreditation */}
                <TableCell className="hidden md:table-cell">
                  <AccreditationCell program={program} />
                </TableCell>

                {/* Тексти додатка до диплома: п. 4.2 і 5.2, двома мовами */}
                <TableCell>
                  {canManage ? (
                    <Button variant="ghost" size="sm" onClick={() => setEditing(program)}>
                      <ListChecks className="w-4 h-4 mr-1.5" />
                      {filledTexts(program) === 0 ? 'Додати' : `Заповнено ${filledTexts(program)} з 4`}
                    </Button>
                  ) : (
                    <span className="text-sm text-muted-foreground">
                      {filledTexts(program) === 0 ? '—' : `${filledTexts(program)} з 4`}
                    </span>
                  )}
                </TableCell>

                {/* Status */}
                <TableCell>
                  {program.isActive ? (
                    <Badge variant="success">
                      Активна
                    </Badge>
                  ) : (
                    <Badge variant="destructive">
                      Заблокована
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            ))}
        </TableBody>
      </Table>
      {editing && (
        <ProgramDiplomaTextsDialog
          key={editing.id}
          program={editing}
          onClose={() => setEditing(null)}
        />
      )}
    </div>
  )
}
