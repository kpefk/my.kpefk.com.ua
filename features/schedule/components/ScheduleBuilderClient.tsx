'use client'

import { Fragment, useMemo, useState } from 'react'
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  pointerWithin,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  AlertTriangle,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  Copy,
  CopyCheck,
  Download,
  Layers,
  Loader2,
  Lock,
  Pin,
  Plus,
  Settings2,
  Grid2x2Plus,
  MoreHorizontal,
  Trash2,
  Undo2,
} from 'lucide-react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useUser } from '@/store/auth.store'
import { ApiError } from '@/types/api'
import { getCurrentAcademicYear } from '@/lib/academic-year'

import {
  downloadScheduleIcs,
  useAllSchedules,
  useAvailableSubjects,
  useEligibleGroups,
  useGenerateSchedule,
  usePublishSchedule,
  useCreateEntries,
  useDaySchedule,
  usePlacementOptions,
  useSchedule,
  usePracticePeriods,
  useScheduleProgress,
  useSetEntryLock,
  useSetHomeroom,
  useUpdateEntry,
} from '../api'
import { ScheduleNotice } from './schedule-notice'
import {
  BELL_TIMES,
  bellsForShift,
  HOMEROOM_BELL,
  homeroomBellForShift,
  WORKING_DAYS,
  SATURDAY,
  SATURDAY_DAY,
  findPractice,
  isActiveOnDate,
  isVisibleOnParity,
  readBlockingConflicts,
  type BellTime,
  type BlockingConflictDto,
  type EligibleGroupDto,
  type DragPayload,
  type PlacementOptionDto,
  type PracticePeriodDto,
  type ScheduleDto,
  type CrossScheduleEntryDto,
  type ScheduleEntryDto,
  type ScheduleProgressDto,
} from '../types'
import {
  buildPeriodWeeks,
  defaultWeekNumber,
  formatShortDate,
  periodSaturdays,
  toDateOnly,
  type PeriodDay,
} from '../lib/schedule-weeks'
import { ScheduleCell, ScheduleEntryCard } from './schedule-cell'
import {
  SchedulePoolPanel,
  ScheduleProgressBar,
} from './schedule-pool-panel'
import { ScheduleClearDialog } from './schedule-clear-dialog'
import { ScheduleCopyDialog } from './schedule-copy-dialog'
import { ScheduleCopyWeekDialog } from './schedule-copy-week-dialog'
import { SchedulePeriodBar } from './schedule-period-bar'
import { ScheduleSessionPeriodPrompt } from './schedule-session-period-prompt'
import { SchedulePracticeBar } from './schedule-practice-bar'
import { PracticeCellShade, PracticeDayBadge } from './schedule-practice-marks'
import { ScheduleDayGrid } from './schedule-day-grid'
import { ScheduleEntryDialog } from './schedule-entry-dialog'
import { ScheduleGenerateAllDialog } from './schedule-generate-all-dialog'
import { SchedulePublishAllDialog } from './schedule-publish-all-dialog'
import { SchedulePublishBlockedDialog } from './schedule-publish-blocked-dialog'
import { ScheduleSettingsDialog } from './schedule-settings-dialog'
import { ScheduleUndoDialog } from './schedule-undo-dialog'

const DISPATCHER_ROLES = [
  'SCHEDULE_DISPATCHER',
  'DEPUTY_DIRECTOR',
  'DIRECTOR',
  'ADMINISTRATOR',
]

const ALL_GROUPS_SENTINEL = '__all__'
const NO_PRACTICES: PracticePeriodDto[] = []

/**
 * Область розкладу з власною прокруткою: отримує фокус (клік або Tab), після
 * чого стрілки клавіатури гортають таблицю, а не всю сторінку.
 */
/** Стабільний порожній масив: `?? []` давав би новий масив на кожному рендері й скидав useMemo. */
const NO_ENTRIES: ScheduleEntryDto[] = []

const SCROLL_REGION_CLASS =
  'overflow-auto max-h-[calc(100vh-12rem)] rounded-lg border border-border outline-none focus-visible:ring-2 focus-visible:ring-primary/40'

const YEAR_OPTIONS: string[] = (() => {
  const base = new Date().getFullYear()
  return Array.from({ length: 4 }, (_, i) => {
    const y = base - 2 + i
    return `${y}-${y + 1}`
  })
})()

function isSemester2Passed(academicYear: string): boolean {
  const endYear = Number(academicYear.split('-')[1])
  const semester2End = new Date(endYear, 5, 30)
  return new Date() > semester2End
}

/** Семестр навчального року для наскрізного: непарний — 1-й (осінній), парний — 2-й. */
const termOf = (planSemester: number): number => (planSemester % 2 === 1 ? 1 : 2)

export function ScheduleBuilderClient() {
  const user = useUser()
  const canManage = !!user && DISPATCHER_ROLES.includes(user.role)

  const [academicYear, setAcademicYear] = useState(getCurrentAcademicYear())
  const [groupId, setGroupId] = useState('')
  const [semester, setSemester] = useState<number | null>(null)
  // Парність, коли тижнів періоду немає (розклад ще не створено, «Всі групи»).
  const [parityToggle, setParityToggle] = useState<'ODD' | 'EVEN'>('ODD')
  // Обраний тиждень періоду; прив'язаний до розкладу, щоб зміна групи/семестру
  // повертала навігацію на поточний тиждень.
  const [weekPick, setWeekPick] = useState<{ scheduleId: string; number: number } | null>(null)

  // Діалог додавання/редагування
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editEntry, setEditEntry] = useState<ScheduleEntryDto | undefined>()
  const [draftCell, setDraftCell] = useState<{ day: number; slot: number }>()

  const { data: rawGroups, isLoading: groupsLoading } = useEligibleGroups(academicYear)
  const groups = useMemo(() => rawGroups ?? [], [rawGroups])
  const selectedGroup = groups.find((g) => g.groupId === groupId)
  const isAllGroups = groupId === ALL_GROUPS_SENTINEL

  // Розклад складається на 1-й (осінній) і 2-й (весняний) семестр навчального
  // року; наскрізний семестр групи (3, 4…) з її РНП — лише довідково.
  const planSemesters = selectedGroup?.planSemesterNumbers ?? []
  const semesterOptions = [1, 2].filter((t) => planSemesters.some((n) => termOf(n) === t))
  const effectiveSemester = semester ?? semesterOptions[0] ?? 1
  const planSemester = planSemesters.find((n) => termOf(n) === effectiveSemester) ?? null

  // Блокування змін після завершення 2-го семестру.
  const semesterLocked = isSemester2Passed(academicYear)

  const { data: response, isLoading: scheduleLoading } = useSchedule(
    isAllGroups ? '' : groupId,
    academicYear,
    effectiveSemester,
  )
  const schedule = response?.schedule ?? null
  const entries = schedule?.entries ?? NO_ENTRIES

  // Тижні періоду дії: навігація показує сітку тієї парності, до якої належить
  // обраний тиждень, і дати в заголовках днів.
  const period = schedule?.period
  const periodWeeks = useMemo(() => (period ? buildPeriodWeeks(period) : []), [period])
  const weekNumber = Math.min(
    weekPick && weekPick.scheduleId === schedule?.id
      ? weekPick.number
      : defaultWeekNumber(periodWeeks),
    Math.max(1, periodWeeks.length),
  )
  const currentWeek = periodWeeks.at(weekNumber - 1)
  const parityView = currentWeek?.parity ?? parityToggle
  // Субота відкритого тижня: суботні пари прив'язані до дат, тож стовпець
  // показує лише ті, що діють саме цієї суботи. Поза періодом — недоступна.
  const saturdayDate =
    currentWeek && currentWeek.saturday.inPeriod
      ? toDateOnly(currentWeek.saturday.date)
      : null
  const saturdays = useMemo(() => periodSaturdays(periodWeeks), [periodWeeks])

  function showWeek(number: number) {
    if (!schedule) return
    setWeekPick({ scheduleId: schedule.id, number })
  }

  /** Перейти до сусіднього тижня потрібної парності (або перемкнути парність без періоду). */
  function showParity(parity: 'ODD' | 'EVEN') {
    if (!currentWeek) {
      setParityToggle(parity)
      return
    }
    if (currentWeek.parity === parity) return
    showWeek(weekNumber < periodWeeks.length ? weekNumber + 1 : weekNumber - 1)
  }

  const { data: subjects = [] } = useAvailableSubjects(
    isAllGroups ? '' : groupId,
    academicYear,
    effectiveSemester,
    dialogOpen,
  )
  const { data: allSchedules = [], isLoading: allSchedulesLoading } = useAllSchedules(
    academicYear,
    isAllGroups,
  )

  const generateMut = useGenerateSchedule()
  const publishMut = usePublishSchedule()
  const homeroomMut = useSetHomeroom()
  const lockMut = useSetEntryLock()

  // Невеликий поріг, щоб клік по картці заняття не перетворювався на драг.
  const dndSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  )

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [copyOpen, setCopyOpen] = useState(false)
  const [generateAllOpen, setGenerateAllOpen] = useState(false)
  const [undoOpen, setUndoOpen] = useState(false)
  const [blockedConflicts, setBlockedConflicts] = useState<BlockingConflictDto[]>(
    [],
  )
  const [panelTab, setPanelTab] = useState<'auto' | 'manual'>('manual')
  const [clearOpen, setClearOpen] = useState(false)
  const [copyWeekOpen, setCopyWeekOpen] = useState(false)
  // Режим перегляду «Усі групи»: тижнева зведена сітка чи денна (Фаза 7).
  const [allGroupsMode, setAllGroupsMode] = useState<'week' | 'day'>('week')
  const [dayOfWeek, setDayOfWeek] = useState(1)
  const [drag, setDrag] = useState<DragPayload | null>(null)

  const createEntriesMut = useCreateEntries()
  const updateEntryMut = useUpdateEntry()

  const { data: practicePeriods = NO_PRACTICES } = usePracticePeriods(
    isAllGroups ? '' : groupId,
    academicYear,
  )

  const { data: progress, isLoading: progressLoading } = useScheduleProgress(
    isAllGroups ? '' : groupId,
    academicYear,
    effectiveSemester,
    !isAllGroups && !!selectedGroup?.hasWorkingCurriculum,
  )

  // Варіанти розміщення запитуємо лише під час перетягування — це дані
  // «для цієї конкретної пари», поза драгом вони не потрібні.
  const { data: placement } = usePlacementOptions(
    drag === null || isAllGroups
      ? null
      : {
          groupId,
          academicYear,
          semesterNumber: effectiveSemester,
          curriculumComponentTermId:
            drag.source === 'pool'
              ? drag.item.curriculumComponentTermId
              : drag.entry.curriculumComponentTermId,
          lessonType:
            drag.source === 'pool' ? drag.item.lessonType : drag.entry.lessonType,
          weekParity: drag.source === 'pool' ? parityView : drag.entry.weekParity,
          subgroupNumber:
            drag.source === 'grid' ? drag.entry.subgroupNumber : null,
          teacherId:
            drag.source === 'pool'
              ? (drag.item.defaultTeacher?.id ?? null)
              : (drag.entry.teacher?.id ?? null),
          classroomId:
            drag.source === 'grid' ? (drag.entry.classroom?.id ?? null) : null,
          excludeEntryId: drag.source === 'grid' ? drag.entry.id : null,
          saturdayDate,
        },
  )

  // Позиція семестру в році для денної сітки: 1 = осінь, 2 = весна.
  const dayTerm = effectiveSemester
  const { data: daySchedule, isLoading: dayLoading } = useDaySchedule(
    { academicYear, term: dayTerm, dayOfWeek, weekParity: parityView },
    isAllGroups && allGroupsMode === 'day',
  )

  const placementByCell = useMemo(() => {
    const map = new Map<string, PlacementOptionDto>()
    for (const o of placement?.options ?? []) {
      map.set(`${o.dayOfWeek}:${o.slotNumber}`, o)
    }
    return map
  }, [placement])
  const isAdmin = user?.role === 'ADMINISTRATOR'

  const hasConflicts = entries.some((e) => e.conflicts.length > 0)
  // Публікацію блокують лише конфлікти зайнятості викладача/аудиторії —
  // решта конфліктів лишаються попередженнями (узгоджено з backend).
  const hasBlockingConflicts = entries.some((e) => e.hasBlockingConflict)
  const lockedCount = entries.filter((e) => e.isLocked).length

  function toggleLock(entry: ScheduleEntryDto) {
    if (semesterLocked) return
    lockMut.mutate({ entryIds: [entry.id], isLocked: !entry.isLocked })
  }

  /**
   * Кидок у клітинку сітки. З пулу — створюємо заняття (по одному на підгрупу);
   * із сітки — переносимо наявне. Обидва шляхи закріплюють заняття (Фаза 1).
   */
  function handleDragEnd(event: DragEndEvent) {
    const payload = drag
    setDrag(null)
    if (!payload || semesterLocked || !event.over) return

    const target = event.over.data.current as
      | { day: number; slot: number }
      | undefined
    if (!target) return

    const toSaturday = target.day === SATURDAY
    // Без дати суботи (тиждень поза періодом) суботній стовпець вимкнено.
    if (toSaturday && !saturdayDate) return

    if (payload.source === 'grid') {
      const entry = payload.entry
      if (entry.dayOfWeek === target.day && entry.slotNumber === target.slot) {
        return
      }
      // Перенесена на суботу пара стає разовою на суботу цього тижня; у межах
      // суботи пара зберігає свої дати й міняє лише номер пари.
      const dates =
        toSaturday && entry.dayOfWeek !== SATURDAY
          ? { dateFrom: saturdayDate, dateTo: saturdayDate }
          : {}
      updateEntryMut.mutate({
        id: entry.id,
        data: { dayOfWeek: target.day, slotNumber: target.slot, ...dates },
      })
      return
    }

    const item = payload.item
    const count = item.subgroupCount > 1 ? item.subgroupCount : 1
    createEntriesMut.mutate(
      Array.from({ length: count }, (_, i) => ({
        groupId,
        academicYear,
        semesterNumber: effectiveSemester,
        dayOfWeek: target.day,
        slotNumber: target.slot,
        weekParity: toSaturday ? 'EVERY' : parityView,
        ...(toSaturday ? { dateFrom: saturdayDate, dateTo: saturdayDate } : {}),
        lessonType: item.lessonType,
        curriculumComponentTermId: item.curriculumComponentTermId,
        subgroupNumber: count > 1 ? i + 1 : null,
        teacherId: item.defaultTeacher?.id ?? null,
        classroomId: null,
      })),
    )
  }

  function setHomeroomDay(day: number) {
    if (!groupId || semesterLocked) return
    const next = schedule?.homeroomDayOfWeek === day ? null : day
    homeroomMut.mutate({
      groupId,
      academicYear,
      semesterNumber: effectiveSemester,
      dayOfWeek: next,
    })
  }

  // Індекс: `${day}:${slot}` → видимі заняття для обраної парності.
  const cellIndex = useMemo(() => {
    const map = new Map<string, ScheduleEntryDto[]>()
    for (const e of entries) {
      if (e.dayOfWeek === SATURDAY) {
        if (!saturdayDate || !isActiveOnDate(e, saturdayDate)) continue
      } else if (!isVisibleOnParity(e.weekParity, parityView)) continue
      const key = `${e.dayOfWeek}:${e.slotNumber}`
      const arr = map.get(key) ?? []
      arr.push(e)
      map.set(key, arr)
    }
    return map
  }, [entries, parityView, saturdayDate])

  if (!canManage) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-24 gap-4 text-center px-4">
        <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center">
          <Lock size={28} className="text-muted-foreground" />
        </div>
        <div className="space-y-1 max-w-sm">
          <p className="font-semibold">Доступ обмежено</p>
          <p className="text-sm text-muted-foreground">
            Конструктор розкладу доступний диспетчеру розкладу та керівництву.
          </p>
        </div>
      </div>
    )
  }

  function openAdd(day: number, slot: number) {
    if (semesterLocked) return
    setEditEntry(undefined)
    setDraftCell({ day, slot })
    setDialogOpen(true)
  }

  function openEdit(entry: ScheduleEntryDto) {
    if (semesterLocked) return
    setEditEntry(entry)
    setDraftCell(undefined)
    setDialogOpen(true)
  }

  const noWorkingCurriculum =
    !!selectedGroup && !selectedGroup.hasWorkingCurriculum

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      {semesterLocked && (
        <ScheduleNotice tone="info" icon={Lock}>
          2-й семестр навчального року {academicYear} завершено. Зміна розкладу заблокована.
        </ScheduleNotice>
      )}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Конструктор розкладу
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {isAllGroups
              ? `${academicYear} · Всі групи`
              : selectedGroup
                ? `${selectedGroup.groupName} · ${academicYear} · ${effectiveSemester} семестр`
                : 'Автоматичне складання розкладу з робочого навчального плану'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isAdmin && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setSettingsOpen(true)}
              title="Налаштування розкладу (ліміти пар)"
              aria-label="Налаштування розкладу"
            >
              <Settings2 />
            </Button>
          )}
          {groupId && selectedGroup?.hasWorkingCurriculum ? (
            <>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <MoreHorizontal />
                    Ще
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                  {schedule?.undoAvailableAt && (
                    <DropdownMenuItem onSelect={() => setUndoOpen(true)} disabled={semesterLocked}>
                      <Undo2 />
                      Скасувати генерацію
                    </DropdownMenuItem>
                  )}
                  {schedule && (
                    <>
                      <DropdownMenuItem onSelect={() => setCopyOpen(true)} disabled={semesterLocked}>
                        <Copy />
                        Копіювати як шаблон
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => downloadScheduleIcs(groupId, academicYear, effectiveSemester)}
                      >
                        <Download />
                        Експорт у календар (.ics)
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuItem onSelect={() => setGenerateAllOpen(true)} disabled={semesterLocked}>
                    <Layers />
                    Згенерувати всім групам
                  </DropdownMenuItem>
                  {schedule && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        variant="destructive"
                        onSelect={() => setClearOpen(true)}
                        disabled={semesterLocked || entries.length === 0}
                      >
                        <Trash2 />
                        Очистити розклад групи
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  generateMut.mutate({ groupId, academicYear, semesterNumber: effectiveSemester })
                }
                disabled={generateMut.isPending || semesterLocked}
              >
                {generateMut.isPending ? (
                  <Loader2 className="animate-spin" />
                ) : (
                  <Grid2x2Plus />
                )}
                Згенерувати
              </Button>
              {schedule && (
                <Button
                  variant={schedule.status === 'PUBLISHED' ? 'secondary' : 'default'}
                  size="sm"
                  onClick={() =>
                    publishMut.mutate(
                      {
                        id: schedule.id,
                        publish: schedule.status !== 'PUBLISHED',
                      },
                      {
                        onError: (err) => {
                          const conflicts =
                            err instanceof ApiError
                              ? readBlockingConflicts(err.details)
                              : []
                          if (conflicts.length > 0) setBlockedConflicts(conflicts)
                        },
                      },
                    )
                  }
                  disabled={
                    publishMut.isPending ||
                    semesterLocked ||
                    (schedule.status !== 'PUBLISHED' && hasBlockingConflicts)
                  }
                  title={
                    semesterLocked
                      ? '2-й семестр завершено'
                      : schedule.status !== 'PUBLISHED' && hasBlockingConflicts
                        ? 'Зайнятий викладач або аудиторія — виправте перед публікацією'
                        : undefined
                  }
                >
                  <CheckCircle2 />
                  {schedule.status === 'PUBLISHED' ? 'Опубліковано' : 'Опублікувати'}
                </Button>
              )}
            </>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setGenerateAllOpen(true)}
              title={semesterLocked ? '2-й семестр завершено' : 'Згенерувати розклад одразу всім групам'}
              disabled={semesterLocked}
            >
              <Layers />
              Згенерувати всім
            </Button>
          )}
        </div>
      </div>

      {/* ── Filters ── */}
      <div className="flex flex-wrap gap-3 items-end">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Група</label>
          {groupsLoading ? (
            <Skeleton className="h-9 w-[220px]" />
          ) : (
            <Select
              value={groupId || undefined}
              onValueChange={(v) => {
                setGroupId(v)
                setSemester(null)
              }}
            >
              <SelectTrigger className="h-9 min-w-[220px]">
                <SelectValue placeholder="Оберіть групу" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_GROUPS_SENTINEL}>
                  Всі групи
                </SelectItem>
                {groups.map((g) => (
                  <SelectItem key={g.groupId} value={g.groupId}>
                    {g.groupName}
                    {!g.hasWorkingCurriculum && ' (немає РНП)'}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Навчальний рік</label>
          <Select
            value={academicYear}
            onValueChange={(v) => {
              setAcademicYear(v)
              setGroupId('')
              setSemester(null)
            }}
          >
            <SelectTrigger className="h-9 min-w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEAR_OPTIONS.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {semesterOptions.length > 0 && (
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-muted-foreground">Семестр</label>
            <Select
              value={String(effectiveSemester)}
              onValueChange={(v) => setSemester(Number(v))}
            >
              <SelectTrigger className="h-9 min-w-[110px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {semesterOptions.map((t) => {
                  const plan = planSemesters.find((n) => termOf(n) === t)
                  return (
                    <SelectItem key={t} value={String(t)}>
                      {t} семестр{plan !== undefined ? ` (${plan}-й навчання)` : ''}
                    </SelectItem>
                  )
                })}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Перемикач парності — коли немає тижнів періоду (з ними працює навігатор нижче) */}
        {!currentWeek && (
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted-foreground">Тиждень</label>
          <div className="flex rounded-lg border border-border p-0.5 h-9">
            {(['ODD', 'EVEN'] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => showParity(p)}
                className={cn(
                  'px-3 text-sm rounded-md transition-colors',
                  parityView === p
                    ? 'bg-muted text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {p === 'ODD' ? 'Непарний' : 'Парний'}
              </button>
            ))}
          </div>
        </div>
        )}

        {!isAllGroups && schedule && (
          <Button
            variant="outline"
            size="sm"
            className="h-9"
            onClick={() => setCopyWeekOpen(true)}
            disabled={semesterLocked}
            title={
              semesterLocked
                ? '2-й семестр завершено'
                : 'Зробити інший тиждень копією цього (непарний ↔ парний)'
            }
          >
            <CopyCheck className="w-4 h-4" />
            {parityView === 'ODD' ? 'Непарний → парний' : 'Парний → непарний'}
          </Button>
        )}
      </div>

      {!isAllGroups &&
        groupId &&
        selectedGroup?.hasWorkingCurriculum &&
        selectedGroup.educationForm === 'PART_TIME' &&
        !schedule?.period?.isCustom && (
          <ScheduleSessionPeriodPrompt
            key={`${groupId}:${academicYear}:${effectiveSemester}`}
            groupId={groupId}
            groupName={selectedGroup.groupName}
            academicYear={academicYear}
            semesterNumber={effectiveSemester}
            canEdit={canManage && !semesterLocked}
          />
        )}

      {/* period відсутній, якщо бекенд ще старої версії — тоді панель просто не показуємо. */}
      {!isAllGroups && schedule?.period && (
        <SchedulePeriodBar
          schedule={schedule}
          weeks={periodWeeks}
          weekNumber={weekNumber}
          onWeekChange={showWeek}
          canEdit={canManage && !semesterLocked}
        />
      )}

      {!isAllGroups && groupId && selectedGroup?.hasWorkingCurriculum && (
        <SchedulePracticeBar
          groupId={groupId}
          groupName={selectedGroup.groupName}
          academicYear={academicYear}
          planSemesterNumber={planSemester ?? 0}
          periods={practicePeriods}
          canEdit={canManage && !semesterLocked}
          maxSlot={bellsForShift(selectedGroup.shift).length}
        />
      )}

      {/* ── Body ── */}
      {isAllGroups ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-border p-0.5">
              {(
                [
                  { id: 'week' as const, label: 'Тиждень' },
                  { id: 'day' as const, label: 'День' },
                ]
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setAllGroupsMode(m.id)}
                  className={cn(
                    'px-3 h-8 text-sm rounded-md transition-colors',
                    allGroupsMode === m.id
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {m.label}
                </button>
              ))}
            </div>

            {allGroupsMode === 'day' && (
              <div className="inline-flex rounded-lg border border-border p-0.5">
                {WORKING_DAYS.map((d) => (
                  <button
                    key={d.day}
                    type="button"
                    onClick={() => setDayOfWeek(d.day)}
                    className={cn(
                      'px-3 h-8 text-sm rounded-md transition-colors',
                      dayOfWeek === d.day
                        ? 'bg-muted text-foreground'
                        : 'text-muted-foreground hover:text-foreground',
                    )}
                  >
                    {d.short}
                  </button>
                ))}
              </div>
            )}
          </div>

          {allGroupsMode === 'day' ? (
            <ScheduleDayGrid data={daySchedule} isLoading={dayLoading} />
          ) : (
            <AllGroupsView
              groups={groups}
              allSchedules={allSchedules}
              isLoading={allSchedulesLoading}
              academicYear={academicYear}
              semesterLocked={semesterLocked}
            />
          )}
        </div>
      ) : !groupId ? (
        <EmptyHint
          icon={<CalendarRange className="w-10 h-10 opacity-30" />}
          text="Оберіть групу, щоб переглянути або скласти розклад"
        />
      ) : noWorkingCurriculum ? (
        <WarningBanner
          text={
            `Для групи «${selectedGroup?.groupName}» не заповнено робочий навчальний план на ${academicYear}. ` +
            'Спочатку прив’яжіть РНП у розділі «Навчальні плани», потім поверніться сюди.'
          }
        />
      ) : scheduleLoading ? (
        <Skeleton className="h-[420px] w-full" />
      ) : (
        <>
          {response && response.warnings.length > 0 && !schedule && (
            <WarningBanner text={response.warnings.join(' ')} />
          )}

          {!schedule ? (
            <div className="rounded-lg border border-border bg-card p-10 flex flex-col items-center gap-3 text-center">
              {semesterLocked ? (
                <>
                  <Lock className="size-8 text-muted-foreground" strokeWidth={1.5} />
                  <p className="font-medium">2-й семестр завершено</p>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Розклад змінювати не можна, оскільки 2-й семестр навчального року {academicYear} вже пройшов.
                  </p>
                </>
              ) : (
                <>
                  <CalendarDays className="size-8 text-muted-foreground" strokeWidth={1.5} />
                  <p className="font-medium">Розклад ще не складено</p>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Натисніть «Згенерувати», щоб автоматично скласти розклад з РНП та
                    педагогічного навантаження, або додайте заняття вручну.
                  </p>
                  <Button
                    onClick={() =>
                      generateMut.mutate({
                        groupId,
                        academicYear,
                        semesterNumber: effectiveSemester,
                      })
                    }
                    disabled={generateMut.isPending}
                  >
                    {generateMut.isPending ? (
                      <Loader2 className="animate-spin" />
                    ) : (
                      <Grid2x2Plus />
                    )}
                    Згенерувати розклад
                  </Button>
                </>
              )}
            </div>
          ) : (
            <DndContext
              sensors={dndSensors}
              collisionDetection={pointerWithin}
              onDragStart={(e) =>
                setDrag(
                  (e.active.data.current as DragPayload | undefined) ?? null,
                )
              }
              onDragCancel={() => setDrag(null)}
              onDragEnd={handleDragEnd}
            >
              <div className="flex flex-col lg:flex-row gap-4 items-start">
                <div className="min-w-0 flex-1">
                  <ScheduleGrid
                    cellIndex={cellIndex}
                    onAdd={openAdd}
                    onEdit={openEdit}
                    onToggleLock={semesterLocked ? undefined : toggleLock}
                    hasConflicts={hasConflicts}
                    hasBlockingConflicts={hasBlockingConflicts}
                    lockedCount={lockedCount}
                    homeroomDay={schedule.homeroomDayOfWeek}
                    onSetHomeroomDay={setHomeroomDay}
                    draggable={!semesterLocked}
                    dragging={drag !== null}
                    placementByCell={placementByCell}
                    bells={bellsForShift(schedule.shift)}
                    homeroomBell={homeroomBellForShift(schedule.shift)}
                    weekDays={currentWeek?.days}
                    saturday={currentWeek?.saturday}
                    practices={practicePeriods}
                  />
                </div>

                <ScheduleSidePanel
                  tab={panelTab}
                  onTabChange={setPanelTab}
                  progress={progress}
                  progressLoading={progressLoading}
                  disabled={semesterLocked}
                  onGenerate={() =>
                    generateMut.mutate({
                      groupId,
                      academicYear,
                      semesterNumber: effectiveSemester,
                    })
                  }
                  generatePending={generateMut.isPending}
                  onOpenGenerateAll={() => setGenerateAllOpen(true)}
                />
              </div>

              <DragOverlay dropAnimation={null}>
                {drag?.source === 'grid' && (
                  <div className="w-52 rounded-lg border border-primary bg-card p-2.5 shadow-lg">
                    <ScheduleEntryCard entry={drag.entry} compact />
                  </div>
                )}
                {drag?.source === 'pool' && (
                  <div className="w-52 rounded-lg border border-primary bg-card p-2.5 shadow-lg text-xs font-medium">
                    {drag.item.subjectName}
                  </div>
                )}
              </DragOverlay>
            </DndContext>
          )}
        </>
      )}

      {dialogOpen && groupId && (
        <ScheduleEntryDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          context={{
            groupId,
            academicYear,
            semesterNumber: effectiveSemester,
            shift: selectedGroup?.shift ?? 1,
          }}
          subjects={subjects}
          entry={editEntry}
          defaultDay={draftCell?.day}
          defaultSlot={draftCell?.slot}
          saturdays={saturdays}
          defaultSaturday={saturdayDate}
        />
      )}

      <ScheduleSettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />

      {generateAllOpen && (
        <ScheduleGenerateAllDialog
          open={generateAllOpen}
          onOpenChange={setGenerateAllOpen}
          academicYear={academicYear}
          defaultSemester={effectiveSemester}
          groups={groups}
        />
      )}

      {schedule && (
        <ScheduleCopyDialog
          open={copyOpen}
          onOpenChange={setCopyOpen}
          fromScheduleId={schedule.id}
          defaultYear={academicYear}
          yearOptions={YEAR_OPTIONS}
        />
      )}

      {blockedConflicts.length > 0 && (
        <SchedulePublishBlockedDialog
          open
          onOpenChange={() => setBlockedConflicts([])}
          conflicts={blockedConflicts}
        />
      )}

      {copyWeekOpen && schedule && (
        <ScheduleCopyWeekDialog
          open={copyWeekOpen}
          onOpenChange={setCopyWeekOpen}
          scheduleId={schedule.id}
          groupName={schedule.groupName}
          entries={entries}
          defaultFrom={parityView}
          onCopied={showParity}
        />
      )}

      {clearOpen && schedule && (
        <ScheduleClearDialog
          open={clearOpen}
          onOpenChange={setClearOpen}
          scheduleId={schedule.id}
          groupName={schedule.groupName}
          totalEntries={entries.length}
          lockedCount={lockedCount}
        />
      )}

      {schedule?.undoAvailableAt && (
        <ScheduleUndoDialog
          open={undoOpen}
          onOpenChange={setUndoOpen}
          scheduleId={schedule.id}
          groupName={schedule.groupName}
          undoAvailableAt={schedule.undoAvailableAt}
        />
      )}
    </div>
  )
}

// ─── Grid ───────────────────────────────────────────────────────────────────

/** Колонки сітки групи: номер пари + Пн–Пт + субота. */
// minmax(0,1fr), а не 1fr: інакше довгий вміст розширює колонку лише в одному
// рядку, і тіло сітки роз'їжджається з шапкою.
const GRID_COLS = 'grid grid-cols-[64px_repeat(6,minmax(0,1fr))]'

/** Клітинка сітки як зона прийому для @dnd-kit. */
function DroppableCell({
  day,
  slot,
  placement,
  dragging,
  disabled = false,
  dashed = false,
  children,
}: {
  day: number
  slot: number
  /** Доступність цієї клітинки для пари, яку зараз тягнуть. */
  placement: PlacementOptionDto | undefined
  dragging: boolean
  /** Клітинка не приймає кидок (субота поза періодом дії). */
  disabled?: boolean
  /** Пунктирна межа — додатковий день (субота). */
  dashed?: boolean
  children: React.ReactNode
}) {
  const { setNodeRef, isOver } = useDroppable({
    id: `cell:${day}:${slot}`,
    data: { day, slot },
    disabled,
  })

  // Підсвічуємо зони лише поки щось тягнуть — інакше сітка рябіє кольорами.
  const showHint = dragging && placement !== undefined
  const blocked = showHint && !placement.available

  return (
    <div
      ref={setNodeRef}
      title={blocked ? placement.blockers.map((b) => b.message).join('\n') : undefined}
      className={cn(
        'p-1.5 border-l border-border transition-colors',
        dashed && 'border-dashed',
        showHint && placement.available && 'bg-primary/5',
        blocked && 'bg-destructive/5',
        isOver && placement?.available && 'ring-2 ring-inset ring-primary/50',
        isOver && blocked && 'ring-2 ring-inset ring-destructive/50',
      )}
    >
      {children}
    </div>
  )
}

function ScheduleGrid({
  cellIndex,
  onAdd,
  onEdit,
  onToggleLock,
  hasConflicts,
  hasBlockingConflicts,
  lockedCount,
  homeroomDay,
  onSetHomeroomDay,
  draggable,
  dragging,
  placementByCell,
  bells,
  homeroomBell,
  weekDays,
  saturday,
  practices,
}: {
  cellIndex: Map<string, ScheduleEntryDto[]>
  onAdd: (day: number, slot: number) => void
  onEdit: (entry: ScheduleEntryDto) => void
  onToggleLock?: (entry: ScheduleEntryDto) => void
  hasConflicts: boolean
  hasBlockingConflicts: boolean
  lockedCount: number
  homeroomDay: number | null
  onSetHomeroomDay: (day: number) => void
  draggable: boolean
  dragging: boolean
  placementByCell: Map<string, PlacementOptionDto>
  /** Дзвінки зміни цієї групи (Фаза 6). */
  bells: BellTime[]
  homeroomBell: BellTime
  /** Дати Пн–Пт обраного тижня періоду; без них заголовки — лише назви днів. */
  weekDays?: PeriodDay[]
  /** Субота обраного тижня; без неї (або поза періодом) стовпець вимкнено. */
  saturday?: PeriodDay
  /** Періоди практики групи: у ці дні/пари заняття не проводяться. */
  practices: PracticePeriodDto[]
}) {
  const saturdayOpen = !!saturday?.inPeriod
  // Практика за датами обраного тижня; без дат тижня (немає періоду) — не показуємо.
  const practiceAt = (day: PeriodDay | undefined, slot: number | null) =>
    day?.inPeriod ? findPractice(practices, toDateOnly(day.date), slot) : undefined
  return (
    <div className="space-y-2">
      {hasBlockingConflicts ? (
        <ScheduleNotice tone="danger">
          Зайнятий викладач або аудиторія (виділено червоним). Поки це не виправлено, розклад не
          опублікувати.
        </ScheduleNotice>
      ) : (
        hasConflicts && (
          <ScheduleNotice>
            Є зауваження (виділено бурштиновим) — ліміт пар, тип чи місткість аудиторії. Публікацію
            вони не блокують.
          </ScheduleNotice>
        )
      )}
      {lockedCount > 0 && (
        <ScheduleNotice tone="info" icon={Pin}>
          Закріплено занять:{' '}
          <span className="font-mono text-foreground tabular-nums">{lockedCount}</span>.
          Перегенерація їх не змінить — зніміть закріплення, якщо хочете, щоб генератор переставив
          їх сам.
        </ScheduleNotice>
      )}
      <div
        tabIndex={0}
        role="region"
        aria-label="Розклад групи — гортайте стрілками клавіатури"
        className={SCROLL_REGION_CLASS}
      >
        <div className="min-w-[960px]">
          {/* Header row */}
          <div className={cn('sticky top-0 z-10 border-b border-border bg-muted', GRID_COLS)}>
            <div className="px-2 py-3 text-xs font-medium text-muted-foreground">Пара</div>
            {WORKING_DAYS.map((d, i) => {
              const date = weekDays?.[i]
              return (
                <div
                  key={d.day}
                  className={cn(
                    'px-2 py-2 text-center border-l border-border',
                    date && !date.inPeriod && 'opacity-50',
                  )}
                  title={date && !date.inPeriod ? 'Поза періодом дії розкладу' : undefined}
                >
                  <div className="text-sm font-medium">{d.long}</div>
                  {date && (
                    <div className="text-xs font-normal text-muted-foreground tabular-nums">
                      {formatShortDate(date.date)}
                      {!date.inPeriod && ' · поза періодом'}
                    </div>
                  )}
                  {(() => {
                    const practice = practiceAt(date, null)
                    return practice && <PracticeDayBadge practice={practice} />
                  })()}
                </div>
              )
            })}
            {/* Субота — додатковий день: пари лише на конкретні суботи. */}
            <div
              className={cn(
                'px-2 py-2 text-center border-l border-dashed border-border',
                !saturdayOpen && 'opacity-50',
              )}
              title={
                saturdayOpen
                  ? 'Додатковий день: пара ставиться на цю суботу або з неї до кінця графіку'
                  : 'Субота поза періодом дії розкладу'
              }
            >
              <div className="text-sm font-medium">{SATURDAY_DAY.long}</div>
              <div className="text-xs font-normal text-muted-foreground tabular-nums">
                {saturday ? formatShortDate(saturday.date) : 'додатковий день'}
                {saturday && !saturday.inPeriod && ' · поза періодом'}
              </div>
              {(() => {
                const practice = practiceAt(saturday, null)
                return practice && <PracticeDayBadge practice={practice} />
              })()}
            </div>
          </div>

          {/* Slot rows */}
          {bells.map((b) => (
            <div key={b.slot} className={cn('border-b border-border', GRID_COLS)}>
              <div className="px-2 py-2 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-sm font-medium tabular-nums">{b.slot}</span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {b.start}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {b.end}
                </span>
              </div>
              {WORKING_DAYS.map((d, i) => {
                const key = `${d.day}:${b.slot}`
                const cellEntries = cellIndex.get(key) ?? []
                return (
                  <DroppableCell
                    key={key}
                    day={d.day}
                    slot={b.slot}
                    placement={placementByCell.get(key)}
                    dragging={dragging}
                  >
                    <PracticeCellShade practice={practiceAt(weekDays?.[i], b.slot)}>
                      <ScheduleCell
                        entries={cellEntries}
                        onAdd={() => onAdd(d.day, b.slot)}
                        onEdit={onEdit}
                        draggable={draggable}
                        onToggleLock={onToggleLock}
                      />
                    </PracticeCellShade>
                  </DroppableCell>
                )
              })}
              <DroppableCell
                day={SATURDAY}
                slot={b.slot}
                placement={placementByCell.get(`${SATURDAY}:${b.slot}`)}
                dragging={dragging}
                disabled={!saturdayOpen}
                dashed
              >
                {saturdayOpen ? (
                  <PracticeCellShade practice={practiceAt(saturday, b.slot)}>
                    <ScheduleCell
                      entries={cellIndex.get(`${SATURDAY}:${b.slot}`) ?? []}
                      onAdd={() => onAdd(SATURDAY, b.slot)}
                      onEdit={onEdit}
                      draggable={draggable}
                      onToggleLock={onToggleLock}
                    />
                  </PracticeCellShade>
                ) : (
                  <div className="h-full min-h-[88px]" />
                )}
              </DroppableCell>
            </div>
          ))}

          {/* Виховна година (ТЗ §3.5) — один фіксований слот на тиждень.
              Клік по дню призначає/прибирає виховну годину для групи. */}
          <div className={cn('bg-muted/20', GRID_COLS)}>
            <div className="px-2 py-2 flex flex-col items-center justify-center text-center">
              <span className="text-xs text-muted-foreground" title="Виховна година">Вих.</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">{homeroomBell.start}</span>
            </div>
            {WORKING_DAYS.map((d) => {
              const active = homeroomDay === d.day
              return (
                <button
                  key={d.day}
                  type="button"
                  onClick={() => onSetHomeroomDay(d.day)}
                  title={
                    active
                      ? 'Прибрати виховну годину з цього дня'
                      : 'Призначити виховну годину на цей день'
                  }
                  className={cn(
                    'p-1.5 border-l border-border flex items-center justify-center gap-1.5 min-h-[48px] transition-colors',
                    active
                      ? 'bg-primary/10 text-primary font-medium'
                      : 'text-muted-foreground/40 hover:bg-muted/40 hover:text-muted-foreground',
                  )}
                >
                  {active ? (
                    <>
                      <CalendarDays className="w-3.5 h-3.5 shrink-0" />
                      <span className="text-xs">Виховна година</span>
                    </>
                  ) : (
                    <span className="text-xs">+ виховна</span>
                  )}
                </button>
              )
            })}
            {/* Виховна година в суботу не призначається. */}
            <div className="border-l border-dashed border-border" />
          </div>
        </div>
      </div>
    </div>
  )
}

// ─── Бічна панель: автоформування / вручну (Фаза 5) ──────────────────────────

function ScheduleSidePanel({
  tab,
  onTabChange,
  progress,
  progressLoading,
  disabled,
  onGenerate,
  generatePending,
  onOpenGenerateAll,
}: {
  tab: 'auto' | 'manual'
  onTabChange: (tab: 'auto' | 'manual') => void
  progress: ScheduleProgressDto | undefined
  progressLoading: boolean
  disabled: boolean
  onGenerate: () => void
  generatePending: boolean
  onOpenGenerateAll: () => void
}) {
  // Лічильник на вкладці — ціла кількість пар, що ще треба поставити: дробовий
  // залишок дають суботні пари, обліковані за кількістю субот.
  const unplacedCount = Math.ceil(progress?.totalRemainingPairs ?? 0)

  return (
    <aside className="w-full lg:w-72 shrink-0 flex flex-col gap-3 rounded-lg border border-border bg-card p-3 lg:sticky lg:top-4 max-h-[70vh] lg:max-h-[calc(100vh-2rem)]">
      <ScheduleProgressBar progress={progress} />

      <div className="inline-flex w-full rounded-lg border border-border p-0.5">
        <button
          type="button"
          onClick={() => onTabChange('auto')}
          className={cn(
            'flex-1 px-2 h-8 text-xs rounded-md transition-colors',
            tab === 'auto'
              ? 'bg-muted text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Автоформування
        </button>
        <button
          type="button"
          onClick={() => onTabChange('manual')}
          className={cn(
            'flex-1 px-2 h-8 text-xs rounded-md transition-colors',
            tab === 'manual'
              ? 'bg-muted text-foreground'
              : 'text-muted-foreground hover:text-foreground',
          )}
        >
          Вручну{unplacedCount > 0 ? ` ${unplacedCount}` : ''}
        </button>
      </div>

      {tab === 'auto' ? (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">
            Генератор розставить пари з РНП автоматично, оминаючи конфлікти
            викладачів і аудиторій. Закріплені заняття лишаться на місці.
          </p>
          <Button
            size="sm"
            className="w-full"
            onClick={onGenerate}
            disabled={disabled || generatePending}
          >
            {generatePending ? (
              <Loader2 className="animate-spin" />
            ) : (
              <Grid2x2Plus />
            )}
            Згенерувати групі
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="w-full"
            onClick={onOpenGenerateAll}
            disabled={disabled}
          >
            <Layers className="w-4 h-4" />
            Масова генерація
          </Button>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <p className="text-xs text-muted-foreground">
            Перетягніть пару в клітинку сітки. Зелені клітинки вільні, червоні —
            зайняті; наведіть, щоб побачити причину.
          </p>
          <div className="min-h-0 flex-1 overflow-y-auto pr-1">
            <SchedulePoolPanel
              progress={progress}
              isLoading={progressLoading}
              disabled={disabled}
            />
          </div>
        </div>
      )}
    </aside>
  )
}

// ─── Small UI ────────────────────────────────────────────────────────────────

function EmptyHint({ icon, text }: { icon: React.ReactNode; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-center text-muted-foreground rounded-lg border border-border">
      {icon}
      <p className="text-sm">{text}</p>
    </div>
  )
}

function WarningBanner({ text }: { text: string }) {
  return (
    <ScheduleNotice>{text}</ScheduleNotice>
  )
}

// ─── All Groups View ──────────────────────────────────────────────────────────

/** Заняття зведеної сітки: DTO + прив'язка до групи. */
type FlatEntry = CrossScheduleEntryDto

function AllGroupsView({
  groups,
  allSchedules,
  isLoading,
  academicYear,
  semesterLocked,
}: {
  groups: EligibleGroupDto[]
  allSchedules: ScheduleDto[]
  isLoading: boolean
  academicYear: string
  semesterLocked: boolean
}) {
  const [parityView, setParityView] = useState<'ODD' | 'EVEN'>('ODD')
  const [publishAllOpen, setPublishAllOpen] = useState(false)
  const [selectedSemester, setSelectedSemester] = useState<number>(1)
  const [addForGroup, setAddForGroup] = useState<string | null>(null)
  const [editEntry, setEditEntry] = useState<FlatEntry | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [draftCell, setDraftCell] = useState<{ day: number; slot: number }>()

  const dialogGroupId = addForGroup ?? editEntry?.groupId ?? ''
  const dialogGroup = groups.find((g) => g.groupId === dialogGroupId)

  const { data: subjects = [] } = useAvailableSubjects(
    dialogGroupId,
    academicYear,
    selectedSemester,
    dialogOpen && (!!addForGroup || !!editEntry),
  )

  // semesterNumber розкладу — семестр навчального року (1 / 2), як і selectedSemester.
  const activeGroups = useMemo(() => {
    const groupIds = new Set<string>()
    for (const g of groups) {
      const hasSchedule = allSchedules.some(
        (s) =>
          s.groupId === g.groupId && s.semesterNumber === selectedSemester && s.entries.length > 0,
      )
      if (hasSchedule) groupIds.add(g.groupId)
    }
    return groups.filter((g) => groupIds.has(g.groupId))
  }, [groups, allSchedules, selectedSemester])

  const flatEntries = useMemo<FlatEntry[]>(() => {
    const result: FlatEntry[] = []
    for (const s of allSchedules) {
      if (s.semesterNumber !== selectedSemester) continue
      for (const e of s.entries) {
        result.push({ ...e, groupId: s.groupId, groupName: s.groupName })
      }
    }
    return result
  }, [allSchedules, selectedSemester])

  // Клітинка група×день×пара може містити кілька занять — по одному на підгрупу.
  const entryIndex = useMemo(() => {
    const map = new Map<string, FlatEntry[]>()
    for (const e of flatEntries) {
      if (!isVisibleOnParity(e.weekParity, parityView)) continue
      const key = `${e.groupId}:${e.dayOfWeek}:${e.slotNumber}`
      const list = map.get(key)
      if (list) list.push(e)
      else map.set(key, [e])
    }
    for (const list of map.values()) {
      list.sort((a, b) => (a.subgroupNumber ?? 0) - (b.subgroupNumber ?? 0))
    }
    return map
  }, [flatEntries, parityView])

  const semesterPositions = [1, 2]

  // Розклади обраного семестру (з заняттями) — саме їх видно в таблиці.
  const semesterSchedules = useMemo(() => {
    return allSchedules.filter(
      (s) => s.semesterNumber === selectedSemester && s.entries.length > 0,
    )
  }, [allSchedules, selectedSemester])
  const drafts = semesterSchedules.filter((s) => s.status !== 'PUBLISHED')
  const publishedCount = semesterSchedules.length - drafts.length

  function openAdd(day: number, slot: number, groupId: string) {
    if (semesterLocked) return
    setEditEntry(null)
    setAddForGroup(groupId)
    setDraftCell({ day, slot })
    setDialogOpen(true)
  }

  function openEdit(entry: FlatEntry) {
    if (semesterLocked) return
    setEditEntry(entry)
    setAddForGroup(null)
    setDraftCell(undefined)
    setDialogOpen(true)
  }

  function handleCloseDialog() {
    setDialogOpen(false)
    setEditEntry(null)
    setAddForGroup(null)
    setDraftCell(undefined)
  }

  const contextGroup = dialogGroup

  if (isLoading) {
    return <Skeleton className="h-104 w-full" />
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-3">
        <Button
          onClick={() => setPublishAllOpen(true)}
          disabled={semesterLocked || drafts.length === 0}
          title={
            semesterLocked
              ? '2-й семестр завершено'
              : drafts.length === 0
                ? 'Усі розклади семестру вже затверджено'
                : 'Опублікувати розклад усіх груп семестру'
          }
        >
          <CheckCircle2 />
          Затвердити всі
          {drafts.length > 0 && (
            <span className="font-mono tabular-nums opacity-80">{drafts.length}</span>
          )}
        </Button>

        {semesterPositions.length > 0 && (
          <Select value={String(selectedSemester)} onValueChange={(v) => setSelectedSemester(Number(v))}>
            <SelectTrigger className="h-8 w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {semesterPositions.map((s) => (
                <SelectItem key={s} value={String(s)}>
                  {s} семестр
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <div className="flex h-8 rounded-lg border border-border p-0.5">
          {(['ODD', 'EVEN'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setParityView(p)}
              className={cn(
                'px-3 text-sm rounded-md transition-colors',
                parityView === p
                  ? 'bg-muted text-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {p === 'ODD' ? 'Непарний' : 'Парний'}
            </button>
          ))}
        </div>

        <span className="ml-auto text-sm text-muted-foreground">
          <span className="font-mono text-foreground tabular-nums">{publishedCount}</span> з{' '}
          <span className="font-mono text-foreground tabular-nums">{activeGroups.length}</span>{' '}
          груп опубліковано
        </span>
      </div>

      {activeGroups.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-border py-16 text-center">
          <CalendarDays className="size-8 text-muted-foreground" strokeWidth={1.5} />
          <p className="font-medium">У {selectedSemester} семестрі ще немає розкладів</p>
          <p className="max-w-sm text-sm text-muted-foreground">
            Згенеруйте розклад усім групам кнопкою «Згенерувати всім» угорі або оберіть окрему групу
          </p>
        </div>
      ) : (
      <div
        tabIndex={0}
        role="region"
        aria-label="Розклад усіх груп — гортайте стрілками клавіатури"
        className={SCROLL_REGION_CLASS}
      >
        <table className="w-full border-collapse text-xs">
          <thead>
            {/* Group headers row */}
            <tr className="bg-muted/50">
              <th
                rowSpan={2}
                className="px-1 py-2 text-center font-medium text-muted-foreground border border-border w-9"
              >
                День
              </th>
              <th
                rowSpan={2}
                className="px-1 py-2 text-center font-medium text-muted-foreground border border-border w-16"
              >
                Час
              </th>
              {activeGroups.map((g) => (
                <th
                  key={g.groupId}
                  colSpan={3}
                  className="border border-border border-l-2 border-l-foreground/20 px-2 py-2 text-center text-sm font-medium"
                >
                  {g.groupName}
                </th>
              ))}
            </tr>
            {/* Sub-headers row: ОК | Ауд. | Викладач */}
            <tr className="bg-muted/30">
              {activeGroups.map((g) => (
                <Fragment key={g.groupId}>
                  <th className="border border-border border-l-2 border-l-foreground/20 px-1.5 py-1 text-left text-[11px] font-medium text-muted-foreground">
                    ОК
                  </th>
                  <th className="px-1.5 py-1 text-[11px] font-medium text-muted-foreground border border-border text-center w-12">
                    Ауд.
                  </th>
                  <th className="px-1.5 py-1 text-[11px] font-medium text-muted-foreground border border-border text-left w-24">
                    Викладач
                  </th>
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {WORKING_DAYS.map((day) => (
              <Fragment key={day.day}>
                {BELL_TIMES.map((bell, bellIdx) => {
                  const entryKey = (gid: string) => `${gid}:${day.day}:${bell.slot}`
                  return (
                    <tr
                      key={`${day.day}:${bell.slot}`}
                      className={cn(
                        'hover:bg-muted/20',
                        bellIdx === 0 && 'border-t-2 border-t-border',
                      )}
                    >
                      {/* Day name cell — rowSpan=4 */}
                      {bellIdx === 0 && (
                        <td
                          rowSpan={BELL_TIMES.length}
                          className="px-1 py-1 text-xs font-medium text-foreground border border-border bg-muted/20 align-middle text-center whitespace-nowrap"
                        >
                          {day.short}
                        </td>
                      )}
                      {/* Time cell — per row */}
                      <td className="px-1 py-1.5 border border-border bg-muted/10 align-top whitespace-nowrap">
                        <div className="font-mono text-xs font-medium tabular-nums">{bell.slot}</div>
                        <div className="font-mono text-[11px] leading-tight text-muted-foreground tabular-nums">
                          {bell.start}
                          <br />
                          {bell.end}
                        </div>
                      </td>
                      {/* Group cells */}
                      {activeGroups.map((g) => {
                        const cellEntries = entryIndex.get(entryKey(g.groupId)) ?? []
                        const blocking = cellEntries.some((e) => e.hasBlockingConflict)
                        const warning = !blocking && cellEntries.some((e) => e.conflicts.length > 0)
                        const addHere = () => openAdd(day.day, bell.slot, g.groupId)
                        // Кожна підгрупа — рядок фіксованої висоти в усіх трьох колонках,
                        // щоб дисципліна, аудиторія й викладач стояли на одній лінії.
                        const ROW = 'flex h-14 flex-col justify-center px-1.5'
                        return (
                          <Fragment key={g.groupId}>
                            {/* ОК — картки занять */}
                            <td
                              className={cn(
                                'border border-border border-l-2 border-l-foreground/20 p-0 align-top',
                                blocking ? 'bg-destructive/5' : warning ? 'bg-warning/5' : '',
                              )}
                            >
                              {cellEntries.length > 0 ? (
                                <div className="flex flex-col divide-y divide-border">
                                  {cellEntries.map((entry) => (
                                    <button
                                      key={entry.id}
                                      type="button"
                                      onClick={() => openEdit(entry)}
                                      title={
                                        entry.conflicts.length
                                          ? entry.conflicts.join('\n')
                                          : 'Натисніть для редагування'
                                      }
                                      className={cn(ROW, 'w-full text-left transition-colors hover:bg-muted/40')}
                                    >
                                      <div className="flex items-start justify-between gap-1">
                                        <span className="line-clamp-2 text-[11px] leading-snug font-medium">
                                          {entry.subjectName}
                                        </span>
                                        <span className="flex shrink-0 items-center gap-1">
                                          {entry.conflicts.length > 0 && (
                                            <AlertTriangle
                                              className={cn(
                                                'size-3',
                                                entry.hasBlockingConflict
                                                  ? 'text-destructive'
                                                  : 'text-warning',
                                              )}
                                              aria-label={
                                                entry.hasBlockingConflict
                                                  ? 'Блокує публікацію'
                                                  : 'Попередження'
                                              }
                                            />
                                          )}
                                          {entry.isLocked && (
                                            <Pin
                                              className="size-3 fill-current text-foreground"
                                              aria-label="Закріплено"
                                            />
                                          )}
                                        </span>
                                      </div>
                                      {entry.subgroupNumber !== null && (
                                        <span className="text-[11px] text-muted-foreground">
                                          {entry.subgroupNumber} підгрупа
                                        </span>
                                      )}
                                    </button>
                                  ))}
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={addHere}
                                  aria-label={`Додати заняття: ${g.groupName}, ${day.short}, ${bell.slot} пара`}
                                  className="flex h-full min-h-14 w-full items-center justify-center text-muted-foreground/20 transition-colors hover:bg-muted/50 hover:text-muted-foreground"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              )}
                            </td>
                            {/* Аудиторія — по рядку на підгрупу */}
                            <td
                              className="border border-border p-0 text-center align-top font-mono text-[11px] tabular-nums"
                              onClick={cellEntries.length === 0 ? addHere : undefined}
                            >
                              <div className="flex flex-col divide-y divide-border">
                                {cellEntries.map((entry) => (
                                  <button
                                    key={entry.id}
                                    type="button"
                                    onClick={() => openEdit(entry)}
                                    className={cn(ROW, 'w-full items-center hover:bg-muted/40')}
                                  >
                                    {entry.classroom?.number ?? (
                                      <span className="text-muted-foreground/50">—</span>
                                    )}
                                  </button>
                                ))}
                              </div>
                            </td>
                            {/* Викладач — по рядку на підгрупу */}
                            <td
                              className="border border-border p-0 align-top text-[11px]"
                              onClick={cellEntries.length === 0 ? addHere : undefined}
                            >
                              <div className="flex flex-col divide-y divide-border">
                                {cellEntries.map((entry) => (
                                  <button
                                    key={entry.id}
                                    type="button"
                                    onClick={() => openEdit(entry)}
                                    className={cn(ROW, 'w-full text-left hover:bg-muted/40')}
                                  >
                                    <span className="truncate">
                                      {entry.teacher?.shortName ?? (
                                        <span className="text-muted-foreground/50">—</span>
                                      )}
                                    </span>
                                  </button>
                                ))}
                              </div>
                            </td>
                          </Fragment>
                        )
                      })}
                    </tr>
                  )
                })}
              </Fragment>
            ))}
            {/* Виховна година row */}
            <tr className="bg-muted/20 border-t-2 border-t-border">
              <td
                className="border border-border px-1 py-1.5 text-center text-xs text-muted-foreground"
                title="Виховна година"
              >
                Вих.
              </td>
              <td className="border border-border px-1 py-1.5 align-top font-mono text-[11px] whitespace-nowrap text-muted-foreground tabular-nums">
                {HOMEROOM_BELL.start}
                <br />
                {HOMEROOM_BELL.end}
              </td>
              {activeGroups.map((g) => {
                const schedule = allSchedules.find(
                  (s) => s.groupId === g.groupId && s.semesterNumber === selectedSemester,
                )
                const homeroomDay = schedule?.homeroomDayOfWeek
                return (
                  <Fragment key={g.groupId}>
                    <td
                      colSpan={3}
                      className="border border-border border-l-2 border-l-foreground/20 px-2 py-2 text-center text-xs"
                    >
                      {homeroomDay ? (
                        <span className="font-medium">
                          {WORKING_DAYS.find((d) => d.day === homeroomDay)?.short}
                        </span>
                      ) : (
                        <span className="text-muted-foreground/30">—</span>
                      )}
                    </td>
                  </Fragment>
                )
              })}
            </tr>
          </tbody>
        </table>
      </div>
      )}

      {/* Entry dialog */}
      {dialogOpen && contextGroup && (
        <ScheduleEntryDialog
          open={dialogOpen}
          onOpenChange={handleCloseDialog}
          context={{
            groupId: contextGroup.groupId,
            academicYear,
            semesterNumber: selectedSemester,
            shift: contextGroup.shift,
          }}
          subjects={subjects}
          entry={editEntry ?? undefined}
          defaultDay={draftCell?.day}
          defaultSlot={draftCell?.slot}
        />
      )}

      {publishAllOpen && (
        <SchedulePublishAllDialog
          open={publishAllOpen}
          onOpenChange={setPublishAllOpen}
          drafts={drafts}
          periodSchedules={semesterSchedules}
        />
      )}
    </div>
  )
}
