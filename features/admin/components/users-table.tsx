'use client'

import { useState } from 'react'
import { ChevronDown, ChevronUp, ChevronsUpDown } from 'lucide-react'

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

import { USER_ROLE_LABELS } from '@/lib/types/user-role.types'
import { cn } from '@/lib/utils'
import type { SortState as TableSortState } from '@/types/table'

import { getUserDisplayName, type AdminUserDto } from '../types'

type SortState = TableSortState<'email' | 'role' | 'isActive' | 'createdAt'>

interface UsersTableProps {
  users: AdminUserDto[]
  isLoading: boolean
  onRowClick: (u: AdminUserDto) => void
}

function SortIcon({ column, sort }: { column: SortState['column']; sort: SortState }) {
  const cls = 'ml-1 inline align-[-3px]'
  if (sort.column !== column) {
    return <ChevronsUpDown size={14} strokeWidth={1.5} className={cn(cls, 'text-muted-foreground/60')} />
  }
  return sort.direction === 'asc'
    ? <ChevronUp size={14} strokeWidth={1.5} className={cls} />
    : <ChevronDown size={14} strokeWidth={1.5} className={cls} />
}

const TWO_FACTOR_LABELS: Record<string, string> = {
  TOTP: 'Застосунок',
  EMAIL: 'Пошта',
}


function sortUsers(users: AdminUserDto[], sort: SortState): AdminUserDto[] {
  if (!sort.column) return users
  return [...users].sort((a, b) => {
    let aVal: string | boolean
    let bVal: string | boolean
    switch (sort.column) {
      case 'email':    aVal = a.email.toLowerCase();  bVal = b.email.toLowerCase();  break
      case 'role':     aVal = a.role.toLowerCase();   bVal = b.role.toLowerCase();   break
      case 'isActive': aVal = a.isActive;             bVal = b.isActive;             break
      case 'createdAt':aVal = a.createdAt;            bVal = b.createdAt;            break
      default: return 0
    }
    if (aVal < bVal) return sort.direction === 'asc' ? -1 : 1
    if (aVal > bVal) return sort.direction === 'asc' ? 1 : -1
    return 0
  })
}

const SKELETON_ROWS = 8

export function UsersTable({ users, isLoading, onRowClick }: UsersTableProps) {
  const [sort, setSort] = useState<SortState>({ column: 'createdAt', direction: 'desc' })

  const handleSort = (column: SortState['column']) =>
    setSort((prev) =>
      prev.column === column
        ? { column, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { column, direction: 'asc' }
    )

  const sorted = sortUsers(users, sort)

  return (
    <div className="rounded-xl border border-border overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow className="bg-muted/40 hover:bg-muted/40">
            <TableHead className="cursor-pointer select-none" onClick={() => handleSort('email')}>
              Email <SortIcon column="email" sort={sort} />
            </TableHead>
            <TableHead className="hidden md:table-cell">ПІБ</TableHead>
            <TableHead className="cursor-pointer select-none hidden sm:table-cell" onClick={() => handleSort('role')}>
              Роль <SortIcon column="role" sort={sort} />
            </TableHead>
            <TableHead className="hidden lg:table-cell">Група / Посада</TableHead>
            <TableHead className="cursor-pointer select-none" onClick={() => handleSort('isActive')}>
              Статус <SortIcon column="isActive" sort={sort} />
            </TableHead>
            <TableHead>2FA</TableHead>
            <TableHead className="cursor-pointer select-none hidden lg:table-cell" onClick={() => handleSort('createdAt')}>
              Зареєстровано <SortIcon column="createdAt" sort={sort} />
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {isLoading && Array.from({ length: SKELETON_ROWS }).map((_, i) => (
            <TableRow key={i}>
              <TableCell><Skeleton className="h-4 w-44" /></TableCell>
              <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-36" /></TableCell>
              <TableCell className="hidden sm:table-cell"><Skeleton className="h-4 w-24" /></TableCell>
              <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
              <TableCell><Skeleton className="h-4 w-20" /></TableCell>
              <TableCell><Skeleton className="h-4 w-16" /></TableCell>
              <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
            </TableRow>
          ))}

          {!isLoading && sorted.length === 0 && (
            <TableRow>
              <TableCell colSpan={7}>
                <div className="flex flex-col items-center justify-center gap-1 py-16 text-center">
                  <p className="text-base font-medium">Користувачів не знайдено</p>
                  <p className="text-sm text-muted-foreground">Спробуйте змінити параметри пошуку</p>
                </div>
              </TableCell>
            </TableRow>
          )}

          {!isLoading && sorted.map((user) => (
            <TableRow
              key={user.id}
              className="cursor-pointer hover:bg-muted/50 transition-colors"
              onClick={() => onRowClick(user)}
            >
              <TableCell className="text-sm">{user.email}</TableCell>
              <TableCell className="text-muted-foreground text-sm hidden md:table-cell">
                {getUserDisplayName(user) === user.email ? '—' : getUserDisplayName(user)}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                <span className="whitespace-nowrap text-sm">{USER_ROLE_LABELS[user.role]}</span>
              </TableCell>
              <TableCell className="text-muted-foreground text-sm hidden lg:table-cell">
                {user.student?.groupName ?? user.teacher?.positionName ?? '—'}
              </TableCell>
              <TableCell>
                {user.isActive ? (
                  <StatusMark tone="solid">Активний</StatusMark>
                ) : (
                  <StatusMark tone="destructive">Деактивований</StatusMark>
                )}
              </TableCell>
              <TableCell>
                {TWO_FACTOR_LABELS[user.twoFactorMethod] ? (
                  <StatusMark tone="solid">{TWO_FACTOR_LABELS[user.twoFactorMethod]}</StatusMark>
                ) : (
                  <StatusMark tone="hollow">Вимкнено</StatusMark>
                )}
              </TableCell>
              <TableCell className="hidden text-sm tabular-nums text-muted-foreground lg:table-cell">
                {new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date(user.createdAt))}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
