'use client'

import { Fragment, useMemo, useRef, useState } from 'react'

import { ChevronDown, ChevronRight, FileSpreadsheet, Loader2, Search } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { cn } from '@/lib/utils'

import { useTeacherLoadImportCommit, useTeacherLoadImportPreview } from '../api'
import type {
	TariffDiplomaChange,
	TariffDiplomaPlan,
	TariffMatchStatus,
	TariffPreviewRow,
	TariffSplitPlan,
	TeacherLoadImportCommitPayload,
	TeacherLoadImportCommitResult,
	TeacherLoadImportPreview
} from '../types'

// ─── Статуси ──────────────────────────────────────────────────────────────────

type Tone = 'ok' | 'warn' | 'error' | 'muted'

const STATUS_META: Record<TariffMatchStatus, { label: string; tone: Tone; hint: string }> = {
	MATCHED: { label: 'Буде призначено', tone: 'ok', hint: 'Записи знайдено й вільні' },
	CONFLICT: {
		label: 'Інший викладач',
		tone: 'warn',
		hint: 'У системі вже призначено іншого викладача — позначте, щоб замінити'
	},
	SUBGROUPS: {
		label: 'Підгрупи / по групах',
		tone: 'ok',
		hint: 'Кілька викладачів однієї дисципліни — буде розкладено по підгрупах або групах'
	},
	SHARED: {
		label: 'Кілька викладачів',
		tone: 'warn',
		hint: 'На ті самі записи претендують кілька викладачів (підгрупи, мови по групах)'
	},
	AMBIGUOUS: {
		label: 'Неоднозначно',
		tone: 'warn',
		hint: 'Назва підходить до кількох дисциплін'
	},
	ALREADY_ASSIGNED: { label: 'Вже призначено', tone: 'muted', hint: 'Змін не потрібно' },
	SECONDARY: {
		label: 'Частина дисципліни',
		tone: 'muted',
		hint: 'Курсові/консультації/практичні при іншому основному викладачі'
	},
	NON_CURRICULUM: {
		label: 'Позапланове',
		tone: 'muted',
		hint: 'Нормоконтроль та інше — не з РНП, з тарифікації не імпортується'
	},
	DIPLOMA_SUPERVISION: {
		label: 'Керівництво ДП',
		tone: 'ok',
		hint: 'До 16 год на студента (п.20): буде встановлено квоту керівника'
	},
	DIPLOMA_REVIEW: {
		label: 'Рецензування ДП',
		tone: 'warn',
		hint: 'До 2 год на студента (п.20): години зберігаються окремо. Положення КПЕФК передбачає зовнішнього рецензента'
	},
	DIPLOMA_COMMITTEE: {
		label: 'Комісія ДП',
		tone: 'muted',
		hint: 'Години комісії система рахує сама з РНП (0,5 год на студента на члена комісії)'
	},
	DIPLOMA_CONSULTATION: {
		label: 'Консультації ДП',
		tone: 'muted',
		hint: 'Ділять з керівником спільні 16 год на студента — призначаються по студентах у березні'
	},
	VACANT: { label: 'Вакансія', tone: 'muted', hint: 'Години не розписані' },
	NO_WORKING_CURRICULUM: {
		label: 'Немає РНП',
		tone: 'error',
		hint: 'Для групи немає робочого плану на цей рік'
	},
	UNMATCHED: { label: 'Немає в РНП', tone: 'error', hint: 'У РНП груп немає такої дисципліни' },
	TEACHER_NOT_FOUND: { label: 'Викладача не знайдено', tone: 'error', hint: 'ПІБ не знайдено' },
	GROUP_NOT_FOUND: { label: 'Групу не знайдено', tone: 'error', hint: 'Код групи не розпізнано' }
}

type TabId = 'assign' | 'diploma' | 'issues' | 'other'

/** Вкладки з рядками таблиці: кожна групує статуси за тим, що з ними робити. */
const ROW_TABS: {
	id: Exclude<TabId, 'diploma'>
	label: string
	statuses: TariffMatchStatus[]
	empty: string
}[] = [
	{
		id: 'assign',
		label: 'До призначення',
		statuses: ['MATCHED', 'SUBGROUPS', 'CONFLICT', 'SHARED', 'AMBIGUOUS'],
		empty: 'Немає рядків, що потребують призначення'
	},
	{
		id: 'issues',
		label: 'Потребують уваги',
		statuses: ['NO_WORKING_CURRICULUM', 'UNMATCHED', 'TEACHER_NOT_FOUND', 'GROUP_NOT_FOUND'],
		empty: 'Усі рядки зіставлено'
	},
	{
		id: 'other',
		label: 'Без змін',
		statuses: [
			'ALREADY_ASSIGNED',
			'SECONDARY',
			'VACANT',
			'NON_CURRICULUM',
			'DIPLOMA_SUPERVISION',
			'DIPLOMA_REVIEW',
			'DIPLOMA_COMMITTEE',
			'DIPLOMA_CONSULTATION'
		],
		empty: 'Немає рядків'
	}
]

const TONE_CLASS: Record<Tone, string> = {
	ok: 'bg-success-soft text-success border-success/30',
	warn: 'bg-warning-soft text-warning border-warning/30',
	error: 'bg-destructive/10 text-destructive border-destructive/30',
	muted: 'bg-muted text-muted-foreground border-border'
}

/** Рядки, де користувач може щось призначити. */
const ACTIONABLE: ReadonlySet<TariffMatchStatus> = new Set([
	'MATCHED',
	'SUBGROUPS',
	'CONFLICT',
	'SHARED',
	'AMBIGUOUS'
])

/** Автоматично позначаються лише безконфліктні рядки; решта — явним рішенням. */
const AUTO_SELECTED: ReadonlySet<TariffMatchStatus> = new Set(['MATCHED', 'SUBGROUPS'])

type StatusFilter = TariffMatchStatus | 'ALL'

// ─── Вибір ────────────────────────────────────────────────────────────────────

/**
 * Один запис — один викладач: `owners` зберігає, який рядок файлу «володіє»
 * записом. Позначення запису в іншому рядку автоматично знімає його з попереднього.
 */
interface Selection {
	owners: Map<string, number>
	overrideRows: Set<number>
	/** Обрані розкладки по підгрупах/групах (id з preview.splits). */
	splits: Set<string>
	/** Викладачі, яким буде встановлено квоту керівництва ДП. */
	quotas: Set<string>
	/** Викладачі, яким буде збережено години рецензування. */
	reviews: Set<string>
}

const EMPTY_SELECTION: Selection = {
	owners: new Map(),
	overrideRows: new Set(),
	splits: new Set(),
	quotas: new Set(),
	reviews: new Set()
}

function defaultAssignmentIds(row: TariffPreviewRow): string[] {
	if (row.status === 'SHARED' || row.status === 'AMBIGUOUS') {
		return row.candidates
			.filter(c => !c.isConfirmed && c.currentTeacherId !== row.matchedTeacherId)
			.map(c => c.assignmentId)
	}
	return row.selectedAssignmentIds
}

function initialSelection(
	rows: TariffPreviewRow[],
	plans: TariffSplitPlan[],
	diplomaPlans: TariffDiplomaPlan[]
): Selection {
	const owners = new Map<string, number>()
	const overrideRows = new Set<number>()
	const splits = new Set(plans.filter(p => !p.isApplied).map(p => p.id))
	// Нове значення — одразу; відмінне від збереженого — лише явною галочкою.
	const quotas = new Set(
		diplomaPlans.filter(p => p.supervision?.change === 'NEW').map(p => p.teacherId)
	)
	const reviews = new Set(
		diplomaPlans.filter(p => p.review?.change === 'NEW').map(p => p.teacherId)
	)
	for (const row of rows) {
		if (row.status === 'SUBGROUPS') {
			// Рядок може мати й записи поза розкладкою — вільні призначаємо одразу.
			const free = new Set(
				row.candidates.filter(c => c.currentTeacherId === null).map(c => c.assignmentId)
			)
			for (const id of row.selectedAssignmentIds)
				if (free.has(id)) owners.set(id, row.sourceRow)
			if (row.lessonOverrides.length > 0) overrideRows.add(row.sourceRow)
		} else if (AUTO_SELECTED.has(row.status)) {
			for (const id of row.selectedAssignmentIds) owners.set(id, row.sourceRow)
			if (row.lessonOverrides.length > 0) overrideRows.add(row.sourceRow)
		} else if (row.status === 'CONFLICT') {
			// Вільні записи рядка призначаємо одразу; заміна вже призначеного
			// викладача — лише явною галочкою користувача.
			const free = new Set(
				row.candidates.filter(c => c.currentTeacherId === null).map(c => c.assignmentId)
			)
			for (const id of row.selectedAssignmentIds)
				if (free.has(id)) owners.set(id, row.sourceRow)
		}
	}
	return { owners, overrideRows, splits, quotas, reviews }
}

function rowSelectedCount(row: TariffPreviewRow, sel: Selection): number {
	let n = 0
	for (const c of row.candidates) if (sel.owners.get(c.assignmentId) === row.sourceRow) n++
	for (const id of row.splitIds) if (sel.splits.has(id)) n++
	return n + (sel.overrideRows.has(row.sourceRow) ? row.lessonOverrides.length : 0)
}

function buildPayload(
	rows: TariffPreviewRow[],
	plans: TariffSplitPlan[],
	diplomaPlans: TariffDiplomaPlan[],
	academicYear: string,
	sel: Selection
): TeacherLoadImportCommitPayload {
	const bySourceRow = new Map(rows.map(r => [r.sourceRow, r]))
	const resolutions: TeacherLoadImportCommitPayload['resolutions'] = []
	for (const [assignmentId, sourceRow] of sel.owners) {
		const teacherId = bySourceRow.get(sourceRow)?.matchedTeacherId
		if (teacherId) resolutions.push({ sourceRow, assignmentId, teacherId })
	}
	const lessonOverrides: TeacherLoadImportCommitPayload['lessonOverrides'] = []
	for (const sourceRow of sel.overrideRows) {
		const row = bySourceRow.get(sourceRow)
		if (!row?.matchedTeacherId) continue
		for (const o of row.lessonOverrides) {
			lessonOverrides.push({
				sourceRow,
				assignmentId: o.assignmentId,
				teacherId: row.matchedTeacherId,
				lessonTypes: o.lessonTypes
			})
		}
	}
	const splits: TeacherLoadImportCommitPayload['splits'] = plans
		.filter(p => sel.splits.has(p.id) && !p.isApplied)
		.map(p => ({
			workingCurriculumId: p.workingCurriculumId,
			componentTermId: p.componentTermId,
			practicePerGroup: p.practicePerGroup,
			subgroupCount: p.subgroupCount,
			streamTeacherId: p.streamTeacher?.teacherId,
			streamByGroupTeacherIds: p.streamByGroup?.map(t => t.teacherId),
			groups: p.groups.map(g => ({
				groupId: g.groupId,
				teacherIds: g.teachers.map(t => t.teacherId)
			})),
			sourceRows: [...new Set(p.groups.flatMap(g => g.teachers.map(t => t.sourceRow)))]
		}))
	const diploma: NonNullable<TeacherLoadImportCommitPayload['diplomaPlans']> = []
	for (const p of diplomaPlans) {
		const takeSupervision = p.supervision !== null && sel.quotas.has(p.teacherId)
		const maxSupervisions = takeSupervision ? p.supervision?.proposedQuota : undefined
		const plannedHours = takeSupervision ? p.supervision?.plannedHours : undefined
		const reviewHours = p.review && sel.reviews.has(p.teacherId) ? p.review.hours : undefined
		if (maxSupervisions === undefined && reviewHours === undefined) continue
		diploma.push({
			teacherId: p.teacherId,
			maxSupervisions,
			plannedHours,
			reviewHours,
			sourceRows: p.sourceRows
		})
	}
	return diploma.length > 0
		? { resolutions, lessonOverrides, splits, academicYear, diplomaPlans: diploma }
		: { resolutions, lessonOverrides, splits }
}

const fmtHours = (h: number): string => (h === 0 ? '—' : String(Math.round(h * 100) / 100))

// ─── Component ───────────────────────────────────────────────────────────────

interface Props {
	open: boolean
	onOpenChange: (open: boolean) => void
	/** Навчальний рік зі сторінки — підставляється, якщо його немає у файлі. */
	defaultAcademicYear: string
}

export function TariffImportDialog({ open, onOpenChange, defaultAcademicYear }: Props) {
	const inputRef = useRef<HTMLInputElement>(null)
	const [file, setFile] = useState<File | null>(null)
	const [academicYear, setAcademicYear] = useState(defaultAcademicYear)
	const [preview, setPreview] = useState<TeacherLoadImportPreview | null>(null)
	const [selection, setSelection] = useState<Selection>(EMPTY_SELECTION)
	const [filter, setFilter] = useState<StatusFilter>('ALL')
	const [tab, setTab] = useState<TabId | null>(null)
	const [dragOver, setDragOver] = useState(false)
	const [search, setSearch] = useState('')
	const [expanded, setExpanded] = useState<Set<number>>(new Set())
	const [result, setResult] = useState<TeacherLoadImportCommitResult | null>(null)

	const previewMut = useTeacherLoadImportPreview()
	const commitMut = useTeacherLoadImportCommit()

	function reset() {
		setFile(null)
		setPreview(null)
		setSelection(EMPTY_SELECTION)
		setFilter('ALL')
		setTab(null)
		setSearch('')
		setExpanded(new Set())
		setResult(null)
		if (inputRef.current) inputRef.current.value = ''
	}

	function runPreview(f: File) {
		setResult(null)
		previewMut.mutate(
			{ file: f, academicYear: academicYear.trim() || undefined },
			{
				onSuccess: p => {
					setPreview(p)
					setSelection(initialSelection(p.rows, p.splits, p.diplomaPlans))
					setExpanded(new Set())
				}
			}
		)
	}

	function handleFile(f: File | null) {
		setFile(f)
		setPreview(null)
		setTab(null)
		setFilter('ALL')
		if (f) runPreview(f)
	}

	const rows = useMemo(() => preview?.rows ?? [], [preview])
	const plans = useMemo(() => preview?.splits ?? [], [preview])
	const diplomaPlans = useMemo(() => preview?.diplomaPlans ?? [], [preview])
	const planById = useMemo(() => new Map(plans.map(p => [p.id, p])), [plans])

	const countOf = (statuses: readonly TariffMatchStatus[]): number =>
		statuses.reduce((n, s) => n + (preview?.summary.byStatus[s] ?? 0), 0)
	const tabCount = (id: Exclude<TabId, 'diploma'>): number =>
		countOf(ROW_TABS.find(t => t.id === id)?.statuses ?? [])
	// Відкриваємо вкладку, де на користувача чекає робота.
	const defaultTab: TabId =
		tabCount('assign') > 0
			? 'assign'
			: diplomaPlans.length > 0
				? 'diploma'
				: tabCount('issues') > 0
					? 'issues'
					: 'other'
	const activeTab = tab ?? defaultTab
	const activeStatuses = ROW_TABS.find(t => t.id === activeTab)?.statuses

	const visibleRows = useMemo(() => {
		const q = search.trim().toLowerCase()
		return rows.filter(r => {
			if (activeStatuses && !activeStatuses.includes(r.status)) return false
			if (filter !== 'ALL' && r.status !== filter) return false
			if (!q) return true
			return (
				(r.matchedTeacherName ?? r.rawTeacherName).toLowerCase().includes(q) ||
				r.subjectName.toLowerCase().includes(q) ||
				r.groupTokens.some(g => g.toLowerCase().includes(q))
			)
		})
	}, [rows, activeStatuses, filter, search])

	const payload = useMemo(
		() => buildPayload(rows, plans, diplomaPlans, preview?.academicYear ?? '', selection),
		[rows, plans, diplomaPlans, preview, selection]
	)
	const quotaCount =
		payload.diplomaPlans?.filter(p => p.maxSupervisions !== undefined).length ?? 0
	const reviewCount = payload.diplomaPlans?.filter(p => p.reviewHours !== undefined).length ?? 0
	const selectedTotal =
		payload.resolutions.length +
		payload.lessonOverrides.length +
		payload.splits.length +
		quotaCount +
		reviewCount
	const rnpChanges = plans.filter(
		p => selection.splits.has(p.id) && !p.isApplied && p.changesWorkingCurriculum
	).length

	function toggleRow(row: TariffPreviewRow, checked: boolean) {
		setSelection(prev => {
			const owners = new Map(prev.owners)
			const overrideRows = new Set(prev.overrideRows)
			const splits = new Set(prev.splits)
			if (checked) {
				for (const id of defaultAssignmentIds(row)) owners.set(id, row.sourceRow)
				if (row.lessonOverrides.length > 0) overrideRows.add(row.sourceRow)
				for (const id of row.splitIds) if (!planById.get(id)?.isApplied) splits.add(id)
			} else {
				for (const [id, owner] of owners) if (owner === row.sourceRow) owners.delete(id)
				overrideRows.delete(row.sourceRow)
				// Розкладка спільна для всіх її викладачів — знімається для всіх рядків.
				for (const id of row.splitIds) splits.delete(id)
			}
			return { ...prev, owners, overrideRows, splits }
		})
	}

	function toggleCandidate(row: TariffPreviewRow, assignmentId: string, checked: boolean) {
		setSelection(prev => {
			const owners = new Map(prev.owners)
			if (checked) owners.set(assignmentId, row.sourceRow)
			else if (owners.get(assignmentId) === row.sourceRow) owners.delete(assignmentId)
			return { ...prev, owners }
		})
	}

	function toggleOverride(row: TariffPreviewRow, checked: boolean) {
		setSelection(prev => {
			const overrideRows = new Set(prev.overrideRows)
			if (checked) overrideRows.add(row.sourceRow)
			else overrideRows.delete(row.sourceRow)
			return { ...prev, overrideRows }
		})
	}

	function toggleSplit(id: string, checked: boolean) {
		setSelection(prev => {
			const splits = new Set(prev.splits)
			if (checked) splits.add(id)
			else splits.delete(id)
			return { ...prev, splits }
		})
	}

	function toggleDiploma(kind: 'quotas' | 'reviews', teacherId: string, checked: boolean) {
		setSelection(prev => {
			const next = new Set(prev[kind])
			if (checked) next.add(teacherId)
			else next.delete(teacherId)
			return { ...prev, [kind]: next }
		})
	}

	function toggleExpanded(sourceRow: number) {
		setExpanded(prev => {
			const next = new Set(prev)
			if (next.has(sourceRow)) next.delete(sourceRow)
			else next.add(sourceRow)
			return next
		})
	}

	function handleCommit() {
		if (selectedTotal === 0) return
		commitMut.mutate(payload, {
			onSuccess: r => {
				setResult(r)
				// Оновлений стан записів (поточні викладачі) — повторним preview того ж файлу.
				if (file) runPreview(file)
			}
		})
	}

	const rowBySource = useMemo(() => new Map(rows.map(r => [r.sourceRow, r])), [rows])

	return (
		<Dialog
			open={open}
			onOpenChange={o => {
				onOpenChange(o)
				if (!o) reset()
			}}
		>
			<DialogContent className='flex h-[90vh] flex-col gap-0 overflow-hidden p-0 sm:max-w-[min(1240px,96vw)]'>
				<DialogHeader className='px-6 pt-6 pb-4'>
					<DialogTitle>Імпорт тарифікації з Excel</DialogTitle>
					<DialogDescription>
						З файлу береться лише «хто яку дисципліну веде» та дипломне навантаження.
						Години дисциплін система рахує сама за нормами Наказу МОН №686, а
						підтверджені наказом записи не змінюються.
					</DialogDescription>
				</DialogHeader>

				<input
					ref={inputRef}
					type='file'
					accept='.xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel'
					className='hidden'
					onChange={e => handleFile(e.target.files?.[0] ?? null)}
				/>

				{/* ── Крок 1: вибір файлу ── */}
				{!preview && (
					<div className='flex flex-1 items-center justify-center px-6 pb-6'>
						{previewMut.isPending ? (
							<div className='text-muted-foreground flex flex-col items-center gap-3'>
								<Loader2 className='text-primary size-8 animate-spin' />
								<p className='text-sm'>Читання та зіставлення…</p>
							</div>
						) : (
							<div
								onDragOver={e => {
									e.preventDefault()
									setDragOver(true)
								}}
								onDragLeave={() => setDragOver(false)}
								onDrop={e => {
									e.preventDefault()
									setDragOver(false)
									handleFile(e.dataTransfer.files[0] ?? null)
								}}
								className={cn(
									'flex w-full max-w-xl flex-col items-center gap-5 rounded-3xl border-2 border-dashed px-8 py-12 text-center transition-colors',
									dragOver
										? 'border-primary bg-primary-light'
										: 'border-border bg-muted/30'
								)}
							>
								<div className='bg-primary-light text-primary flex size-14 items-center justify-center rounded-2xl'>
									<FileSpreadsheet className='size-7' />
								</div>
								<div className='space-y-1'>
									<p className='font-heading text-lg font-semibold'>
										Перетягніть файл тарифікації
									</p>
									<p className='text-muted-foreground text-sm'>
										.xlsx, аркуш «Тарифікаційний список»
									</p>
								</div>
								<Button onClick={() => inputRef.current?.click()}>
									Обрати файл
								</Button>
								<div className='flex items-center gap-2'>
									<Label
										htmlFor='tariff-year'
										className='text-muted-foreground text-xs'
									>
										Навчальний рік, якщо не вказано у файлі
									</Label>
									<Input
										id='tariff-year'
										value={academicYear}
										onChange={e => setAcademicYear(e.target.value)}
										placeholder='2026-2027'
										className='h-9 w-[130px]'
									/>
								</div>
								{previewMut.isError && (
									<p className='text-destructive text-sm'>
										Не вдалося прочитати файл. Перевірте формат і спробуйте ще
										раз.
									</p>
								)}
							</div>
						)}
					</div>
				)}

				{/* ── Крок 2: перегляд і вибір ── */}
				{preview && (
					<div className='flex min-h-0 flex-1 flex-col gap-4 px-6 pb-5'>
						<div className='bg-muted/50 flex flex-wrap items-center gap-3 rounded-2xl px-4 py-2.5'>
							<FileSpreadsheet className='text-primary size-5 shrink-0' />
							<div className='min-w-0 flex-1'>
								<p className='truncate text-sm font-medium'>
									{file?.name ?? preview.sourceFile}
								</p>
								<p className='text-muted-foreground text-xs'>
									Навчальний рік {preview.academicYear} · рядків у файлі{' '}
									{preview.summary.total}
								</p>
							</div>
							<Button
								variant='outline'
								size='sm'
								disabled={previewMut.isPending || commitMut.isPending}
								onClick={() => inputRef.current?.click()}
							>
								{previewMut.isPending && (
									<Loader2 className='size-4 animate-spin' />
								)}
								Інший файл
							</Button>
						</div>

						{result && (
							<div className='border-success/30 bg-success-soft space-y-1 rounded-2xl border p-3 text-sm'>
								<p className='font-medium'>
									Призначено записів: {result.updated}
									{result.lessonsOverridden > 0 &&
										`, занять практичних/лабораторних: ${result.lessonsOverridden}`}
									{result.splitsApplied > 0 &&
										`, розкладено по підгрупах/групах: ${result.splitsApplied}`}
									{result.diplomaQuotasApplied > 0 &&
										`, квот керівників ДП: ${result.diplomaQuotasApplied}`}
									{result.diplomaReviewsApplied > 0 &&
										`, викладачів з годинами рецензування: ${result.diplomaReviewsApplied}`}
								</p>
								{result.skipped.length > 0 && (
									<details>
										<summary className='text-warning cursor-pointer'>
											Пропущено: {result.skipped.length}
										</summary>
										<ul className='text-muted-foreground mt-1 space-y-0.5 text-xs'>
											{result.skipped.map(s => (
												<li
													key={`${s.sourceRow}-${s.assignmentId ?? 'diploma'}-${s.reason}`}
												>
													Рядок {s.sourceRow}
													{rowBySource.get(s.sourceRow) &&
														` (${rowBySource.get(s.sourceRow)?.subjectName})`}
													: {s.reason}
												</li>
											))}
										</ul>
									</details>
								)}
							</div>
						)}

						{preview.warnings.length > 0 && (
							<ul className='text-warning space-y-0.5 text-xs'>
								{preview.warnings.map(w => (
									<li key={w}>{w}</li>
								))}
							</ul>
						)}

						<Tabs
							value={activeTab}
							onValueChange={v => {
								setTab(v as TabId)
								setFilter('ALL')
							}}
							className='min-h-0 flex-1 gap-4'
						>
							<div className='flex flex-wrap items-center gap-3'>
								<TabsList variant='line' className='h-auto flex-wrap'>
									{(['assign', 'diploma', 'issues', 'other'] as const).map(id => {
										const cfg = ROW_TABS.find(t => t.id === id)
										const label = cfg?.label ?? 'Дипломне навантаження'
										const count = cfg
											? countOf(cfg.statuses)
											: diplomaPlans.length
										return (
											<TabsTrigger
												key={id}
												value={id}
												className='flex-none px-3 py-1.5'
											>
												{label}
												<span
													className={cn(
														'rounded-full px-1.5 text-xs tabular-nums',
														id === 'issues' && count > 0
															? 'bg-destructive/10 text-destructive'
															: 'bg-muted text-muted-foreground'
													)}
												>
													{count}
												</span>
											</TabsTrigger>
										)
									})}
								</TabsList>
								{activeTab !== 'diploma' && (
									<div className='relative ml-auto'>
										<Search className='text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2' />
										<Input
											value={search}
											onChange={e => setSearch(e.target.value)}
											placeholder='Викладач, дисципліна, група'
											className='h-9 w-[260px] pl-8 text-sm'
										/>
									</div>
								)}
							</div>

							{ROW_TABS.map(cfg => {
								const present = cfg.statuses.filter(
									s => (preview.summary.byStatus[s] ?? 0) > 0
								)
								return (
									<TabsContent
										key={cfg.id}
										value={cfg.id}
										className='min-h-0 flex-1 flex-col gap-3 data-[state=active]:flex'
									>
										{present.length > 1 && (
											<div className='flex flex-wrap items-center gap-1.5'>
												<FilterChip
													active={filter === 'ALL'}
													onClick={() => setFilter('ALL')}
													label={`Усі · ${countOf(cfg.statuses)}`}
													tone='muted'
												/>
												{present.map(s => (
													<FilterChip
														key={s}
														active={filter === s}
														onClick={() => setFilter(s)}
														label={`${STATUS_META[s].label} · ${preview.summary.byStatus[s]}`}
														tone={STATUS_META[s].tone}
														title={STATUS_META[s].hint}
													/>
												))}
											</div>
										)}
										<div className='border-border min-h-0 flex-1 overflow-auto rounded-2xl border'>
											<table className='w-full text-sm'>
												<thead className='bg-muted/95 text-muted-foreground sticky top-0 z-10 text-xs backdrop-blur'>
													<tr className='text-left'>
														<th className='w-8 px-2 py-2' />
														<th className='w-12 px-2 py-2'>Ряд.</th>
														<th className='px-2 py-2'>Викладач</th>
														<th className='px-2 py-2'>Дисципліна</th>
														<th className='px-2 py-2'>Групи</th>
														<th
															className='px-2 py-2 text-right'
															title='Аудиторні / Практичні+Лабораторні / Всього'
														>
															Ауд. / Пр. / Всього
														</th>
														<th className='px-2 py-2'>Статус</th>
													</tr>
												</thead>
												<tbody>
													{activeTab === cfg.id &&
														visibleRows.map(row => (
															<PreviewRow
																key={row.sourceRow}
																row={row}
																selection={selection}
																rowBySource={rowBySource}
																planById={planById}
																onToggleSplit={toggleSplit}
																expanded={expanded.has(
																	row.sourceRow
																)}
																onToggleExpanded={() =>
																	toggleExpanded(row.sourceRow)
																}
																onToggleRow={c => toggleRow(row, c)}
																onToggleCandidate={(id, c) =>
																	toggleCandidate(row, id, c)
																}
																onToggleOverride={c =>
																	toggleOverride(row, c)
																}
															/>
														))}
													{visibleRows.length === 0 && (
														<tr>
															<td
																colSpan={7}
																className='text-muted-foreground py-10 text-center'
															>
																{search || filter !== 'ALL'
																	? 'Немає рядків за цим фільтром'
																	: cfg.empty}
															</td>
														</tr>
													)}
												</tbody>
											</table>
										</div>
									</TabsContent>
								)
							})}

							<TabsContent
								value='diploma'
								className='min-h-0 flex-1 flex-col data-[state=active]:flex'
							>
								<DiplomaTab
									plans={diplomaPlans}
									selection={selection}
									onToggle={toggleDiploma}
								/>
							</TabsContent>
						</Tabs>
					</div>
				)}

				<DialogFooter className='border-border bg-card mx-0 mb-0 items-center gap-3 rounded-none border-t px-6 py-4 sm:justify-between'>
					<div className='flex min-w-0 flex-wrap items-center gap-1.5'>
						{selectedTotal === 0 ? (
							<span className='text-muted-foreground text-sm'>
								{preview
									? 'Нічого не обрано'
									: 'Оберіть файл для попереднього перегляду'}
							</span>
						) : (
							<>
								<SummaryPill
									label='Призначень'
									value={payload.resolutions.length}
								/>
								<SummaryPill
									label='Потокових практичних'
									value={payload.lessonOverrides.length}
								/>
								<SummaryPill label='Розкладок' value={payload.splits.length} />
								<SummaryPill label='Квот керівників ДП' value={quotaCount} />
								<SummaryPill label='Рецензувань' value={reviewCount} />
								{rnpChanges > 0 && (
									<span className='text-warning text-xs'>
										змінить режим розподілу в РНП: {rnpChanges}
									</span>
								)}
							</>
						)}
					</div>
					<div className='flex gap-2'>
						<Button variant='outline' onClick={() => onOpenChange(false)}>
							Закрити
						</Button>
						<Button
							disabled={
								selectedTotal === 0 || commitMut.isPending || previewMut.isPending
							}
							onClick={handleCommit}
						>
							{commitMut.isPending && <Loader2 className='size-4 animate-spin' />}
							Застосувати
						</Button>
					</div>
				</DialogFooter>
			</DialogContent>
		</Dialog>
	)
}

function SummaryPill({ label, value }: { label: string; value: number }) {
	if (value === 0) return null
	return (
		<span className='bg-muted text-muted-foreground rounded-full px-2.5 py-1 text-xs'>
			{label} <span className='text-foreground font-semibold tabular-nums'>{value}</span>
		</span>
	)
}

// ─── Підкомпоненти ────────────────────────────────────────────────────────────

function FilterChip({
	active,
	onClick,
	label,
	tone,
	title
}: {
	active: boolean
	onClick: () => void
	label: string
	tone: Tone
	title?: string
}) {
	return (
		<button
			type='button'
			onClick={onClick}
			title={title}
			className={cn(
				'rounded-full border px-2.5 py-0.5 text-xs transition-colors',
				TONE_CLASS[tone],
				active ? 'ring-primary/50 font-medium ring-2' : 'opacity-80 hover:opacity-100'
			)}
		>
			{label}
		</button>
	)
}

const CHANGE_LABEL: Record<TariffDiplomaChange, string> = {
	NEW: 'нове',
	SAME: 'без змін',
	DIFFERENT: 'відрізняється від збереженого'
}

/**
 * Квоти керівництва та години рецензування кваліфікаційних робіт (Наказ МОН №686, п.20).
 * Комісію й консультації показуємо лише довідково: перше система рахує з РНП, друге
 * входить у спільні 16 год на студента й призначається поштучно.
 */
function DiplomaTab({
	plans,
	selection,
	onToggle
}: {
	plans: TariffDiplomaPlan[]
	selection: Selection
	onToggle: (kind: 'quotas' | 'reviews', teacherId: string, checked: boolean) => void
}) {
	if (plans.length === 0) {
		return (
			<p className='text-muted-foreground py-10 text-center text-sm'>
				У файлі немає дипломного навантаження
			</p>
		)
	}
	return (
		<div className='flex min-h-0 flex-1 flex-col gap-3'>
			<p className='text-muted-foreground text-xs'>
				До 16 год на студента керівнику й консультантам разом, до 2 год рецензенту, до 8
				робіт на керівника (Наказ МОН №686, п.20). У річне навантаження йдуть години як у
				тарифікації: керівництво + загальне керівництво ДП + консультування. Кількість робіт =
				години керівника ÷ 16 з округленням угору. Комісію система рахує сама з РНП.
			</p>
			<div className='border-border min-h-0 flex-1 overflow-auto rounded-2xl border'>
				<table className='w-full text-sm'>
					<thead className='bg-muted/95 text-muted-foreground sticky top-0 z-10 text-xs backdrop-blur'>
						<tr className='text-left'>
							<th className='px-3 py-1.5'>Викладач</th>
							<th className='px-3 py-1.5'>Керівництво (план)</th>
							<th className='px-3 py-1.5'>Рецензування</th>
							<th className='px-3 py-1.5 text-right' title='Рахується системою з РНП'>
								Комісія
							</th>
							<th
								className='px-3 py-1.5 text-right'
								title='Входить у планові години керівництва'
							>
								Консультації
							</th>
						</tr>
					</thead>
					<tbody>
						{plans.map(p => {
							const supervision = p.supervision
							const review = p.review
							const quotaBlocked =
								supervision !== null &&
								supervision.assignedCount > supervision.proposedQuota
							return (
								<tr key={p.teacherId} className='border-border border-t align-top'>
									<td className='px-3 py-2'>
										<p className='font-medium'>{p.teacherName}</p>
										{p.warnings.map(w => (
											<p key={w} className='text-warning text-xs'>
												{w}
											</p>
										))}
									</td>
									<td className='px-3 py-2'>
										{supervision ? (
											<label className='flex items-start gap-2'>
												<Checkbox
													checked={selection.quotas.has(p.teacherId)}
													disabled={
														supervision.change === 'SAME' ||
														quotaBlocked
													}
													onCheckedChange={v =>
														onToggle('quotas', p.teacherId, v === true)
													}
												/>
												<span>
													<span className='font-mono'>
														{fmtHours(supervision.plannedHours)}
													</span>{' '}
													год
													<span className='text-muted-foreground text-xs'>
														{' '}
														· {supervision.proposedQuota} робіт
													</span>
													{(supervision.generalHours > 0 ||
														supervision.consultationHours > 0) && (
														<span className='text-muted-foreground block text-xs'>
															керівник {fmtHours(supervision.hours)}
															{supervision.generalHours > 0 &&
																` + загальне ${fmtHours(supervision.generalHours)}`}
															{supervision.consultationHours > 0 &&
																` + консультування ${fmtHours(supervision.consultationHours)}`}
														</span>
													)}
													<span className='text-muted-foreground block text-xs'>
														{CHANGE_LABEL[supervision.change]}
														{supervision.currentQuota !== null &&
															` (зараз ${supervision.currentQuota} робіт${
																supervision.currentPlannedHours !== null
																	? `, ${fmtHours(supervision.currentPlannedHours)} год`
																	: ''
															})`}
													</span>
												</span>
											</label>
										) : (
											<span className='text-muted-foreground'>—</span>
										)}
									</td>
									<td className='px-3 py-2'>
										{review ? (
											<label className='flex items-start gap-2'>
												<Checkbox
													checked={selection.reviews.has(p.teacherId)}
													disabled={review.change === 'SAME'}
													onCheckedChange={v =>
														onToggle('reviews', p.teacherId, v === true)
													}
												/>
												<span>
													<span className='font-mono'>
														{fmtHours(review.hours)}
													</span>{' '}
													год
													<span className='text-muted-foreground block text-xs'>
														{CHANGE_LABEL[review.change]}
														{review.currentHours !== null &&
															` (зараз ${fmtHours(review.currentHours)})`}
													</span>
												</span>
											</label>
										) : (
											<span className='text-muted-foreground'>—</span>
										)}
									</td>
									<td className='text-muted-foreground px-3 py-2 text-right font-mono'>
										{fmtHours(p.committeeHours)}
									</td>
									<td className='text-muted-foreground px-3 py-2 text-right font-mono'>
										{fmtHours(p.consultationHours)}
									</td>
								</tr>
							)
						})}
					</tbody>
				</table>
			</div>
		</div>
	)
}

interface PreviewRowProps {
	row: TariffPreviewRow
	selection: Selection
	rowBySource: Map<number, TariffPreviewRow>
	expanded: boolean
	onToggleExpanded: () => void
	onToggleRow: (checked: boolean) => void
	onToggleCandidate: (assignmentId: string, checked: boolean) => void
	onToggleOverride: (checked: boolean) => void
	planById: Map<string, TariffSplitPlan>
	onToggleSplit: (id: string, checked: boolean) => void
}

function PreviewRow({
	row,
	selection,
	rowBySource,
	expanded,
	onToggleExpanded,
	onToggleRow,
	onToggleCandidate,
	onToggleOverride,
	planById,
	onToggleSplit
}: PreviewRowProps) {
	const meta = STATUS_META[row.status]
	const actionable = ACTIONABLE.has(row.status) && row.matchedTeacherId !== null
	const selectedCount = rowSelectedCount(row, selection)
	const rowPlans = row.splitIds
		.map(id => planById.get(id))
		.filter((p): p is TariffSplitPlan => p !== undefined)
	// Опис розкладки вже показано структуровано нижче — дублікати з notes прибираємо.
	const notes = row.notes.filter(
		n => !rowPlans.some(p => n.startsWith(`${p.componentName}, ${p.semesterNumber} сем.:`))
	)
	const hasDetails = row.candidates.length > 0 || notes.length > 0 || rowPlans.length > 0
	const teacherName = row.matchedTeacherName ?? (row.rawTeacherName.split('(')[0] ?? '').trim()

	return (
		<Fragment>
			<tr
				className={cn(
					'border-border border-t align-top',
					selectedCount > 0 && 'bg-primary/5'
				)}
			>
				<td className='px-2 py-1.5'>
					{actionable && (
						<Checkbox
							checked={selectedCount > 0}
							onCheckedChange={c => onToggleRow(c === true)}
							aria-label={`Застосувати рядок ${row.sourceRow}`}
						/>
					)}
				</td>
				<td className='text-muted-foreground px-2 py-1.5 text-xs tabular-nums'>
					{row.sourceRow}
				</td>
				<td className='px-2 py-1.5'>{teacherName}</td>
				<td className='px-2 py-1.5'>
					<button
						type='button'
						disabled={!hasDetails}
						onClick={onToggleExpanded}
						className='inline-flex items-start gap-1 text-left disabled:cursor-default'
					>
						{hasDetails &&
							(expanded ? (
								<ChevronDown className='text-muted-foreground mt-0.5 h-3.5 w-3.5 shrink-0' />
							) : (
								<ChevronRight className='text-muted-foreground mt-0.5 h-3.5 w-3.5 shrink-0' />
							))}
						<span>{row.subjectName}</span>
					</button>
				</td>
				<td className='px-2 py-1.5 text-xs whitespace-nowrap'>
					{row.groupTokens.join(', ')}
				</td>
				<td className='text-muted-foreground px-2 py-1.5 text-right text-xs whitespace-nowrap tabular-nums'>
					{fmtHours(row.hours.auditory)} / {fmtHours(row.hours.practical + row.hours.lab)}{' '}
					/ {fmtHours(row.hours.total)}
				</td>
				<td className='px-2 py-1.5'>
					<span
						title={meta.hint}
						className={cn(
							'inline-block rounded-full border px-2 py-0.5 text-xs whitespace-nowrap',
							TONE_CLASS[meta.tone]
						)}
					>
						{meta.label}
					</span>
					{selectedCount > 0 && row.candidates.length > 1 && (
						<span className='text-muted-foreground ml-1.5 text-xs'>
							{selectedCount}/{row.candidates.length + row.lessonOverrides.length}
						</span>
					)}
				</td>
			</tr>

			{expanded && hasDetails && (
				<tr className='bg-muted/30'>
					<td />
					<td colSpan={6} className='space-y-2 px-2 pt-1 pb-3'>
						{notes.length > 0 && (
							<ul className='text-muted-foreground list-disc space-y-0.5 pl-4 text-xs'>
								{notes.map(n => (
									<li key={n}>{n}</li>
								))}
							</ul>
						)}

						{row.candidates.length > 0 && (
							<div className='space-y-1'>
								<p className='text-xs font-medium'>
									Записи навантаження (основний викладач):
								</p>
								{row.candidates.map(c => {
									const owner = selection.owners.get(c.assignmentId)
									const ownerRow =
										owner !== undefined && owner !== row.sourceRow
											? rowBySource.get(owner)
											: undefined
									return (
										<label
											key={c.assignmentId}
											className={cn(
												'flex items-center gap-2 text-xs',
												(c.isConfirmed || !actionable) && 'opacity-60'
											)}
										>
											<Checkbox
												checked={owner === row.sourceRow}
												disabled={c.isConfirmed || !actionable}
												onCheckedChange={v =>
													onToggleCandidate(c.assignmentId, v === true)
												}
											/>
											<span>
												{c.componentName} · {c.semesterNumber} сем. ·{' '}
												{c.groupName ?? 'потік'}
											</span>
											{c.currentTeacherName && (
												<Badge
													variant='outline'
													className={cn(
														'text-[11px]',
														c.currentTeacherId !==
															row.matchedTeacherId && TONE_CLASS.warn
													)}
												>
													зараз: {c.currentTeacherName}
													{c.currentTeacherId !== row.matchedTeacherId &&
														' — буде замінено, якщо позначити'}
												</Badge>
											)}
											{c.isConfirmed && (
												<Badge variant='secondary' className='text-[11px]'>
													підтверджено наказом
												</Badge>
											)}
											{ownerRow && (
												<span className='text-warning'>
													обрано для: {ownerRow.matchedTeacherName} (рядок{' '}
													{ownerRow.sourceRow})
												</span>
											)}
										</label>
									)
								})}
							</div>
						)}

						{rowPlans.map(plan => (
							<SplitPlanBlock
								key={plan.id}
								plan={plan}
								teacherId={row.matchedTeacherId}
								checked={plan.isApplied || selection.splits.has(plan.id)}
								onToggle={v => onToggleSplit(plan.id, v)}
							/>
						))}

						{row.lessonOverrides.length > 0 && (
							<label className='flex items-center gap-2 text-xs'>
								<Checkbox
									checked={selection.overrideRows.has(row.sourceRow)}
									disabled={!actionable}
									onCheckedChange={v => onToggleOverride(v === true)}
								/>
								<span>
									Призначити практичні/лабораторні в {row.lessonOverrides.length}{' '}
									потоковому(их) записі(ах)
								</span>
							</label>
						)}
					</td>
				</tr>
			)}
		</Fragment>
	)
}

/** Розкладка дисципліни між викладачами: хто яку групу/підгрупу веде. */
function SplitPlanBlock({
	plan,
	teacherId,
	checked,
	onToggle
}: {
	plan: TariffSplitPlan
	teacherId: string | null
	checked: boolean
	onToggle: (checked: boolean) => void
}) {
	// Потік за групами — частини потоку відповідають групам, не підгрупам групи.
	const multi = plan.subgroupCount > 1 && plan.streamByGroup === null
	return (
		<div className='border-border bg-background/60 space-y-1 rounded-md border p-2 text-xs'>
			<label className='flex items-center gap-2 font-medium'>
				<Checkbox
					checked={checked}
					disabled={plan.isApplied}
					onCheckedChange={v => onToggle(v === true)}
				/>
				<span>
					{plan.componentName} · {plan.semesterNumber} сем. —{' '}
					{plan.practicePerGroup ? 'практичні по групах' : 'потік'}
					{multi && `, ${plan.subgroupCount} підгрупи`}
				</span>
				{plan.isApplied ? (
					<Badge variant='secondary' className='text-[11px]'>
						вже діє
					</Badge>
				) : (
					plan.changesWorkingCurriculum && (
						<Badge variant='outline' className={cn('text-[11px]', TONE_CLASS.warn)}>
							змінить РНП і перегенерує його навантаження
						</Badge>
					)
				)}
			</label>
			<ul className='text-muted-foreground space-y-0.5 pl-6'>
				{plan.groups.map(g => (
					<li key={g.groupId}>
						<span className='text-foreground'>{g.groupName}:</span>{' '}
						{g.teachers.map((t, i) => (
							<span
								key={t.teacherId}
								className={cn(
									t.teacherId === teacherId && 'text-foreground font-medium'
								)}
							>
								{i > 0 && ', '}
								{multi && `п.${i + 1} — `}
								{t.teacherName}
							</span>
						))}
					</li>
				))}
				{plan.practicePerGroup && plan.streamTeacher && (
					<li>Лекції/СПРС потоку — {plan.streamTeacher.teacherName}</li>
				)}
				{plan.streamByGroup !== null && (
					<li>Потік поділено за групами: кожен викладач веде свою групу повністю</li>
				)}
			</ul>
		</div>
	)
}
