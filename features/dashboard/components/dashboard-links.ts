'use client'

import {
  Award,
  BarChart3,
  BookMarked,
  BookOpenCheck,
  Building2,
  CalendarDays,
  CalendarRange,
  ClipboardList,
  DoorOpen,
  GraduationCap,
  Library,
  MessageSquareText,
  NotebookPen,
  School,
  Trophy,
  UserCheck,
  UserCog,
  UserPlus,
  UserSearch,
  Users,
} from 'lucide-react'

import { useMyClassroom } from '@/features/classrooms/api'
import { useMyGroups } from '@/features/group-leader/api'
import type { UserRole } from '@/lib/types/user-role.types'

import type { QuickLink } from './dashboard-ui'

/** Ролі, яких бекенд пускає в журнал занять (ATTENDANCE_ROLES). */
export const ATTENDANCE_ROLES: readonly UserRole[] = [
  'TEACHER',
  'HEAD_OF_DEPARTMENT',
  'DEPUTY_DIRECTOR',
  'DIRECTOR',
  'ADMINISTRATOR',
]

const ADMIN_LINKS: QuickLink[] = [
  { href: '/users', label: 'Користувачі', icon: UserSearch },
  { href: '/students', label: 'Студенти', icon: GraduationCap },
  { href: '/teachers', label: 'Викладачі', icon: UserCog },
  { href: '/academic-groups', label: 'Групи', icon: Users },
  { href: '/admissions', label: 'Вступна кампанія', icon: UserPlus },
  { href: '/classrooms', label: 'Кабінети', icon: School },
  { href: '/educational-programs', label: 'Освітні програми', icon: BookMarked },
  { href: '/institution', label: 'Про заклад', icon: Building2 },
  { href: '/schedule/builder', label: 'Конструктор розкладу', icon: CalendarRange },
]

const MANAGEMENT_LINKS: QuickLink[] = [
  { href: '/academic-groups', label: 'Навчальні групи', icon: Users },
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

const TEACHING_FEATURE_ROLES: readonly UserRole[] = [
  'TEACHER',
  'HEAD_OF_DEPARTMENT',
  'DEPUTY_DIRECTOR',
  'DIRECTOR',
  'ADMINISTRATOR',
]

interface TeacherLink extends QuickLink {
  /** Ролі, яким посилання доступне; без поля — усім, хто має картку викладача. */
  roles?: readonly UserRole[]
}

/** Особисті переходи викладача. Набір ролей дзеркалить сайдбар. */
const TEACHER_LINKS: TeacherLink[] = [
  { href: '/schedule', label: 'Розклад занять', icon: CalendarDays },
  { href: '/attendance', label: 'Відвідуваність', icon: UserCheck, roles: ATTENDANCE_ROLES },
  { href: '/journal', label: 'Журнал групи', icon: NotebookPen, roles: ATTENDANCE_ROLES },
  { href: '/grades', label: 'Успішність', icon: BarChart3, roles: ['TEACHER'] },
  { href: '/teacher-load', label: 'Педагогічне навантаження', icon: BookOpenCheck },
  { href: '/assignments', label: 'Завдання', icon: ClipboardList, roles: TEACHING_FEATURE_ROLES },
  {
    href: '/surveys',
    label: 'Опитування',
    icon: MessageSquareText,
    roles: TEACHING_FEATURE_ROLES,
  },
]

const MY_GROUP_LINK: QuickLink = { href: '/my-group', label: 'Моя група', icon: Users }
const MY_CLASSROOM_LINK: QuickLink = { href: '/my-classroom', label: 'Мій кабінет', icon: DoorOpen }

function roleLinks(role: UserRole): QuickLink[] {
  switch (role) {
    case 'ADMINISTRATOR':
      return ADMIN_LINKS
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
 * Єдиний набір швидких переходів головної: рольові розділи + особисті
 * викладацькі (за наявності картки викладача) + «Моя група» / «Мій кабінет»
 * за фактичним закріпленням. Дублікати за `href` прибираються — лишається
 * перший, тож рольовий пункт має пріоритет.
 */
export function useQuickLinks(role: UserRole, teaches: boolean): QuickLink[] {
  // Завідувач бачить групи закріплених спеціальностей і без картки викладача.
  const { data: groups = [] } = useMyGroups(teaches || role === 'HEAD_OF_DEPARTMENT')
  const { data: classroom } = useMyClassroom(teaches)

  const teacherLinks = teaches
    ? TEACHER_LINKS.filter((link) => link.roles == null || link.roles.includes(role))
    : []

  const all: QuickLink[] = [
    ...roleLinks(role),
    ...teacherLinks,
    ...(groups.length > 0 ? [MY_GROUP_LINK] : []),
    ...(classroom != null ? [MY_CLASSROOM_LINK] : []),
  ]

  const seen = new Set<string>()
  return all
    .filter((link) => {
      if (seen.has(link.href)) return false
      seen.add(link.href)
      return true
    })
    .map(({ href, label, icon }) => ({ href, label, icon }))
}
