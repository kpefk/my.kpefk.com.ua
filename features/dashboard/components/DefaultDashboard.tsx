'use client'

import {
  Award,
  BookMarked,
  BookOpenCheck,
  CalendarDays,
  CalendarRange,
  GraduationCap,
  Library,
  School,
  Trophy,
  UserCog,
  Users,
} from 'lucide-react'

import { useMyGroups } from '@/features/group-leader/api'
import { USER_ROLE_LABELS, type UserRole } from '@/lib/types/user-role.types'

import { currentAcademicYear, currentSemester, formatAcademicYear } from '../types'
import type { QuickLink } from './dashboard-ui'
import { DashboardSection, PageHeading, QuickLinks } from './dashboard-ui'
import { TEACHER_LINK_HREFS, TeacherSection } from './TeacherSection'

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

/** Рольові переходи; особисті викладацькі живуть у `TeacherSection`. */
function linksForRole(role: UserRole): QuickLink[] {
  switch (role) {
    case 'SCHEDULE_DISPATCHER':
      return DISPATCHER_LINKS
    case 'HEAD_OF_DEPARTMENT':
    case 'DEPUTY_DIRECTOR':
    case 'DIRECTOR':
      return MANAGEMENT_LINKS
    default:
      return []
  }
}

/**
 * Кабінет ролей без власного дашборду (викладач, диспетчер, керівництво).
 * Роль TEACHER бачить лише викладацький блок; решта — рольові переходи,
 * а з карткою викладача ще й блок «Як викладач» під ними.
 */
export function DefaultDashboard({ role, teaches }: { role: UserRole; teaches: boolean }) {
  // Завідувач бачить групи закріплених спеціальностей і без картки викладача.
  const { data: groups = [] } = useMyGroups(role === 'HEAD_OF_DEPARTMENT' && !teaches)

  const links = linksForRole(role).filter(link => {
    // Із викладацьким блоком особисті переходи вже є в ньому — не дублюємо.
    if (teaches && TEACHER_LINK_HREFS.has(link.href)) return false
    if (link.href === '/my-group') return groups.length > 0
    return true
  })

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title="Головна"
        context={`${USER_ROLE_LABELS[role]} · ${formatAcademicYear(currentAcademicYear())} н. р., ${currentSemester()} семестр`}
      />

      {links.length > 0 && (
        <DashboardSection title="Швидкі переходи">
          <QuickLinks links={links} />
        </DashboardSection>
      )}

      {teaches && <TeacherSection role={role} standalone={role === 'TEACHER'} />}
    </div>
  )
}
