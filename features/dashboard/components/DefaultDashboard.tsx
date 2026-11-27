'use client'

import {
  Award,
  BarChart3,
  BookMarked,
  BookOpenCheck,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  DoorOpen,
  GraduationCap,
  Library,
  MessageSquareText,
  School,
  Trophy,
  UserCheck,
  UserCog,
  Users,
} from 'lucide-react'

import { useMyClassroom } from '@/features/classrooms/api'
import { useMyGroups } from '@/features/group-leader/api'
import { MyTeacherLoadCard } from '@/features/teacher-load/components/my-teacher-load-card'
import { USER_ROLE_LABELS, type UserRole } from '@/lib/types/user-role.types'
import { useUser } from '@/store/auth.store'

import { currentAcademicYear, currentSemester, formatAcademicYear } from '../types'
import type { QuickLink } from './dashboard-ui'
import { DashboardSection, PageHeading, QuickLinks } from './dashboard-ui'

const TEACHER_LINKS: QuickLink[] = [
  { href: '/schedule', label: 'Розклад занять', icon: CalendarDays },
  { href: '/attendance', label: 'Відвідуваність', icon: UserCheck },
  { href: '/grades', label: 'Успішність', icon: BarChart3 },
  { href: '/my-group', label: 'Моя група', icon: Users },
  { href: '/my-classroom', label: 'Мій кабінет', icon: DoorOpen },
  { href: '/teacher-load', label: 'Педагогічне навантаження', icon: BookOpenCheck },
  { href: '/assignments', label: 'Завдання', icon: ClipboardList },
  { href: '/surveys', label: 'Опитування', icon: MessageSquareText },
]

const MANAGEMENT_LINKS: QuickLink[] = [
  { href: '/academic-groups', label: 'Навчальні групи', icon: Users },
  // Видно лише за наявності груп: власної або закріплених спеціальностей.
  { href: '/my-group', label: 'Моя група', icon: Users },
  { href: '/students', label: 'Студенти', icon: GraduationCap },
  { href: '/teachers', label: 'Викладачі', icon: UserCog },
  { href: '/academic-plans', label: 'Навчальні плани', icon: Library },
  { href: '/teacher-load', label: 'Педагогічне навантаження', icon: BookOpenCheck },
  { href: '/rating', label: 'Рейтинг успішності', icon: Trophy },
  { href: '/attestation', label: 'Атестація викладачів', icon: Award },
  { href: '/educational-programs', label: 'Освітні програми', icon: BookMarked },
]

const DISPATCHER_LINKS: QuickLink[] = [
  { href: '/schedule', label: 'Розклад занять', icon: CalendarDays },
  { href: '/schedule/builder', label: 'Конструктор розкладу', icon: CalendarRange },
  { href: '/academic-groups', label: 'Навчальні групи', icon: Users },
  { href: '/classrooms', label: 'Навчальні кабінети', icon: School },
  { href: '/teacher-load', label: 'Педагогічне навантаження', icon: BookOpenCheck },
]

/** Набір швидких переходів для ролей без власного дашборду. */
function linksForRole(role: UserRole): QuickLink[] {
  switch (role) {
    case 'TEACHER':
      return TEACHER_LINKS
    case 'SCHEDULE_DISPATCHER':
      return DISPATCHER_LINKS
    case 'HEAD_OF_DEPARTMENT':
    case 'DEPUTY_DIRECTOR':
    case 'DIRECTOR':
      return MANAGEMENT_LINKS
    default:
      return TEACHER_LINKS
  }
}

/**
 * Базовий кабінет для ролей, у яких ще немає власного дашборду.
 * Готовий каркас: додаємо роль у `DashboardClient` — і вона отримує свій вигляд.
 */
export function DefaultDashboard({ role }: { role: UserRole }) {
  // Персональні розділи показуємо лише тим, за ким закріплено групу / кабінет —
  // так само, як у сайдбарі.
  const user = useUser()
  const hasTeacherProfile = user?.teacher != null
  // Завідувач бачить групи закріплених спеціальностей і без картки викладача.
  const { data: groups = [] } = useMyGroups(
    hasTeacherProfile || user?.role === 'HEAD_OF_DEPARTMENT'
  )
  const { data: classroom } = useMyClassroom(hasTeacherProfile)

  const links = linksForRole(role).filter(link => {
    if (link.href === '/my-group') return groups.length > 0
    if (link.href === '/my-classroom') return classroom != null
    return true
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title="Головна"
        context={`${USER_ROLE_LABELS[role]} · ${formatAcademicYear(currentAcademicYear())} н. р., ${currentSemester()} семестр`}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <DashboardSection title="Швидкі переходи">
            <QuickLinks links={links} />
          </DashboardSection>
        </div>

        <div className="flex flex-col gap-6">
          {/* Рендериться лише для викладачів — для інших ролей повертає null */}
          <MyTeacherLoadCard />
        </div>
      </div>
    </div>
  )
}
