'use client'

import { useMemo, useState } from 'react'
import { ChevronRight } from 'lucide-react'

import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { StatusMark } from '@/components/common/status-mark'

import type { GroupSummaryDto } from '../types'
import {
  formatRate,
  isLowRate,
  LOW_ATTENDANCE_RATE,
  PeriodPicker,
  periodLabel,
  RateBar,
  StatTile,
  type AttendancePeriod,
} from './attendance-ui'

interface GroupsOverviewProps {
  groups: GroupSummaryDto[]
  period: AttendancePeriod
  onPeriodChange: (period: AttendancePeriod) => void
  onSelect: (groupId: string) => void
}

/** Список груп завідувача відділення з відвідуваністю з початку навчального року. */
export function GroupsOverview({ groups, period, onPeriodChange, onSelect }: GroupsOverviewProps) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return groups
    return groups.filter((g) =>
      `${g.name} ${g.speciality ?? ''}`.toLowerCase().includes(q),
    )
  }, [groups, search])

  // Зважений підсумок по всіх групах: сумуємо відмітки, а не усереднюємо відсотки.
  const summary = useMemo(() => {
    let attended = 0
    let total = 0
    let students = 0
    for (const g of groups) {
      students += g.studentCount
      if (!g.attendance) continue
      attended += g.attendance.present + g.attendance.late
      total += g.attendance.total
    }
    const lowGroups = groups.filter((g) => isLowRate(g.attendance?.rate ?? null)).length
    return { rate: total === 0 ? null : attended / total, students, lowGroups }
  }, [groups])

  return (
    <div className="space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">Групи відділення</h1>
          <p className="text-sm text-muted-foreground">
            Відвідуваність {periodLabel(period)}. Оберіть групу, щоб переглянути студентів
          </p>
        </div>
        <PeriodPicker value={period} onChange={onPeriodChange} />
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Груп" value={groups.length} />
        <StatTile label="Студентів" value={summary.students} />
        <StatTile
          label="Відвідуваність"
          value={formatRate(summary.rate)}
          tone={isLowRate(summary.rate) ? 'destructive' : 'default'}
        />
        <StatTile
          label={`Груп нижче ${Math.round(LOW_ATTENDANCE_RATE * 100)}%`}
          value={summary.lowGroups}
          tone={summary.lowGroups > 0 ? 'destructive' : 'default'}
        />
      </div>

      <Input
        type="search"
        placeholder="Пошук групи або спеціальності"
        aria-label="Пошук групи або спеціальності"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-72"
      />

      <div className="rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Група</TableHead>
              <TableHead className="hidden md:table-cell">Спеціальність</TableHead>
              <TableHead className="w-24 text-right">Студентів</TableHead>
              <TableHead className="hidden w-24 text-right sm:table-cell">Занять</TableHead>
              <TableHead className="hidden w-24 text-right sm:table-cell">Пропусків</TableHead>
              <TableHead className="w-48">Відвідуваність</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                  Груп не знайдено
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((g) => (
                <TableRow
                  key={g.id}
                  className="cursor-pointer transition-colors hover:bg-muted/50"
                  onClick={() => onSelect(g.id)}
                >
                  <TableCell>
                    <div className="flex flex-col gap-0.5">
                      <span className="font-medium">{g.name}</span>
                      {g.access === 'CURATOR' && (
                        <StatusMark tone="accent" className="text-xs">
                          Ви керівник групи
                        </StatusMark>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {g.speciality ?? '—'}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{g.studentCount}</TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {g.attendance?.sessions ?? 0}
                  </TableCell>
                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {g.attendance?.absent ?? 0}
                  </TableCell>
                  <TableCell>
                    <RateBar rate={g.attendance?.rate ?? null} />
                  </TableCell>
                  <TableCell>
                    <ChevronRight size={16} strokeWidth={1.5} className="text-muted-foreground" />
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
