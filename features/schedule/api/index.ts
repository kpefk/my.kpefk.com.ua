'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { api, apiDelete, apiGet, apiPatch, apiPost } from '@/lib/api/client'
import { ApiError } from '@/types/api'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { sortGroups } from '@/lib/group-order'

import { readBlockingConflicts } from '../types'
import type {
  AutoAssignRoomsResultDto,
  AvailableSubjectDto,
  ClearScheduleMode,
  ClearScheduleResultDto,
  CopyWeekResultDto,
  CopyWeekSource,
  CopySchedulePayload,
  CreateEntryPayload,
  CreatePracticePeriodsPayload,
  CreateSubstitutionPayload,
  CrossScheduleEntryDto,
  DayScheduleDto,
  EligibleGroupDto,
  GenerateAllPayload,
  GenerateAllResultDto,
  GenerateSchedulePayload,
  GenerateScheduleResultDto,
  LessonType,
  MassReplacePayload,
  PlacementOptionsDto,
  PracticeOptionsDto,
  PracticePeriodDto,
  PracticePeriodFields,
  PublishManyResultDto,
  ScheduleProgressDto,
  ScheduleDto,
  ScheduleResponseDto,
  ScheduleSettingsDto,
  SetEntryLockPayload,
  SetHomeroomPayload,
  SetSchedulePeriodPayload,
  SwapEntriesPayload,
  UndoGenerationResultDto,
  UpdateEntryPayload,
  UpdateScheduleSettingsPayload,
  WeekParity,
} from '../types'

// ─── Query key factory ────────────────────────────────────────────────────────

export const scheduleKeys = {
  all: ['schedule'] as const,
  allGroups: (academicYear: string) =>
    [...scheduleKeys.all, 'all-groups', academicYear] as const,
  eligibleGroups: (academicYear: string) =>
    [...scheduleKeys.all, 'eligible-groups', academicYear] as const,
  detail: (groupId: string, academicYear: string, semesterNumber: number) =>
    [...scheduleKeys.all, 'detail', groupId, academicYear, semesterNumber] as const,
  availableSubjects: (groupId: string, academicYear: string, semesterNumber: number) =>
    [...scheduleKeys.all, 'available-subjects', groupId, academicYear, semesterNumber] as const,
  settings: () => [...scheduleKeys.all, 'settings'] as const,
  byTeacher: (teacherId: string, academicYear: string, semesterNumber: number) =>
    [...scheduleKeys.all, 'by-teacher', teacherId, academicYear, semesterNumber] as const,
  byClassroom: (classroomId: string, academicYear: string, semesterNumber: number) =>
    [...scheduleKeys.all, 'by-classroom', classroomId, academicYear, semesterNumber] as const,
  audit: (scheduleId: string) => [...scheduleKeys.all, 'audit', scheduleId] as const,
  progress: (groupId: string, academicYear: string, semesterNumber: number) =>
    [...scheduleKeys.all, 'progress', groupId, academicYear, semesterNumber] as const,
  practicePeriods: (groupId: string, academicYear: string) =>
    [...scheduleKeys.all, 'practice-periods', groupId, academicYear] as const,
  practiceOptions: (groupId: string, academicYear: string) =>
    [...scheduleKeys.all, 'practice-options', groupId, academicYear] as const,
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useEligibleGroups(academicYear: string) {
  return useQuery({
    queryKey: scheduleKeys.eligibleGroups(academicYear),
    queryFn: () =>
      apiGet<EligibleGroupDto[]>(
        `${ENDPOINTS.SCHEDULE.ELIGIBLE_GROUPS}?academicYear=${encodeURIComponent(academicYear)}`,
      ),
    select: (data: EligibleGroupDto[]) =>
      sortGroups(data, (g) => ({ name: g.groupName, course: g.course })),
    staleTime: 60_000,
    enabled: academicYear !== '',
  })
}

export function useAllSchedules(academicYear: string, enabled: boolean) {
  return useQuery({
    queryKey: scheduleKeys.allGroups(academicYear),
    queryFn: () =>
      apiGet<ScheduleDto[]>(
        `${ENDPOINTS.SCHEDULE.ALL}?academicYear=${encodeURIComponent(academicYear)}`,
      ),
    staleTime: 30_000,
    enabled: enabled && academicYear !== '',
  })
}

export function useSchedule(
  groupId: string,
  academicYear: string,
  semesterNumber: number,
) {
  return useQuery({
    queryKey: scheduleKeys.detail(groupId, academicYear, semesterNumber),
    queryFn: () =>
      apiGet<ScheduleResponseDto>(
        `${ENDPOINTS.SCHEDULE.BASE}?groupId=${encodeURIComponent(groupId)}` +
          `&academicYear=${encodeURIComponent(academicYear)}` +
          `&semesterNumber=${semesterNumber}`,
      ),
    staleTime: 15_000,
    enabled: groupId !== '' && academicYear !== '',
  })
}

export function useAvailableSubjects(
  groupId: string,
  academicYear: string,
  semesterNumber: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: scheduleKeys.availableSubjects(groupId, academicYear, semesterNumber),
    queryFn: () =>
      apiGet<AvailableSubjectDto[]>(
        `${ENDPOINTS.SCHEDULE.AVAILABLE_SUBJECTS}?groupId=${encodeURIComponent(groupId)}` +
          `&academicYear=${encodeURIComponent(academicYear)}` +
          `&semesterNumber=${semesterNumber}`,
      ),
    staleTime: 60_000,
    enabled: enabled && groupId !== '' && academicYear !== '',
  })
}

/** Прогрес «Заплановано X з Y» + джерело пулу нерозставлених пар. */
export function useScheduleProgress(
  groupId: string,
  academicYear: string,
  semesterNumber: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: scheduleKeys.progress(groupId, academicYear, semesterNumber),
    queryFn: () =>
      apiGet<ScheduleProgressDto>(
        `${ENDPOINTS.SCHEDULE.PROGRESS}?groupId=${encodeURIComponent(groupId)}` +
          `&academicYear=${encodeURIComponent(academicYear)}` +
          `&semesterNumber=${semesterNumber}`,
      ),
    staleTime: 15_000,
    enabled: enabled && groupId !== '' && academicYear !== '',
  })
}

/** Куди можна поставити пару, яку зараз тягне диспетчер. */
export function usePlacementOptions(
  params: {
    groupId: string
    academicYear: string
    semesterNumber: number
    curriculumComponentTermId: string
    lessonType: LessonType
    weekParity: WeekParity
    subgroupNumber?: number | null
    teacherId?: string | null
    classroomId?: string | null
    excludeEntryId?: string | null
    /** Субота відкритого тижня — тоді у варіантах є й суботній стовпець. */
    saturdayDate?: string | null
  } | null,
) {
  const search = params
    ? new URLSearchParams({
        groupId: params.groupId,
        academicYear: params.academicYear,
        semesterNumber: String(params.semesterNumber),
        curriculumComponentTermId: params.curriculumComponentTermId,
        lessonType: params.lessonType,
        weekParity: params.weekParity,
        ...(params.subgroupNumber != null
          ? { subgroupNumber: String(params.subgroupNumber) }
          : {}),
        ...(params.teacherId ? { teacherId: params.teacherId } : {}),
        ...(params.classroomId ? { classroomId: params.classroomId } : {}),
        ...(params.excludeEntryId ? { excludeEntryId: params.excludeEntryId } : {}),
        ...(params.saturdayDate ? { saturdayDate: params.saturdayDate } : {}),
      }).toString()
    : ''

  return useQuery({
    queryKey: [...scheduleKeys.all, 'placement-options', search] as const,
    queryFn: () =>
      apiGet<PlacementOptionsDto>(
        `${ENDPOINTS.SCHEDULE.PLACEMENT_OPTIONS}?${search}`,
      ),
    staleTime: 5_000,
    enabled: params !== null,
  })
}

/** Денна сітка всіх груп: рядки — групи, колонки — пари (Фаза 7). */
export function useDaySchedule(
  params: {
    academicYear: string
    term: number
    dayOfWeek: number
    weekParity: WeekParity
    /** Для суботи — конкретна дата `YYYY-MM-DD`: лише пари цього дня. */
    date?: string | null
  },
  enabled: boolean,
) {
  const search = new URLSearchParams({
    academicYear: params.academicYear,
    term: String(params.term),
    dayOfWeek: String(params.dayOfWeek),
    weekParity: params.weekParity,
    ...(params.date ? { date: params.date } : {}),
  }).toString()

  return useQuery({
    queryKey: [...scheduleKeys.all, 'day', search] as const,
    queryFn: () => apiGet<DayScheduleDto>(`${ENDPOINTS.SCHEDULE.DAY}?${search}`),
    staleTime: 15_000,
    enabled: enabled && params.academicYear !== '',
  })
}

// ─── Mutations ─────────────────────────────────────────────────────────────────

/** Масове очищення розкладу групи. */
/** Протилежний тиждень стає копією обраного (непарний ↔ парний). */
export function useCopyWeek() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ scheduleId, from }: { scheduleId: string; from: CopyWeekSource }) =>
      apiPost<CopyWeekResultDto>(ENDPOINTS.SCHEDULE.COPY_WEEK(scheduleId), { from }),
    onSuccess: (result) => {
      patchScheduleCache(queryClient, result.schedule)
      queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
      toast.success(
        result.replacedCount > 0
          ? `Скопійовано занять: ${result.copiedCount}. Замінено: ${result.replacedCount}`
          : `Скопійовано занять: ${result.copiedCount}`,
      )
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка копіювання тижня'
      toast.error(msg)
    },
  })
}

export function useClearSchedule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      scheduleId,
      mode,
    }: {
      scheduleId: string
      mode: ClearScheduleMode
    }) =>
      apiPost<ClearScheduleResultDto>(ENDPOINTS.SCHEDULE.CLEAR(scheduleId), {
        mode,
      }),
    onSuccess: (result) => {
      patchScheduleCache(queryClient, result.schedule)
      // Денна сітка показує ті самі заняття — її теж треба перечитати.
      queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
      toast.success(
        result.keptLockedCount > 0
          ? `Видалено занять: ${result.deletedCount}. Закріплених збережено: ${result.keptLockedCount}`
          : `Видалено занять: ${result.deletedCount}`,
      )
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка очищення розкладу'
      toast.error(msg)
    },
  })
}

/** Записує оновлений ScheduleDto у кеш GET /schedule. */
function patchScheduleCache(
  queryClient: ReturnType<typeof useQueryClient>,
  schedule: ScheduleDto,
) {
  queryClient.setQueryData<ScheduleResponseDto>(
    scheduleKeys.detail(
      schedule.groupId,
      schedule.academicYear,
      schedule.semesterNumber,
    ),
    (old) =>
      old
        ? { ...old, schedule, hasWorkingCurriculum: true }
        : {
            hasWorkingCurriculum: true,
            workingCurriculumId: schedule.workingCurriculumId,
            schedule,
            warnings: [],
          },
  )
  // Зведена сітка «Всі групи» тримає власну копію розкладів.
  queryClient.invalidateQueries({
    queryKey: scheduleKeys.allGroups(schedule.academicYear),
  })
  // Будь-яка зміна сітки рухає «Заплановано X з Y» і пул нерозставлених пар.
  queryClient.invalidateQueries({
    queryKey: scheduleKeys.progress(
      schedule.groupId,
      schedule.academicYear,
      schedule.semesterNumber,
    ),
  })
}

export function useGenerateSchedule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: GenerateSchedulePayload) =>
      apiPost<GenerateScheduleResultDto>(ENDPOINTS.SCHEDULE.GENERATE, payload),
    onSuccess: (result) => {
      patchScheduleCache(queryClient, result.schedule)
      const placed = result.schedule.entries.length
      if (result.warnings.length > 0) {
        toast.warning(
          `Розклад згенеровано (${placed} занять), ${result.warnings.length} попереджень`,
        )
      } else {
        toast.success(`Розклад згенеровано: ${placed} занять`)
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка генерації розкладу'
      toast.error(msg)
    },
  })
}

export function useGenerateAll() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: GenerateAllPayload) =>
      apiPost<GenerateAllResultDto>(ENDPOINTS.SCHEDULE.GENERATE_ALL, payload),
    onSuccess: (result) => {
      // Зачіпає всі групи — інвалідуємо весь кеш розкладу.
      queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
      const groupWarnings = result.results.filter((r) => r.warnings.length > 0).length
      if (groupWarnings > 0) {
        toast.warning(
          `Згенеровано ${result.groupsProcessed} груп (${result.totalEntries} занять), ` +
            `${groupWarnings} з попередженнями`,
        )
      } else {
        toast.success(
          `Згенеровано розклад: ${result.groupsProcessed} груп, ${result.totalEntries} занять`,
        )
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка масової генерації'
      toast.error(msg)
    },
  })
}

/** Автоматична заміна зайнятих аудиторій (пріоритет — кабінет завідувача). */
export function useAutoAssignRooms() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (scheduleIds: string[]) =>
      apiPost<AutoAssignRoomsResultDto>(ENDPOINTS.SCHEDULE.AUTO_ASSIGN_ROOMS, {
        scheduleIds,
      }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
      const own = result.ownRoom > 0 ? ` (у свій кабінет: ${result.ownRoom})` : ''
      if (result.unresolved > 0) {
        toast.warning(
          `Замінено аудиторій: ${result.reassigned}${own}. ` +
            `Без вільної аудиторії: ${result.unresolved}`,
        )
      } else {
        toast.success(`Замінено аудиторій: ${result.reassigned}${own}`)
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка підбору аудиторій'
      toast.error(msg)
    },
  })
}

/** Масове затвердження розкладів (режим «Всі групи»). */
export function usePublishManySchedules() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (scheduleIds: string[]) =>
      apiPost<PublishManyResultDto>(ENDPOINTS.SCHEDULE.PUBLISH_MANY, { scheduleIds }),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
      if (result.skipped.length > 0) {
        toast.warning(
          `Затверджено ${result.published}, не затверджено ${result.skipped.length} ` +
            '(конфлікти викладачів/аудиторій)',
        )
      } else {
        toast.success(`Затверджено розкладів: ${result.published}`)
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка затвердження розкладів'
      toast.error(msg)
    },
  })
}

/** Повертає розклад у стан перед останньою генерацією. */
export function useUndoGeneration() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (scheduleId: string) =>
      apiPost<UndoGenerationResultDto>(
        ENDPOINTS.SCHEDULE.UNDO_GENERATION(scheduleId),
      ),
    onSuccess: (result) => {
      patchScheduleCache(queryClient, result.schedule)
      if (result.warnings.length > 0) {
        toast.warning(
          `Генерацію скасовано: відновлено ${result.restoredEntries} занять, ` +
            `${result.warnings.length} попереджень`,
        )
      } else {
        toast.success(
          `Генерацію скасовано: відновлено ${result.restoredEntries} занять`,
        )
      }
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка скасування генерації'
      toast.error(msg)
    },
  })
}

export function useCreateEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateEntryPayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.ENTRIES, payload),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Заняття додано')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка додавання заняття'
      toast.error(msg)
    },
  })
}

/** Створює кілька занять поспіль (для поділу на підгрупи) — один тост. */
export function useCreateEntries() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (payloads: CreateEntryPayload[]) => {
      let last: ScheduleDto | null = null
      for (const p of payloads) {
        last = await apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.ENTRIES, p)
      }
      if (!last) throw new Error('Немає занять для додавання')
      return last
    },
    onSuccess: (schedule, payloads) => {
      patchScheduleCache(queryClient, schedule)
      toast.success(
        payloads.length > 1
          ? `Додано ${payloads.length} підгрупи`
          : 'Заняття додано',
      )
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка додавання заняття'
      toast.error(msg)
    },
  })
}

export function useUpdateEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateEntryPayload }) =>
      apiPatch<ScheduleDto>(ENDPOINTS.SCHEDULE.ENTRY(id), data),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Заняття оновлено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка оновлення заняття'
      toast.error(msg)
    },
  })
}

export function useSwapEntries() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: SwapEntriesPayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.ENTRIES_SWAP, data),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка переміщення заняття'
      toast.error(msg)
    },
  })
}

export function useMassReplace() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: MassReplacePayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.ENTRIES_MASS_REPLACE, data),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Заміну застосовано')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка масової заміни'
      toast.error(msg)
    },
  })
}

/** Закріплює або знімає закріплення занять (одне або пачкою). */
export function useSetEntryLock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: SetEntryLockPayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.ENTRIES_LOCK, data),
    onSuccess: (schedule, variables) => {
      patchScheduleCache(queryClient, schedule)
      const many = variables.entryIds.length > 1
      toast.success(
        variables.isLocked
          ? many
            ? `Закріплено занять: ${variables.entryIds.length}`
            : 'Заняття закріплено'
          : many
            ? `Знято закріплення: ${variables.entryIds.length}`
            : 'Закріплення знято',
      )
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка закріплення заняття'
      toast.error(msg)
    },
  })
}

// ─── Homeroom (ТЗ §3.5) ─────────────────────────────────────────────────────────

export function useSetHomeroom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: SetHomeroomPayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.HOMEROOM, data),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Виховну годину оновлено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка збереження виховної години'
      toast.error(msg)
    },
  })
}

export function useSetSchedulePeriod() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: SetSchedulePeriodPayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.PERIOD, data),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Період дії розкладу оновлено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка збереження періоду'
      toast.error(msg)
    },
  })
}

// ─── Copy (ТЗ §3.8) ───────────────────────────────────────────────────────────

export function useCopySchedule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CopySchedulePayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.COPY, data),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Розклад скопійовано')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка копіювання розкладу'
      toast.error(msg)
    },
  })
}

// ─── Substitutions (ТЗ §3.8, §7.3) ──────────────────────────────────────────────

export function useUpsertSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreateSubstitutionPayload) =>
      apiPost<ScheduleDto>(ENDPOINTS.SCHEDULE.SUBSTITUTIONS, data),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Заміну збережено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка збереження заміни'
      toast.error(msg)
    },
  })
}

export function useDeleteSubstitution() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiDelete<ScheduleDto>(ENDPOINTS.SCHEDULE.SUBSTITUTION(id)),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Заміну видалено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка видалення заміни'
      toast.error(msg)
    },
  })
}

// ─── Practice periods (наказ МОН № 510) ─────────────────────────────────────────

function practiceQuery(groupId: string, academicYear: string): string {
  return `?groupId=${encodeURIComponent(groupId)}&academicYear=${encodeURIComponent(academicYear)}`
}

/** Періоди практики групи за навчальний рік (видно всім, хто бачить розклад). */
export function usePracticePeriods(groupId: string, academicYear: string) {
  return useQuery({
    queryKey: scheduleKeys.practicePeriods(groupId, academicYear),
    queryFn: () =>
      apiGet<PracticePeriodDto[]>(
        `${ENDPOINTS.SCHEDULE.PRACTICE_PERIODS}${practiceQuery(groupId, academicYear)}`,
      ),
    staleTime: 60_000,
    enabled: groupId !== '' && academicYear !== '',
  })
}

/** Практики з РНП групи + групи того самого РНП (лише для диспетчера). */
export function usePracticeOptions(groupId: string, academicYear: string, enabled: boolean) {
  return useQuery({
    queryKey: scheduleKeys.practiceOptions(groupId, academicYear),
    queryFn: () =>
      apiGet<PracticeOptionsDto>(
        `${ENDPOINTS.SCHEDULE.PRACTICE_OPTIONS}${practiceQuery(groupId, academicYear)}`,
      ),
    staleTime: 60_000,
    enabled: enabled && groupId !== '' && academicYear !== '',
  })
}

/**
 * Практика змінює норму пар (тижні суцільної практики віднімаються) і те, які
 * дні показує розклад, — тож після змін оновлюємо весь кеш розкладу.
 */
function invalidateAfterPractice(queryClient: ReturnType<typeof useQueryClient>) {
  return queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
}

export function useCreatePracticePeriods() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: CreatePracticePeriodsPayload) =>
      apiPost<PracticePeriodDto[]>(ENDPOINTS.SCHEDULE.PRACTICE_PERIODS, data),
    onSuccess: async (created) => {
      await invalidateAfterPractice(queryClient)
      toast.success(
        created.length > 1
          ? `Практику задано ${created.length} групам`
          : 'Період практики збережено',
      )
    },
    onError: (err: unknown) => {
      toast.error(err instanceof ApiError ? err.message : 'Помилка збереження практики')
    },
  })
}

export function useUpdatePracticePeriod() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: PracticePeriodFields }) =>
      apiPatch<PracticePeriodDto>(ENDPOINTS.SCHEDULE.PRACTICE_PERIOD(id), data),
    onSuccess: async () => {
      await invalidateAfterPractice(queryClient)
      toast.success('Період практики оновлено')
    },
    onError: (err: unknown) => {
      toast.error(err instanceof ApiError ? err.message : 'Помилка збереження практики')
    },
  })
}

export function useDeletePracticePeriod() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiDelete<{ id: string }>(ENDPOINTS.SCHEDULE.PRACTICE_PERIOD(id)),
    onSuccess: async () => {
      await invalidateAfterPractice(queryClient)
      toast.success('Період практики видалено')
    },
    onError: (err: unknown) => {
      toast.error(err instanceof ApiError ? err.message : 'Помилка видалення практики')
    },
  })
}

// ─── Settings (ТЗ §3.4) ─────────────────────────────────────────────────────────

export function useScheduleSettings() {
  return useQuery({
    queryKey: scheduleKeys.settings(),
    queryFn: () => apiGet<ScheduleSettingsDto>(ENDPOINTS.SCHEDULE.SETTINGS),
    staleTime: 5 * 60_000,
  })
}

export function useUpdateScheduleSettings() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: UpdateScheduleSettingsPayload) =>
      apiPatch<ScheduleSettingsDto>(ENDPOINTS.SCHEDULE.SETTINGS, data),
    onSuccess: (settings) => {
      queryClient.setQueryData(scheduleKeys.settings(), settings)
      toast.success('Налаштування збережено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка збереження налаштувань'
      toast.error(msg)
    },
  })
}

// ─── Teacher / classroom views (ТЗ §3.10) ────────────────────────────────────────

export function useScheduleByTeacher(
  teacherId: string,
  academicYear: string,
  semesterNumber: number,
) {
  return useQuery({
    queryKey: scheduleKeys.byTeacher(teacherId, academicYear, semesterNumber),
    queryFn: () =>
      apiGet<CrossScheduleEntryDto[]>(
        `${ENDPOINTS.SCHEDULE.BY_TEACHER(teacherId)}` +
          `?academicYear=${encodeURIComponent(academicYear)}` +
          `&semesterNumber=${semesterNumber}`,
      ),
    staleTime: 30_000,
    enabled: teacherId !== '' && academicYear !== '',
  })
}

export function useScheduleByClassroom(
  classroomId: string,
  academicYear: string,
  semesterNumber: number,
) {
  return useQuery({
    queryKey: scheduleKeys.byClassroom(classroomId, academicYear, semesterNumber),
    queryFn: () =>
      apiGet<CrossScheduleEntryDto[]>(
        `${ENDPOINTS.SCHEDULE.BY_CLASSROOM(classroomId)}` +
          `?academicYear=${encodeURIComponent(academicYear)}` +
          `&semesterNumber=${semesterNumber}`,
      ),
    staleTime: 30_000,
    enabled: classroomId !== '' && academicYear !== '',
  })
}

// ─── ICS export (ТЗ §3.11) ──────────────────────────────────────────────────────

/** Завантажує .ics-файл розкладу групи в браузері. */
export async function downloadScheduleIcs(
  groupId: string,
  academicYear: string,
  semesterNumber: number,
): Promise<void> {
  const res = await api.get(ENDPOINTS.SCHEDULE.EXPORT_ICS, {
    params: { groupId, academicYear, semesterNumber },
    responseType: 'blob',
  })
  const blob = new Blob([res.data as BlobPart], { type: 'text/calendar' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `schedule-${academicYear}-sem${semesterNumber}.ics`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function useDeleteEntry() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiDelete<ScheduleDto>(ENDPOINTS.SCHEDULE.ENTRY(id)),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success('Заняття видалено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Помилка видалення заняття'
      toast.error(msg)
    },
  })
}

export function usePublishSchedule() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, publish }: { id: string; publish: boolean }) =>
      apiPost<ScheduleDto>(
        publish ? ENDPOINTS.SCHEDULE.PUBLISH(id) : ENDPOINTS.SCHEDULE.UNPUBLISH(id),
      ),
    onSuccess: (schedule) => {
      patchScheduleCache(queryClient, schedule)
      toast.success(
        schedule.status === 'PUBLISHED' ? 'Розклад опубліковано' : 'Повернено в чернетку',
      )
    },
    onError: (err: unknown) => {
      // Блокуючі конфлікти показує окремий діалог зі списком — тост тут
      // лише дублював би довгий текст.
      if (err instanceof ApiError && readBlockingConflicts(err.details).length > 0) {
        return
      }
      const msg = err instanceof ApiError ? err.message : 'Помилка зміни статусу'
      toast.error(msg)
    },
  })
}
