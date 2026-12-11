'use client'

import { useState } from 'react'

import { EmptyState } from '@/components/common/empty-state'
import { StatusMark, type StatusMarkTone } from '@/components/common/status-mark'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { useUser } from '@/store/auth.store'

import { useAttestationsDue } from '../api'
import { ATTESTATION_STATUS_LABELS, formatDate, type AttestationStatus } from '../types'

const MANAGE_ROLES = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']

const CURRENT_YEAR = new Date().getFullYear()
const YEAR_OPTIONS = Array.from({ length: 5 }, (_, i) => CURRENT_YEAR - 1 + i)
const COLUMNS = 6
const SKELETON_ROWS = 6

/** Прострочено — червона крапка, цього року — акцент (потребує дії), не атестований — кільце. */
const STATUS_TONES: Record<AttestationStatus, StatusMarkTone> = {
  OVERDUE: 'destructive',
  DUE: 'accent',
  NEVER: 'hollow',
  OK: 'solid',
}

export function AttestationDueClient() {
  const user = useUser()
  const [year, setYear] = useState(CURRENT_YEAR)

  const { data: rows = [], isLoading } = useAttestationsDue(year)

  if (!user) return <Skeleton className="m-4 h-64 sm:m-6" />
  if (!MANAGE_ROLES.includes(user.role)) {
    return (
      <EmptyState
        className="py-24"
        title="Доступ обмежено"
        text="Атестація викладачів доступна керівництву"
      />
    )
  }

  const overdue = rows.filter((r) => r.status === 'OVERDUE').length
  const due = rows.filter((r) => r.status === 'DUE').length

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">Атестація викладачів</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? (
              'П’ятирічний цикл · ст. 50 Закону № 2145-VIII'
            ) : (
              <>
                До атестації <span className="tabular-nums">{due}</span> · прострочено{' '}
                <span className="tabular-nums">{overdue}</span> · п’ятирічний цикл, ст. 50 Закону
                № 2145-VIII
              </>
            )}
          </p>
        </div>
        <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
          <SelectTrigger className="w-32 bg-background" aria-label="Рік атестації">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {YEAR_OPTIONS.map((y) => (
              <SelectItem key={y} value={String(y)}>
                {y} рік
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Викладач</TableHead>
              <TableHead className="hidden md:table-cell">Посада</TableHead>
              <TableHead className="hidden lg:table-cell">Поточна категорія</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="hidden whitespace-nowrap sm:table-cell">Остання</TableHead>
              <TableHead className="whitespace-nowrap">Наступна</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-32" /></TableCell>
                  <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-40" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                </TableRow>
              ))}

            {!isLoading && rows.length === 0 && (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={COLUMNS}>
                  <EmptyState
                    title="Нікого атестувати"
                    text={`У ${year} році немає викладачів, що підлягають атестації`}
                  />
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              rows.map((r) => (
                <TableRow key={r.teacher.id}>
                  <TableCell className="font-medium">{r.teacher.fullName}</TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {r.teacher.positionName ?? '—'}
                  </TableCell>
                  <TableCell className="hidden text-sm lg:table-cell">
                    {r.teacher.skillName ?? <span className="text-muted-foreground">—</span>}
                  </TableCell>
                  <TableCell>
                    <StatusMark tone={STATUS_TONES[r.status]}>
                      {ATTESTATION_STATUS_LABELS[r.status]}
                    </StatusMark>
                  </TableCell>
                  <TableCell className="hidden text-sm tabular-nums text-muted-foreground sm:table-cell">
                    {formatDate(r.lastAttestationDate)}
                  </TableCell>
                  <TableCell
                    className={cn('text-sm tabular-nums', r.status === 'OVERDUE' && 'text-destructive')}
                  >
                    {formatDate(r.nextAttestationDate)}
                  </TableCell>
                </TableRow>
              ))}
          </TableBody>
        </Table>
      </div>
    </div>
  )
}
