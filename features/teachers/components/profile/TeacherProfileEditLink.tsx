'use client'

import Link from 'next/link'
import { Pencil } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { useOptionalMe } from '@/features/auth/api'
import type { UserRole } from '@/lib/types/user-role.types'

// Як STAFF_MANAGE_ROLES на бекенді — ті, хто редагує профілі інших викладачів.
const MANAGE_ROLES: readonly UserRole[] = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']

/**
 * Публічна сторінка — лише перегляд; редагування живе в кабінеті. Кнопка веде
 * туди власника (вкладка «Публічний профіль») або керівництво (/teachers/[id]/edit).
 * Сесію беремо з useOptionalMe: на сервері й при гідратації вона ще не відома,
 * тож розмітка збігається, а кнопка з'являється після запиту.
 */
export function TeacherProfileEditLink({ teacherId }: { teacherId: string }) {
  const { data: user } = useOptionalMe()
  if (!user) return null

  const href =
    user.teacher?.id === teacherId
      ? `/profile/${user.id}?tab=public`
      : MANAGE_ROLES.includes(user.role)
        ? `/teachers/${teacherId}/edit`
        : null
  if (!href) return null

  return (
    <Button variant="outline" size="sm" asChild>
      <Link href={href}>
        <Pencil size={14} />
        Редагувати профіль
      </Link>
    </Button>
  )
}
