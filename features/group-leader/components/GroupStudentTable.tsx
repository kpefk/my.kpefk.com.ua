'use client'

import { useState, useMemo } from 'react'
import { ChevronRight, Download } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { api } from '@/lib/api/client'
import { cn } from '@/lib/utils'

import type { AttendanceCounts, GroupStudentDto } from '../types'
import { RateBar } from './attendance-ui'

interface GroupStudentTableProps {
  groupId: string
  groupName: string
  students: GroupStudentDto[]
  /** Відвідуваність з початку н. р. за id студента; undefined — ще завантажується. */
  attendanceByStudent?: Map<string, AttendanceCounts>
  onSelect: (student: GroupStudentDto) => void
}

export function GroupStudentTable({
  groupId,
  groupName,
  students,
  attendanceByStudent,
  onSelect,
}: GroupStudentTableProps) {
  const [search, setSearch] = useState('')
  const [exporting, setExporting] = useState(false)

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim()
    if (!q) return students
    return students.filter((s) => s.fullName.toLowerCase().includes(q))
  }, [students, search])

  async function handleExport() {
    setExporting(true)
    try {
      const resp = await api.get(ENDPOINTS.GROUP_LEADER.EXPORT(groupId), {
        responseType: 'blob',
      })
      const url = URL.createObjectURL(resp.data as Blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `${groupName}.xlsx`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Input
          type="search"
          placeholder="Пошук за ПІБ"
          aria-label="Пошук за ПІБ"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-64"
        />
        <Button variant="outline" size="sm" onClick={handleExport} disabled={exporting}>
          <Download size={16} strokeWidth={1.5} />
          {exporting ? 'Завантаження…' : 'Експорт Excel'}
        </Button>
      </div>

      <div className="mt-4 rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">№</TableHead>
              <TableHead>ПІБ</TableHead>
              <TableHead className="hidden sm:table-cell">Дата нар.</TableHead>
              <TableHead className="hidden md:table-cell">Корп. пошта</TableHead>
              <TableHead className="hidden w-44 lg:table-cell">Відвідуваність</TableHead>
              <TableHead className="w-24">Батьки</TableHead>
              <TableHead className="w-10" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  Студентів не знайдено
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((s, i) => (
                <TableRow
                  key={s.id}
                  className="cursor-pointer transition-colors hover:bg-muted/50"
                  onClick={() => onSelect(s)}
                >
                  <TableCell className="tabular-nums text-muted-foreground">{i + 1}</TableCell>
                  <TableCell className="font-medium">{s.fullName}</TableCell>
                  <TableCell className="hidden text-sm tabular-nums text-muted-foreground sm:table-cell">
                    {s.birthday
                      ? new Date(s.birthday).toLocaleDateString('uk-UA')
                      : '—'}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {s.email ?? '—'}
                  </TableCell>
                  <TableCell className="hidden lg:table-cell">
                    {attendanceByStudent ? (
                      <RateBar rate={attendanceByStudent.get(s.id)?.rate ?? null} />
                    ) : (
                      <span className="text-sm text-muted-foreground">…</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
                      <span
                        aria-hidden
                        className={cn(
                          'size-2 rounded-full',
                          s.hasParentInfo ? 'bg-primary' : 'border border-muted-foreground/50',
                        )}
                      />
                      {s.hasParentInfo ? 'Є' : 'Немає'}
                    </span>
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
    </>
  )
}
