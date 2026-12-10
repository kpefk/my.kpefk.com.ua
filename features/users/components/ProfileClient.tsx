'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'
import { useParams, usePathname, useRouter, useSearchParams } from 'next/navigation'

import { Pencil } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { apiGet } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'
import type { ProfileDto, StudentProfileDto, TeacherProfileDto } from '../types'
import { USER_ROLE_LABELS } from '@/lib/types/user-role.types'
import { TeacherProfileEditor } from '@/features/teachers/components/profile/TeacherProfileClient'
import { teacherProfileHref } from '@/features/teachers/types'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth.store'
import { ApiError } from '@/types/api'

// ── Types ──────────────────────────────────────────────────────────
type PageState =
	| { status: 'loading' }
	| { status: 'success'; profile: ProfileDto }
	| { status: 'forbidden' }
	| { status: 'not_found' }
	| { status: 'error'; message: string }

// ── Utilities ──────────────────────────────────────────────────────

function formatDate(value: string | null | undefined): string | null {
	if (!value) return null
	try {
		return new Intl.DateTimeFormat('uk-UA', {
			year: 'numeric',
			month: 'long',
			day: 'numeric'
		}).format(new Date(value))
	} catch {
		return value
	}
}

function getInitials(name: string): string {
	return name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map(p => p[0] ?? '')
		.join('')
		.toUpperCase()
}

function getDisplayName(profile: ProfileDto): string {
	if (profile.teacher) {
		const { lastName, firstName, middleName } = profile.teacher
		return [lastName, firstName, middleName].filter(Boolean).join(' ') || profile.email
	}
	if (profile.student?.personFIO) {
		return profile.student.personFIO
	}
	return profile.email
}

function classifyHttpError(error: unknown): PageState {
	if (error instanceof ApiError) {
		if (error.statusCode === 403) return { status: 'forbidden' }
		if (error.statusCode === 404) return { status: 'not_found' }
	}
	if (!(error instanceof Error)) return { status: 'error', message: 'Невідома помилка' }
	return { status: 'error', message: error.message }
}

// ── UI Primitives ──────────────────────────────────────────────────

/** Фото викладача або ініціали (якщо фото немає чи воно не завантажилось). */
function ProfileAvatar({ name, photoUrl }: { name: string; photoUrl?: string | null }) {
	const [failedUrl, setFailedUrl] = useState<string | null>(null)

	if (photoUrl && failedUrl !== photoUrl) {
		return (
			// eslint-disable-next-line @next/next/no-img-element -- проксі бекенду, next/image тут нічого не дає
			<img
				src={photoUrl}
				alt={name}
				width={64}
				height={64}
				onError={() => setFailedUrl(photoUrl)}
				className='bg-muted size-16 shrink-0 rounded-full object-cover'
			/>
		)
	}

	return (
		<div
			aria-hidden
			className='bg-muted text-muted-foreground flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-medium select-none'
		>
			{getInitials(name)}
		</div>
	)
}

/** Пара мітка + значення. Не рендерується, якщо value порожнє. */
function ProfileField({ label, value }: { label: string; value: React.ReactNode }) {
	if (value === null || value === undefined || value === '') return null
	return (
		<div className='flex min-w-0 flex-col gap-1'>
			<dt className='text-muted-foreground text-xs'>{label}</dt>
			<dd className='text-sm break-words tabular-nums'>{value}</dd>
		</div>
	)
}

/** Картка-секція з заголовком і сіткою полів. `wide` — на всю ширину сітки. */
function ProfileSection({
	title,
	wide = false,
	children
}: {
	title: string
	wide?: boolean
	children: React.ReactNode
}) {
	return (
		<section
			className={cn('border-border bg-card rounded-xl border p-6', wide && 'lg:col-span-2')}
		>
			<h2 className='mb-4 text-base font-medium'>{title}</h2>
			<dl
				className={cn(
					'grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2',
					wide && 'lg:grid-cols-3'
				)}
			>
				{children}
			</dl>
		</section>
	)
}

// ── Skeleton ───────────────────────────────────────────────────────

function ProfileSkeleton() {
	return (
		<div className='space-y-6'>
			<div className='border-border bg-card space-y-6 rounded-xl border p-6'>
				<div className='flex items-center gap-4'>
					<Skeleton className='size-16 shrink-0 rounded-full' />
					<div className='space-y-2'>
						<Skeleton className='h-7 w-72' />
						<Skeleton className='h-4 w-48' />
					</div>
				</div>
				<div className='border-border grid grid-cols-2 gap-4 border-t pt-6 lg:grid-cols-4'>
					{[0, 1, 2, 3].map(j => (
						<div key={j} className='space-y-1'>
							<Skeleton className='h-3 w-20' />
							<Skeleton className='h-4 w-32' />
						</div>
					))}
				</div>
			</div>
			{[0].map(i => (
				<div key={i} className='border-border bg-card space-y-4 rounded-xl border p-6'>
					<Skeleton className='h-5 w-40' />
					<div className='grid grid-cols-2 gap-4'>
						{[0, 1, 2, 3].map(j => (
							<div key={j} className='space-y-1'>
								<Skeleton className='h-3 w-20' />
								<Skeleton className='h-4 w-32' />
							</div>
						))}
					</div>
				</div>
			))}
		</div>
	)
}

// ── Empty / Error states ───────────────────────────────────────────

function EmptyState({
	title,
	description,
	action
}: {
	title: string
	description: string
	action?: React.ReactNode
}) {
	return (
		<div className='flex flex-col items-center justify-center gap-4 px-4 py-24 text-center'>
			<div className='max-w-xs space-y-1'>
				<p className='text-base font-medium'>{title}</p>
				<p className='text-muted-foreground text-sm'>{description}</p>
			</div>
			{action}
		</div>
	)
}

// ── Role-specific sections ─────────────────────────────────────────

function StudentSections({
	student,
	showSensitive
}: {
	student: StudentProfileDto
	showSensitive: boolean
}) {
	return (
		<>
			<ProfileSection title='Навчання' wide>
				<ProfileField label='Навчальна група' value={student.groupName} />
				<ProfileField
					label='Курс'
					value={
						student.courseName ??
						(student.courseId != null ? `${student.courseId} курс` : null)
					}
				/>
				<ProfileField label='Форма навчання' value={student.educationFormName} />
				<ProfileField label='Факультет / підрозділ' value={student.facultyName} />
				<ProfileField label='Спеціальність' value={student.fullSpecialityName} />
				<ProfileField label='Освітня програма' value={student.studyProgramName} />
				<ProfileField label='Кваліфікація' value={student.qualificationGroupName} />
				<ProfileField label='Профіль / спеціалізація' value={student.professionInfo} />
				<ProfileField
					label='Особливість навчання'
					value={
						student.isShortTerm
							? 'Скорочена форма'
							: student.isDualForm
								? 'Дуальна форма'
								: student.isSecondHigher
									? 'Другий вищий'
									: null
					}
				/>
			</ProfileSection>

			<ProfileSection title='Зарахування'>
				<ProfileField
					label='Дата зарахування'
					value={formatDate(student.educationDateBegin)}
				/>
				<ProfileField
					label='Рік набору'
					value={
						student.educationDateBegin
							? String(new Date(student.educationDateBegin).getFullYear())
							: null
					}
				/>
				{student.expelEducationTypeName && (
					<ProfileField label='Статус навчання' value={student.expelEducationTypeName} />
				)}
				{student.academicLeaveTypeName && (
					<ProfileField
						label='Академічна відпустка'
						value={student.academicLeaveTypeName}
					/>
				)}
			</ProfileSection>

			{showSensitive &&
				(student.rnokpp ||
					student.studentTicketSeries ||
					student.passportDocumentSeries) && (
					<ProfileSection title='Документи'>
						<ProfileField label='РНОКПП (ІПН)' value={student.rnokpp} />
						<ProfileField
							label='Студентський квиток'
							value={
								[student.studentTicketSeries, student.studentTicketNumbers]
									.filter(Boolean)
									.join('') || null
							}
						/>
						<ProfileField
							label='Документ, що посвідчує особу'
							value={
								[student.passportDocumentSeries, student.passportDocumentNumbers]
									.filter(Boolean)
									.join(' ') || null
							}
						/>
					</ProfileSection>
				)}
		</>
	)
}

function TeacherSections({ teacher }: { teacher: TeacherProfileDto }) {
	return (
		<>
			{/* Профіль є лише у викладацької картки (має slug). */}
			{teacher.slug && (
				<section className='border-border bg-card flex flex-col gap-3 rounded-xl border p-6 sm:flex-row sm:items-center sm:justify-between lg:col-span-2'>
					<div className='space-y-1'>
						<h2 className='text-base font-medium'>Профіль викладача</h2>
						<p className='text-muted-foreground text-sm'>
							Фото, контакти, освіта з ЄДЕБО, досягнення, публікації та підвищення кваліфікації
						</p>
					</div>
					<Button variant='outline' size='sm' asChild className='shrink-0'>
						<Link href={teacherProfileHref(teacher)}>Відкрити</Link>
					</Button>
				</section>
			)}
			<ProfileSection title='Посада та підрозділ'>
				<ProfileField
					label='Кафедра'
					value={
						teacher.universityFacultyChairFullName ??
						teacher.universityFacultyChairShortName
					}
				/>
				<ProfileField
					label='Факультет / підрозділ'
					value={teacher.universityFacultyFullName ?? teacher.universityFacultyShortName}
				/>
				<ProfileField label='Посада' value={teacher.positionName} />
				<ProfileField label='Місце роботи' value={teacher.positionPlace} />
				{teacher.positionPluralityName &&
					teacher.positionPluralityName !== teacher.positionName && (
						<ProfileField
							label='Посада (сумісництво)'
							value={teacher.positionPluralityName}
						/>
					)}
			</ProfileSection>

			<ProfileSection title='Кваліфікація'>
				<ProfileField label='Спеціальність' value={teacher.profession} />
				<ProfileField label='Вчене звання' value={teacher.rang} />
				<ProfileField label='Кваліфікаційна категорія' value={teacher.skillName} />
				{teacher.dignityNames && (
					<ProfileField label='Відзнаки / ступені' value={teacher.dignityNames} />
				)}
			</ProfileSection>

			<ProfileSection title='Стаж та зайнятість'>
				<ProfileField label='Вид стажу' value={teacher.stageTypeName} />
				<ProfileField
					label='Загальний стаж'
					value={teacher.stage != null ? `${teacher.stage} р.` : null}
				/>
				<ProfileField
					label='Дата прийому на роботу'
					value={formatDate(teacher.dateRecruit)}
				/>
				{teacher.coursesInfo && (
					<ProfileField label='Підвищення кваліфікації' value={teacher.coursesInfo} />
				)}
			</ProfileSection>
		</>
	)
}

// ── Page ───────────────────────────────────────────────────────────

export function ProfileClient() {
	const params = useParams()
	const router = useRouter()
	const pathname = usePathname()
	const searchParams = useSearchParams()
	const id = typeof params.id === 'string' ? params.id : null
	// Вкладка в адресі (?tab=public) — на неї веде «Редагувати» з публічної сторінки.
	const tab = searchParams.get('tab') === 'public' ? 'public' : 'account'
	const setTab = (value: string) => {
		const next = new URLSearchParams(searchParams)
		if (value === 'public') next.set('tab', 'public')
		else next.delete('tab')
		const qs = next.toString()
		router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
	}

	const currentUser = useAuthStore(s => s.user)
	const isHydrated = useAuthStore(s => s.isHydrated)

	const [retryKey, setRetry] = useState(0)
	// Результат прив'язаний до ключа запиту: зміна id/ролі/повтору одразу дає loading
	// без синхронного setState в ефекті
	const [result, setResult] = useState<{ key: string; state: PageState } | null>(null)

	// Визначаємо до fetch, щоб коректно вибрати endpoint
	const isOwnProfile = !!id && !!currentUser && id === currentUser.id
	const requestKey = id && isHydrated ? `${id}:${isOwnProfile}:${retryKey}` : null

	useEffect(() => {
		// AuthGuard гарантує hydrated стан, але явна перевірка захищає від race condition
		if (!requestKey || !id) return

		let cancelled = false

		;(async () => {
			try {
				// Власний профіль — endpoint доступний для всіх авторизованих.
				// Чужий профіль — endpoint потребує ролі ADMINISTRATOR.
				const profile = isOwnProfile
					? await apiGet<ProfileDto>(ENDPOINTS.USERS.PROFILE)
					: await apiGet<ProfileDto>(ENDPOINTS.USERS.BY_ID(id))

				if (!cancelled)
					setResult({ key: requestKey, state: { status: 'success', profile } })
			} catch (err) {
				if (!cancelled) setResult({ key: requestKey, state: classifyHttpError(err) })
			}
		})()

		return () => {
			cancelled = true
		}
	}, [requestKey, id, isOwnProfile])

	const state: PageState = !id
		? { status: 'not_found' }
		: result && result.key === requestKey
			? result.state
			: { status: 'loading' }

	if (state.status === 'loading') {
		return (
			<div className='max-w-6xl p-4 sm:p-6'>
				<ProfileSkeleton />
			</div>
		)
	}

	if (state.status === 'forbidden') {
		return (
			<EmptyState
				title='Доступ заборонено'
				description='У вас немає прав для перегляду цього профілю'
				action={
					<Button variant='outline' size='sm' onClick={() => router.back()}>
						Назад
					</Button>
				}
			/>
		)
	}

	if (state.status === 'not_found') {
		return (
			<EmptyState
				title='Профіль не знайдено'
				description='Користувача з таким ідентифікатором не існує або його було видалено'
				action={
					<Button variant='outline' size='sm' onClick={() => router.back()}>
						Назад
					</Button>
				}
			/>
		)
	}

	if (state.status === 'error') {
		return (
			<EmptyState
				title='Помилка завантаження'
				description={state.message}
				action={
					<Button variant='outline' size='sm' onClick={() => setRetry(k => k + 1)}>
						Спробувати знову
					</Button>
				}
			/>
		)
	}

	const { profile } = state
	const displayName = getDisplayName(profile)
	// Чутливі поля (документи, 2FA) — тільки для власника профілю
	const showSensitive = isOwnProfile

	const personalBirthday = profile.student?.birthday ?? profile.teacher?.birthday
	const personalSex = profile.student?.personSexName ?? profile.teacher?.personSexName
	// Публічний профіль (сторінка /teachers/<slug>) редагує сам викладач у своєму
	// кабінеті. Викладачем може бути й адміністратор чи керівництво — орієнтуємось
	// на прив'язку, не на роль. Без slug (адміністративна картка) профілю немає.
	const publicTeacherId = isOwnProfile && profile.teacher?.slug ? profile.teacher.id : null

	const details = (
		<div className='grid grid-cols-1 gap-6 lg:grid-cols-2'>
			{profile.role === 'STUDENT' && profile.student && (
				<StudentSections student={profile.student} showSensitive={showSensitive} />
			)}
			{profile.teacher && <TeacherSections teacher={profile.teacher} />}
		</div>
	)

	return (
		<div className='max-w-6xl space-y-6 p-4 sm:p-6'>
			<section className='border-border bg-card rounded-xl border p-6'>
				<header className='flex flex-col gap-4 sm:flex-row sm:items-center'>
					<ProfileAvatar name={displayName} photoUrl={profile.teacher?.photoUrl} />

					<div className='min-w-0 flex-1 space-y-1'>
						<h1 className='text-2xl font-medium tracking-tight'>{displayName}</h1>
						<p className='text-muted-foreground flex flex-wrap items-center gap-x-2 text-sm'>
							<span>{USER_ROLE_LABELS[profile.role]}</span>
							<span aria-hidden>·</span>
							<span className='break-all'>{profile.email}</span>
						</p>
					</div>

					{isOwnProfile && (
						<Button
							variant='outline'
							size='sm'
							asChild
							className='shrink-0 self-start sm:self-center'
						>
							<Link href='/settings'>
								<Pencil size={16} strokeWidth={1.5} />
								Редагувати профіль
							</Link>
						</Button>
					)}
				</header>

				<dl className='border-border mt-6 grid grid-cols-1 gap-x-8 gap-y-4 border-t pt-6 sm:grid-cols-2 lg:grid-cols-4'>
					{personalBirthday && (
						<ProfileField
							label='Дата народження'
							value={formatDate(personalBirthday)}
						/>
					)}
					{personalSex && <ProfileField label='Стать' value={personalSex} />}
					<ProfileField label='В системі з' value={formatDate(profile.createdAt)} />
					<ProfileField
						label='Обліковий запис'
						value={
							<span className='inline-flex items-center gap-2'>
								<span
									aria-hidden
									className={cn(
										'size-2 rounded-full',
										profile.isActive
											? 'bg-foreground/70'
											: 'border-muted-foreground/50 border'
									)}
								/>
								{profile.isActive ? 'Активний' : 'Неактивний'}
							</span>
						}
					/>
					{showSensitive && (
						<ProfileField
							label='Двофакторна автентифікація'
							value={profile.isTwoFactorEnabled ? 'Увімкнено' : 'Вимкнено'}
						/>
					)}
				</dl>
			</section>

			{publicTeacherId ? (
				<Tabs value={tab} onValueChange={setTab} className='gap-6'>
					<TabsList>
						<TabsTrigger value='account'>Обліковий запис</TabsTrigger>
						<TabsTrigger value='public'>Публічний профіль</TabsTrigger>
					</TabsList>
					<TabsContent value='account'>{details}</TabsContent>
					<TabsContent value='public'>
						<TeacherProfileEditor teacherId={publicTeacherId} />
					</TabsContent>
				</Tabs>
			) : (
				details
			)}
		</div>
	)
}
