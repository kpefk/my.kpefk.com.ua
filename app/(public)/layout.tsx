'use client'

import { useEffect } from 'react'

import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { Preloader } from '@/components/preloader'
import { PublicShell } from '@/components/public/public-shell'
import { useOptionalMe } from '@/features/auth/api'
import { useAuthStore } from '@/store/auth.store'

/**
 * Сторінки, відкриті без входу (профілі викладачів). Авторизований користувач
 * бачить звичну оболонку з меню, гість — публічну шапку. На відміну від
 * (pages)/layout.tsx, відсутність сесії тут не помилка і не редирект.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const { data: user, isLoading } = useOptionalMe()
  const setUser = useAuthStore((s) => s.setUser)
  const storedUser = useAuthStore((s) => s.user)

  useEffect(() => {
    if (user) setUser(user)
  }, [user, setUser])

  // Поки user не потрапив у стор, DashboardShell рендерить порожнечу — чекаємо.
  if (isLoading || (user && !storedUser)) return <Preloader />

  if (user) return <DashboardShell>{children}</DashboardShell>

  return <PublicShell>{children}</PublicShell>
}
