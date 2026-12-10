'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useUser } from '@/store/auth.store'

import { AdminDashboard } from './AdminDashboard'
import { DefaultDashboard } from './DefaultDashboard'
import { StudentDashboard } from './StudentDashboard'

/**
 * Маршрутизатор головної сторінки: кожна роль отримує власний вигляд.
 * Нову роль додаємо окремою гілкою `switch` — решта лишається на `DefaultDashboard`.
 *
 * Викладацький блок вмикає картка викладача (`user.teacher`), а не роль:
 * адміністратор чи завідувач теж можуть вести пари.
 */
export function DashboardClient() {
  const user = useUser()

  if (!user) {
    return (
      <div className="flex flex-col gap-6">
        <Skeleton className="h-14 w-64" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  const teaches = user.role === 'TEACHER' || user.teacher != null

  switch (user.role) {
    case 'ADMINISTRATOR':
      return <AdminDashboard teaches={teaches} />
    case 'STUDENT':
      return <StudentDashboard userId={user.id} />
    default:
      return <DefaultDashboard role={user.role} teaches={teaches} />
  }
}
