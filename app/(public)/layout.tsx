'use client'

import { useEffect } from 'react'

import { DashboardShell } from '@/components/dashboard/dashboard-shell'
import { PublicShell } from '@/components/public/public-shell'
import { useOptionalMe } from '@/features/auth/api'
import { useAuthStore } from '@/store/auth.store'

/**
 * Сторінки, відкриті без входу (профілі викладачів). Авторизований користувач
 * бачить звичну оболонку з меню, гість — публічну шапку. На відміну від
 * (pages)/layout.tsx, відсутність сесії тут не помилка і не редирект.
 *
 * Сторінки рендеряться на сервері заради SEO, тож поки сесія невідома (сервер,
 * гідратація, запит профілю) — показуємо публічну оболонку з контентом, а не
 * прелоадер: інакше в HTML для пошуковика не було б нічого, крім спінера.
 */
export default function PublicLayout({ children }: { children: React.ReactNode }) {
  const { data: user } = useOptionalMe()
  const setUser = useAuthStore((s) => s.setUser)
  const storedUser = useAuthStore((s) => s.user)

  useEffect(() => {
    if (user) setUser(user)
  }, [user, setUser])

  // DashboardShell читає користувача зі стору — перемикаємось, коли він там.
  if (user && storedUser) return <DashboardShell>{children}</DashboardShell>

  return <PublicShell>{children}</PublicShell>
}
