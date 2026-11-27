'use client'

import { useMemo, useState } from 'react'

import { useAdminUsers } from '@/features/admin/api'
import { CreateUserDialog } from '@/features/admin/components/create-user-dialog'
import { UserDetailSheet } from '@/features/admin/components/user-detail-sheet'
import { UsersFilters } from '@/features/admin/components/users-filters'
import { UsersTable } from '@/features/admin/components/users-table'
import {
  DEFAULT_USER_FILTERS,
  getUserDisplayName,
  type UserFilters,
} from '@/features/admin/types'

function pluralUsers(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'користувач'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'користувачі'
  return 'користувачів'
}

export function UsersClient() {
  const [filters, setFilters] = useState<UserFilters>(DEFAULT_USER_FILTERS)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [sheetOpen, setSheetOpen] = useState(false)

  const { data: users = [], isLoading } = useAdminUsers()
  // Беремо користувача зі свіжого списку, щоб картка оновлювалась після змін.
  const selected = users.find((u) => u.id === selectedId) ?? null

  const filtered = useMemo(() => {
    const searchLower = filters.search.toLowerCase()
    return users.filter((u) => {
      const matchesSearch =
        !filters.search ||
        u.email.toLowerCase().includes(searchLower) ||
        getUserDisplayName(u).toLowerCase().includes(searchLower)
      const matchesRole = filters.role === null || u.role === filters.role
      const matchesStatus = filters.isActive === null || u.isActive === filters.isActive
      return matchesSearch && matchesRole && matchesStatus
    })
  }, [users, filters])

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">Користувачі системи</h1>
          <p className="text-sm tabular-nums text-muted-foreground">
            {isLoading
              ? 'Завантаження'
              : filtered.length === users.length
                ? `${users.length} ${pluralUsers(users.length)}`
                : `${filtered.length} з ${users.length} ${pluralUsers(users.length)}`}
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <UsersFilters filters={filters} onChange={setFilters} />
          <CreateUserDialog />
        </div>
      </div>

      <UsersTable
        users={filtered}
        isLoading={isLoading}
        onRowClick={(u) => { setSelectedId(u.id); setSheetOpen(true) }}
      />

      <UserDetailSheet user={selected} open={sheetOpen} onClose={() => setSheetOpen(false)} />
    </div>
  )
}
