'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api/client'
import { ApiError } from '@/types/api'
import { ENDPOINTS } from '@/lib/api/endpoints'

import type {
  AttendanceSummaryDto,
  MyJournalDto,
  CreateGradeSheetPayload,
  UpdateGradeSheetPayload,
  CreateJournalColumnPayload,
  JournalColumnDto,
  UpdateJournalColumnPayload,
  JournalGridDto,
  JournalGridKey,
  JournalGridOptionDto,
  SaveGridCellsPayload,
  LessonSessionDto,
  LessonSlotDto,
  OpenSessionPayload,
  PracticeNoticeDto,
  SaveRecordsPayload,
  StudentSemesterSummaryDto,
  UpdateSessionPayload,
} from '../types'

// ─── Query key factory ────────────────────────────────────────────────────────

export const attendanceKeys = {
  all: ['attendance'] as const,
  lessons: (date: string) => [...attendanceKeys.all, 'lessons', date] as const,
  practiceNotices: (date: string) => [...attendanceKeys.all, 'practice-notices', date] as const,
  session: (id: string) => [...attendanceKeys.all, 'session', id] as const,
  summary: (componentTermId: string, groupId: string, academicYear: string, semesterNumber: number) =>
    [...attendanceKeys.all, 'summary', componentTermId, groupId, academicYear, semesterNumber] as const,
  studentSummary: (studentId: string, academicYear: string, semesterNumber: number) =>
    [...attendanceKeys.all, 'student-summary', studentId, academicYear, semesterNumber] as const,
  myJournal: (academicYear: string) => [...attendanceKeys.all, 'my-journal', academicYear] as const,
  gridOptions: (academicYear: string) => [...attendanceKeys.all, 'grid-options', academicYear] as const,
  grid: (key: JournalGridKey) =>
    [
      ...attendanceKeys.all,
      'grid',
      key.groupId,
      key.componentTermId,
      key.academicYear,
      key.semesterNumber,
    ] as const,
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useLessons(date: string) {
  return useQuery({
    queryKey: attendanceKeys.lessons(date),
    queryFn: () =>
      apiGet<LessonSlotDto[]>(
        `${ENDPOINTS.ATTENDANCE.LESSONS}?date=${encodeURIComponent(date)}`,
      ),
    staleTime: 30_000,
    enabled: date !== '',
  })
}

/** Групи на практиці в дату: у журналі замість їхніх занять — позначка «Практика». */
export function usePracticeNotices(date: string) {
  return useQuery({
    queryKey: attendanceKeys.practiceNotices(date),
    queryFn: () =>
      apiGet<PracticeNoticeDto[]>(
        `${ENDPOINTS.ATTENDANCE.PRACTICE_NOTICES}?date=${encodeURIComponent(date)}`,
      ),
    staleTime: 60_000,
    enabled: date !== '',
  })
}

export function useSession(id: string) {
  return useQuery({
    queryKey: attendanceKeys.session(id),
    queryFn: () => apiGet<LessonSessionDto>(ENDPOINTS.ATTENDANCE.SESSION(id)),
    staleTime: 15_000,
    enabled: id !== '',
  })
}

// ─── Mutations ──────────────────────────────────────────────────────────────────

/** Кладе оновлену сесію в кеш і освіжає список занять дня (hasSession/тема). */
function cacheSession(
  queryClient: ReturnType<typeof useQueryClient>,
  session: LessonSessionDto,
) {
  queryClient.setQueryData(attendanceKeys.session(session.id), session)
  queryClient.invalidateQueries({
    queryKey: attendanceKeys.lessons(session.date),
  })
}

export function useOpenSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: OpenSessionPayload) =>
      apiPost<LessonSessionDto>(ENDPOINTS.ATTENDANCE.SESSIONS, payload),
    onSuccess: (session) => cacheSession(queryClient, session),
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося відкрити заняття'
      toast.error(msg)
    },
  })
}

export function useUpdateSession() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateSessionPayload }) =>
      apiPatch<LessonSessionDto>(ENDPOINTS.ATTENDANCE.SESSION(id), data),
    onSuccess: (session) => {
      cacheSession(queryClient, session)
      toast.success('Збережено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося оновити заняття'
      toast.error(msg)
    },
  })
}

export function useSaveRecords() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: SaveRecordsPayload }) =>
      apiPut<LessonSessionDto>(ENDPOINTS.ATTENDANCE.SESSION_RECORDS(id), data),
    onSuccess: (session) => {
      cacheSession(queryClient, session)
      // Інші заняття могли стати джерелом для «Перенести відвідуваність» —
      // їхній прапорець canCarryOver треба перечитати.
      queryClient.invalidateQueries({
        queryKey: [...attendanceKeys.all, 'session'],
        predicate: (q) => q.queryKey[2] !== session.id,
      })
      toast.success('Відвідуваність збережено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося зберегти'
      toast.error(msg)
    },
  })
}

export function useCarryOver() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) =>
      apiPost<LessonSessionDto>(ENDPOINTS.ATTENDANCE.SESSION_CARRY_OVER(id)),
    onSuccess: (session) => {
      cacheSession(queryClient, session)
      toast.success('Відвідуваність перенесено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося перенести'
      toast.error(msg)
    },
  })
}

// ─── Summary queries ────────────────────────────────────────────────────────

export function useAttendanceSummary(
  componentTermId: string,
  groupId: string,
  academicYear: string,
  semesterNumber: number,
) {
  return useQuery({
    queryKey: attendanceKeys.summary(componentTermId, groupId, academicYear, semesterNumber),
    queryFn: () => {
      const params = new URLSearchParams({
        componentTermId,
        groupId,
        academicYear,
        semesterNumber: String(semesterNumber),
      })
      return apiGet<AttendanceSummaryDto>(`${ENDPOINTS.ATTENDANCE.SUMMARY}?${params}`)
    },
    enabled:
      componentTermId !== '' &&
      groupId !== '' &&
      academicYear !== '' &&
      semesterNumber > 0,
  })
}

export function useStudentSemesterSummary(
  studentId: string,
  academicYear: string,
  semesterNumber: number,
) {
  return useQuery({
    queryKey: attendanceKeys.studentSummary(studentId, academicYear, semesterNumber),
    queryFn: () => {
      const params = new URLSearchParams({
        academicYear,
        semesterNumber: String(semesterNumber),
      })
      return apiGet<StudentSemesterSummaryDto>(
        `${ENDPOINTS.ATTENDANCE.STUDENT_SUMMARY(studentId)}?${params}`,
      )
    },
    enabled: studentId !== '' && academicYear !== '' && semesterNumber > 0,
  })
}

// ─── Journal grid (студенти × заняття) ──────────────────────────────────────

export function useJournalGridOptions(academicYear: string) {
  return useQuery({
    queryKey: attendanceKeys.gridOptions(academicYear),
    queryFn: () =>
      apiGet<JournalGridOptionDto[]>(
        `${ENDPOINTS.ATTENDANCE.GRID_OPTIONS}?${new URLSearchParams({ academicYear })}`,
      ),
    staleTime: 60_000,
    enabled: academicYear !== '',
  })
}

export function useJournalGrid(key: JournalGridKey | null) {
  return useQuery({
    queryKey: key ? attendanceKeys.grid(key) : [...attendanceKeys.all, 'grid', 'none'],
    queryFn: () => {
      if (!key) throw new Error('Не обрано дисципліну')
      const params = new URLSearchParams({
        groupId: key.groupId,
        componentTermId: key.componentTermId,
        academicYear: key.academicYear,
        semesterNumber: String(key.semesterNumber),
      })
      return apiGet<JournalGridDto>(`${ENDPOINTS.ATTENDANCE.GRID}?${params}`)
    },
    staleTime: 15_000,
    enabled: key !== null,
  })
}

export function useSaveGridCells() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: SaveGridCellsPayload) =>
      apiPatch<{ updated: number }>(ENDPOINTS.ATTENDANCE.GRID_CELLS, payload),
    onSuccess: () => {
      // Ті самі записи показує денний журнал і зведені — перечитуємо все журнальне;
      // зміни адміністратора в закритій відомості торкаються оцінок і рейтингу.
      queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
      queryClient.invalidateQueries({ queryKey: ['grades'] })
      queryClient.invalidateQueries({ queryKey: ['rating'] })
      toast.success('Журнал збережено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося зберегти журнал'
      toast.error(msg)
    },
  })
}

// ─── Колонки атестацій (тематичні оцінки) ───────────────────────────────────

function invalidateGrids(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: [...attendanceKeys.all, 'grid'] })
}

function apiErrorMessage(err: unknown, fallback: string): string {
  return err instanceof ApiError ? err.message : fallback
}

export function useCreateJournalColumn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateJournalColumnPayload) =>
      apiPost<JournalColumnDto>(ENDPOINTS.ATTENDANCE.GRID_COLUMNS, payload),
    onSuccess: () => {
      invalidateGrids(queryClient)
      toast.success('Колонку атестації додано')
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, 'Не вдалося додати колонку')),
  })
}

export function useUpdateJournalColumn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateJournalColumnPayload }) =>
      apiPatch<JournalColumnDto>(ENDPOINTS.ATTENDANCE.GRID_COLUMN(id), data),
    onSuccess: () => {
      invalidateGrids(queryClient)
      toast.success('Колонку оновлено')
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, 'Не вдалося оновити колонку')),
  })
}

export function useDeleteJournalColumn() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(ENDPOINTS.ATTENDANCE.GRID_COLUMN(id)),
    onSuccess: () => {
      invalidateGrids(queryClient)
      toast.success('Колонку видалено')
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, 'Не вдалося видалити колонку')),
  })
}

// ─── Відомості семестрового контролю ────────────────────────────────────────

function invalidateJournal(queryClient: ReturnType<typeof useQueryClient>) {
  queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
  // Закриття відомості змінює семестрові оцінки — сторінка «Успішність» і рейтинг.
  queryClient.invalidateQueries({ queryKey: ['grades'] })
  queryClient.invalidateQueries({ queryKey: ['rating'] })
}

export function useCreateGradeSheet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateGradeSheetPayload) =>
      apiPost<{ id: string }>(ENDPOINTS.ATTENDANCE.GRID_SHEETS, payload),
    onSuccess: () => {
      invalidateJournal(queryClient)
      toast.success('Відомість створено')
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, 'Не вдалося створити відомість')),
  })
}

export function useUpdateGradeSheet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateGradeSheetPayload }) =>
      apiPatch<void>(ENDPOINTS.ATTENDANCE.GRID_SHEET(id), data),
    onSuccess: () => {
      invalidateJournal(queryClient)
      toast.success('Реквізити відомості збережено')
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, 'Не вдалося зберегти')),
  })
}

export function useCloseGradeSheet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiPost<void>(ENDPOINTS.ATTENDANCE.GRID_SHEET_CLOSE(id)),
    onSuccess: () => {
      invalidateJournal(queryClient)
      toast.success('Відомість закрито, оцінки зафіксовано')
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, 'Не вдалося закрити відомість')),
  })
}

export function useReopenGradeSheet() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) =>
      apiPost<void>(ENDPOINTS.ATTENDANCE.GRID_SHEET_REOPEN(id), { reason }),
    onSuccess: () => {
      invalidateJournal(queryClient)
      toast.success('Відомість знову відкрито')
    },
    onError: (err: unknown) => toast.error(apiErrorMessage(err, 'Не вдалося відкрити відомість')),
  })
}

// ─── Мої оцінки (студент) ───────────────────────────────────────────────────

export function useMyJournal(academicYear: string) {
  return useQuery({
    queryKey: attendanceKeys.myJournal(academicYear),
    queryFn: () =>
      apiGet<MyJournalDto>(`${ENDPOINTS.ATTENDANCE.MY_JOURNAL}?${new URLSearchParams({ academicYear })}`),
    staleTime: 60_000,
    enabled: academicYear !== '',
  })
}
