'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiGet, apiPost } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'

import type {
  ArchiveCoursesResultDto,
  ClassroomCoursesDto,
  ClassroomCoursesQuery,
  ClassroomCourseStateDto,
  ClassroomCourseWorkDto,
  ClassroomLessonDto,
  CreateCourseResultDto,
  GradeImportPayload,
  GradeImportPreviewDto,
} from '../types'

export const googleClassroomKeys = {
  all: ['google-classroom'] as const,
  courses: (q: ClassroomCoursesQuery) =>
    [...googleClassroomKeys.all, 'courses', q.academicYear, q.groupId ?? '', q.componentTermId ?? ''] as const,
  courseWork: (courseId: string) => [...googleClassroomKeys.all, 'coursework', courseId] as const,
  lessons: (courseId: string, componentTermId: string, semesterNumber: number) =>
    [...googleClassroomKeys.all, 'lessons', courseId, componentTermId, semesterNumber] as const,
}

export function useClassroomCourses(query: ClassroomCoursesQuery, enabled = true) {
  return useQuery({
    queryKey: googleClassroomKeys.courses(query),
    queryFn: () => {
      const params = new URLSearchParams({ academicYear: query.academicYear })
      if (query.groupId) params.set('groupId', query.groupId)
      if (query.componentTermId) params.set('componentTermId', query.componentTermId)
      return apiGet<ClassroomCoursesDto>(`${ENDPOINTS.GOOGLE_CLASSROOM.COURSES}?${params.toString()}`)
    },
    staleTime: 60_000,
    enabled,
  })
}

export function useCreateClassroomCourses() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: { academicYear: string; keys: string[] }) =>
      apiPost<CreateCourseResultDto[]>(ENDPOINTS.GOOGLE_CLASSROOM.COURSES, payload),
    onSuccess: (results) => {
      const created = results.filter((r) => r.outcome === 'CREATED').length
      const failed = results.filter((r) => r.outcome === 'ERROR')
      if (created > 0) toast.success(`Створено курсів: ${created}`)
      if (failed.length > 0) {
        toast.error(`Не вдалося створити: ${failed.length}`, {
          description: failed[0]?.message ?? undefined,
        })
      }
      if (created === 0 && failed.length === 0) toast.info('Курси вже існують')
    },
    onSettled: () => qc.invalidateQueries({ queryKey: googleClassroomKeys.all }),
  })
}

export function useSyncClassroomCourse() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (courseId: string) =>
      apiPost<ClassroomCourseStateDto>(ENDPOINTS.GOOGLE_CLASSROOM.SYNC(courseId), {}),
    onSuccess: (course) => {
      if (course.lastSyncError) toast.error('Синхронізація з помилкою', { description: course.lastSyncError })
      else toast.success('Склад курсу синхронізовано')
    },
    onSettled: () => qc.invalidateQueries({ queryKey: googleClassroomKeys.all }),
  })
}

export function useArchiveClassroomCourses() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (courseIds: string[]) =>
      apiPost<ArchiveCoursesResultDto>(ENDPOINTS.GOOGLE_CLASSROOM.ARCHIVE, { courseIds }),
    onSuccess: (r) => {
      if (r.archived > 0) toast.success(`Заархівовано курсів: ${r.archived}`)
      if (r.failed.length > 0) {
        toast.error(`Не вдалося заархівувати: ${r.failed.length}`, {
          description: r.failed[0]?.message,
        })
      }
    },
    onSettled: () => qc.invalidateQueries({ queryKey: googleClassroomKeys.all }),
  })
}

// ─── Імпорт оцінок ────────────────────────────────────────────────────────────

export function useClassroomCourseWork(courseId: string, enabled: boolean) {
  return useQuery({
    queryKey: googleClassroomKeys.courseWork(courseId),
    queryFn: () => apiGet<ClassroomCourseWorkDto[]>(ENDPOINTS.GOOGLE_CLASSROOM.COURSEWORK(courseId)),
    enabled,
  })
}

export function useClassroomLessons(
  courseId: string,
  componentTermId: string,
  semesterNumber: number,
  enabled: boolean,
) {
  return useQuery({
    queryKey: googleClassroomKeys.lessons(courseId, componentTermId, semesterNumber),
    queryFn: () => {
      const params = new URLSearchParams({
        componentTermId,
        semesterNumber: String(semesterNumber),
      })
      return apiGet<ClassroomLessonDto[]>(
        `${ENDPOINTS.GOOGLE_CLASSROOM.LESSONS(courseId)}?${params.toString()}`,
      )
    },
    enabled,
  })
}

export function usePreviewGradeImport(courseId: string) {
  return useMutation({
    mutationFn: (payload: { courseWorkId: string; sessionId: string }) =>
      apiPost<GradeImportPreviewDto>(ENDPOINTS.GOOGLE_CLASSROOM.IMPORT_PREVIEW(courseId), payload),
  })
}

export function useImportGrades(courseId: string) {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: GradeImportPayload) =>
      apiPost<{ updated: number }>(ENDPOINTS.GOOGLE_CLASSROOM.IMPORT(courseId), payload),
    onSuccess: (r) => {
      toast.success(`Імпортовано оцінок: ${r.updated}`)
      // Оцінки з'явилися в журналі — оновлюємо таблицю журналу.
      void qc.invalidateQueries({ queryKey: ['attendance'] })
    },
  })
}
