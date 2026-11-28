'use client'

import { useState } from 'react'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'

import {
	Award,
	BarChart3,
	BookCopy,
	BookMarked,
	BookOpenCheck,
	Building2,
	Calendar,
	CalendarRange,
	ChevronDown,
	ClipboardList,
	ClipboardPen,
	DoorOpen,
	FileBadge,
	FileCheck2,
	FileStack,
	FileText,
	GraduationCap,
	LayoutDashboard,
	Library,
	ListChecks,
	MessageSquareText,
	Plane,
	School,
	ScrollText,
	SlidersHorizontal,
	Stamp,
	Trophy,
	UserCheck,
	UserCog,
	UserPlus,
	Users,
	UserSearch,
	UsersRound
} from 'lucide-react'

import { useMyClassroom } from '@/features/classrooms/api'
import { useMyGroups } from '@/features/group-leader/api'
import type { UserRole } from '@/lib/types/user-role.types'
import { cn } from '@/lib/utils'
import { useUser } from '@/store/auth.store'

type PersonalAccessRequirement = 'GROUP_LEADER' | 'CLASSROOM_HEAD' | 'TEACHER_PROFILE'

interface SubItem {
	href: string
	icon: React.ElementType
	label: string
	roles: readonly UserRole[]
	personalAccessRequirement?: PersonalAccessRequirement
}

interface NavItem {
	href: string
	icon: React.ElementType
	label: string
	roles: readonly UserRole[]
	personalAccessRequirement?: PersonalAccessRequirement
	subItems?: SubItem[]
}

const ALL_ROLES: readonly UserRole[] = [
	'STUDENT',
	'TEACHER',
	'SCHEDULE_DISPATCHER',
	'HEAD_OF_DEPARTMENT',
	'DEPUTY_DIRECTOR',
	'DIRECTOR',
	'ADMINISTRATOR'
]

// Ролі, яких бекенд пускає в журнал (ATTENDANCE_ROLES). Керівник без параметрів
// бачить власні пари, тож без профілю викладача сторінка йому нічого не покаже.
const ATTENDANCE_ROLES: readonly UserRole[] = [
	'TEACHER',
	'HEAD_OF_DEPARTMENT',
	'DEPUTY_DIRECTOR',
	'DIRECTOR',
	'ADMINISTRATOR'
]
const MANAGEMENT_ROLES: readonly UserRole[] = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR']
const PRIVILEGED_ROLES: readonly UserRole[] = [...MANAGEMENT_ROLES, 'ADMINISTRATOR']
const STUDENT_FEATURE_ROLES: readonly UserRole[] = ['STUDENT', ...PRIVILEGED_ROLES]
const STUDENT_AND_TEACHER_FEATURE_ROLES: readonly UserRole[] = [
	'STUDENT',
	'TEACHER',
	...PRIVILEGED_ROLES
]
const PERSONAL_TEACHER_ROLES: readonly UserRole[] = ['TEACHER', ...PRIVILEGED_ROLES]
const SCHEDULING_ROLES: readonly UserRole[] = ['SCHEDULE_DISPATCHER', ...PRIVILEGED_ROLES]
const TEACHER_LOAD_ROLES: readonly UserRole[] = [
	'TEACHER',
	'SCHEDULE_DISPATCHER',
	...PRIVILEGED_ROLES
]
const CLASSROOM_ROLES: readonly UserRole[] = ['SCHEDULE_DISPATCHER', ...PRIVILEGED_ROLES]

const NAV_ITEMS: NavItem[] = [
	// Загальне
	{ href: '/dashboard', icon: LayoutDashboard, label: 'Головна', roles: ALL_ROLES },

	// Для студентів
	{
		href: '/electives',
		icon: BookMarked,
		label: 'Вибіркові дисципліни',
		roles: STUDENT_FEATURE_ROLES
	},
	{
		href: '/schedule',
		icon: Calendar,
		label: 'Розклад занять',
		roles: [...STUDENT_AND_TEACHER_FEATURE_ROLES, 'SCHEDULE_DISPATCHER']
	},
	{ href: '/grades', icon: BarChart3, label: 'Успішність', roles: ['STUDENT', 'TEACHER'] },
	{
		href: '/assignments',
		icon: ClipboardList,
		label: 'Завдання',
		roles: STUDENT_AND_TEACHER_FEATURE_ROLES
	},
	{
		href: '/surveys',
		icon: MessageSquareText,
		label: 'Опитування',
		roles: STUDENT_AND_TEACHER_FEATURE_ROLES
	},

	// Для викладачів
	{
		href: '/attendance',
		icon: UserCheck,
		label: 'Відвідуваність',
		roles: ATTENDANCE_ROLES,
		personalAccessRequirement: 'TEACHER_PROFILE'
	},
	{
		// Зведена таблиця «студенти × заняття»: викладач — свої дисципліни,
		// куратор і завідувач — перегляд своїх груп, керівництво — будь-які.
		href: '/journal',
		icon: BookOpenCheck,
		label: 'Журнал групи',
		roles: ATTENDANCE_ROLES
	},
	{
		href: '/my-group',
		icon: Users,
		label: 'Моя група',
		roles: PERSONAL_TEACHER_ROLES,
		personalAccessRequirement: 'GROUP_LEADER'
	},
	{
		href: '/my-classroom',
		icon: DoorOpen,
		label: 'Мій кабінет',
		roles: PERSONAL_TEACHER_ROLES,
		personalAccessRequirement: 'CLASSROOM_HEAD'
	},

	// Для управлінських ролей та диспетчера розкладу
	{ href: '/academic-plans', icon: Library, label: 'Навчальні плани', roles: PRIVILEGED_ROLES },
	{
		href: '/teacher-load',
		icon: BookOpenCheck,
		label: 'Педагогічне навантаження',
		roles: TEACHER_LOAD_ROLES
	},
	{
		href: '/schedule/builder',
		icon: CalendarRange,
		label: 'Конструктор розкладу',
		roles: SCHEDULING_ROLES
	},
	{
		href: '#',
		icon: FileBadge,
		label: 'Генерація дипломів',
		roles: PRIVILEGED_ROLES,
		subItems: [
			{
				href: '/diplomas/generate',
				icon: Stamp,
				label: 'Генерація дипломів',
				roles: PRIVILEGED_ROLES
			},
			{
				href: '/diplomas/templates',
				icon: FileText,
				label: 'Шаблони дипломів',
				roles: PRIVILEGED_ROLES
			},
			{
				href: '/diplomas/reports',
				icon: FileStack,
				label: 'Зведені відомості',
				roles: PRIVILEGED_ROLES
			}
		]
	},
	{
		href: '/academic-groups',
		icon: UsersRound,
		label: 'Навчальні групи',
		roles: [...PRIVILEGED_ROLES, 'SCHEDULE_DISPATCHER']
	},
	{ href: '/rating', icon: Trophy, label: 'Рейтинг успішності', roles: PRIVILEGED_ROLES },
	{
		href: '/credit-recognition',
		icon: FileCheck2,
		label: 'Перезарахування кредитів',
		roles: PRIVILEGED_ROLES
	},
	{
		href: '/academic-mobility',
		icon: Plane,
		label: 'Академічна мобільність',
		roles: PRIVILEGED_ROLES
	},
	{
		href: '#admissions',
		icon: UserPlus,
		label: 'Вступна кампанія',
		roles: PRIVILEGED_ROLES,
		subItems: [
			{ href: '/admissions', icon: BarChart3, label: 'Огляд', roles: PRIVILEGED_ROLES },
			{
				href: '/admissions/applications',
				icon: ListChecks,
				label: 'Список заяв',
				roles: PRIVILEGED_ROLES
			},
			{
				href: '/admissions/settings',
				icon: SlidersHorizontal,
				label: 'Налаштування',
				roles: PRIVILEGED_ROLES
			}
		]
	},

	// Для адміністраторів
	{
		href: '/individual-plans',
		icon: ClipboardPen,
		label: 'Індивідуальні плани',
		roles: PRIVILEGED_ROLES
	},
	{
		href: '/electives/admin',
		icon: BookCopy,
		label: 'ВК — адміністрування',
		roles: PRIVILEGED_ROLES
	},
	{
		href: '/classrooms',
		icon: School,
		label: 'Навчальні кабінети',
		roles: CLASSROOM_ROLES
	},
	{
		href: '/educational-programs',
		icon: ScrollText,
		label: 'Список ОПП',
		roles: PRIVILEGED_ROLES
	},
	{ href: '/users', icon: UserSearch, label: 'Список користувачів', roles: PRIVILEGED_ROLES },
	{
		href: '/students',
		icon: GraduationCap,
		label: 'Список студентів',
		roles: PRIVILEGED_ROLES
	},
	{
		href: '/teachers',
		icon: UserCog,
		label: 'Список викладачів',
		roles: PRIVILEGED_ROLES
	},
	{
		href: '/attestation',
		icon: Award,
		label: 'Атестація викладачів',
		roles: PRIVILEGED_ROLES
	},
	{ href: '/institution', icon: Building2, label: 'Про заклад', roles: PRIVILEGED_ROLES }
]

interface SidebarProps {
	collapsed: boolean
}

export function Sidebar({ collapsed }: SidebarProps) {
	const pathname = usePathname()
	const user = useUser()
	const hasTeacherProfile = user?.teacher != null
	const { data: groups = [] } = useMyGroups(
		hasTeacherProfile || user?.role === 'HEAD_OF_DEPARTMENT'
	)
	const { data: classroom } = useMyClassroom(hasTeacherProfile)
	const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({})

	if (!user) {
		return null
	}

	const isVisible = (
		roles: readonly UserRole[],
		personalAccessRequirement?: PersonalAccessRequirement
	): boolean => {
		if (!roles.includes(user.role)) {
			return false
		}

		switch (personalAccessRequirement) {
			case 'GROUP_LEADER':
				return groups.length > 0
			case 'CLASSROOM_HEAD':
				return classroom != null
			// Викладачеві пункт видно завжди, як і раніше; іншим ролям — лише з профілем.
			case 'TEACHER_PROFILE':
				return user.role === 'TEACHER' || hasTeacherProfile
			default:
				return true
		}
	}

	const toggleGroup = (href: string) => {
		setOpenGroups(prev => ({ ...prev, [href]: !prev[href] }))
	}

	const isGroupActive = (subItems: readonly SubItem[]) =>
		subItems.some(sub => pathname === sub.href)

	const rowClass = (active: boolean, nested = false) =>
		cn(
			'group relative flex w-full items-center rounded-xl text-sm font-medium transition-colors',
			'focus-visible:ring-ring/50 focus-visible:outline-none focus-visible:ring-3',
			nested ? 'h-9 gap-2.5 px-2.5 text-[13px]' : 'h-10 gap-3 px-3',
			collapsed && !nested && 'justify-center px-0',
			active
				? 'bg-primary-light text-primary'
				: 'text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground',
			// Індикатор активного пункту біля краю панелі
			active &&
				!nested &&
				'before:bg-primary before:absolute before:top-1/2 before:-left-3 before:h-5 before:w-1 before:-translate-y-1/2 before:rounded-r-full'
		)

	const iconClass = 'size-[18px] shrink-0'

	return (
		<aside
			className={cn(
				'border-sidebar-border bg-sidebar text-sidebar-foreground relative flex h-full shrink-0 flex-col overflow-hidden border-r transition-[width] duration-200',
				collapsed ? 'w-[72px]' : 'w-68'
			)}
		>
			{/* Logo */}
			<div className='border-sidebar-border flex h-16 shrink-0 items-center border-b px-5'>
				<Link
					href='/dashboard'
					className='focus-visible:ring-ring/50 flex min-w-0 items-center gap-3 rounded-xl focus-visible:outline-none focus-visible:ring-3'
					aria-label='MyKPEFK — головна'
				>
					<div className='flex size-8 shrink-0 items-center justify-center'>
						<Image
							src='/logo-dark.png'
							alt=''
							width={32}
							height={32}
							className='block object-contain dark:hidden'
						/>
						<Image
							src='/logo-light.png'
							alt=''
							width={32}
							height={32}
							className='hidden object-contain dark:block'
						/>
					</div>
					{!collapsed && (
						<span className='font-heading truncate text-base font-semibold tracking-[-0.015em]'>
							My<span className='text-primary'>KPEFK</span>
						</span>
					)}
				</Link>
			</div>

			{/* Main nav */}
			<nav
				aria-label='Основна навігація'
				className='flex-1 scrollbar-none space-y-1 overflow-y-auto px-3 py-4'
			>
				{NAV_ITEMS.map(item => {
					const { href, icon: Icon, label, subItems } = item
					if (!isVisible(item.roles, item.personalAccessRequirement)) {
						return null
					}

					const visibleSubItems =
						subItems?.filter(sub =>
							isVisible(sub.roles, sub.personalAccessRequirement)
						) ?? []
					const hasSubItems = visibleSubItems.length > 0
					if (subItems && !hasSubItems) {
						return null
					}

					const groupActive = isGroupActive(visibleSubItems)
					const isOpen = openGroups[href] ?? groupActive

					// --- Елемент з підпунктами ---
					if (hasSubItems) {
						return (
							<div key={href}>
								<button
									type='button'
									onClick={() => !collapsed && toggleGroup(href)}
									aria-expanded={collapsed ? undefined : isOpen}
									title={label}
									className={rowClass(groupActive && (collapsed || !isOpen))}
								>
									<Icon className={iconClass} strokeWidth={1.75} />
									{!collapsed && (
										<>
											<span className='min-w-0 flex-1 truncate text-left'>
												{label}
											</span>
											<ChevronDown
												strokeWidth={1.75}
												className={cn(
													'size-4 shrink-0 transition-transform duration-200',
													isOpen && 'rotate-180'
												)}
											/>
										</>
									)}
								</button>

								{isOpen && !collapsed && (
									<div className='border-sidebar-border mt-1 ml-[22px] space-y-0.5 border-l pl-2'>
										{visibleSubItems.map(sub => {
											const subActive = pathname === sub.href
											const SubIcon = sub.icon
											return (
												<Link
													key={sub.href}
													href={sub.href}
													title={sub.label}
													aria-current={subActive ? 'page' : undefined}
													className={rowClass(subActive, true)}
												>
													<SubIcon
														className='size-4 shrink-0'
														strokeWidth={1.75}
													/>
													<span className='min-w-0 truncate'>
														{sub.label}
													</span>
												</Link>
											)
										})}
									</div>
								)}
							</div>
						)
					}

					// --- Звичайний елемент ---
					const active = pathname === href
					return (
						<Link
							key={href}
							href={href}
							title={label}
							aria-current={active ? 'page' : undefined}
							className={rowClass(active)}
						>
							<Icon className={iconClass} strokeWidth={1.75} />
							{!collapsed && <span className='min-w-0 truncate'>{label}</span>}
						</Link>
					)
				})}
			</nav>
		</aside>
	)
}
