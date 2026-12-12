'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiGet, apiPost } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { type PaginatedResponse, apiErrorMessage } from '@/types/api'
import { downloadBlob } from '@/lib/download'
import { toActiveFilterValue, type ActiveFilterValue } from '@/lib/active-filter'

import type { StudentDto, StudentFilters, StudentStatusHistoryDto } from '../types'

export interface BulkProvisionResult {
	provisioned: number
	skipped: number
	failed: number
	total: number
	failures: Array<{
		studentId: string
		personFIO: string
		message: string
	}>
	credentials: Array<{
		personFIO: string
		email: string
		password: string
	}>
}

/** Стан навчання — єдиний фільтр, що застосовується на сервері. */
export type StudentListStatus = ActiveFilterValue

export const studentKeys = {
	all: ['students'] as const,
	list: (status: StudentListStatus) => [...studentKeys.all, 'list', status] as const,
	detail: (id: string) => [...studentKeys.all, 'detail', id] as const,
	statusHistory: (id: string) => [...studentKeys.all, 'status-history', id] as const
}

/** Історія статусів картки з ЄДЕБО (від найновішого). */
export function useStudentStatusHistory(id: string) {
	return useQuery({
		queryKey: studentKeys.statusHistory(id),
		queryFn: () => apiGet<StudentStatusHistoryDto[]>(ENDPOINTS.STUDENTS.STATUS_HISTORY(id))
	})
}

export function useStudents(filters: StudentFilters) {
	// Ключ залежить лише від серверного фільтра: пошук/курс/група фільтруються на клієнті,
	// тож набір рядків не перезапитується на кожне натискання клавіші.
	const status = toActiveFilterValue(filters.isActive)
	return useQuery({
		queryKey: studentKeys.list(status),
		queryFn: () =>
			apiGet<StudentDto[] | PaginatedResponse<StudentDto>>(
				`${ENDPOINTS.STUDENTS.LIST}?status=${status}`
			),
		select: data => (Array.isArray(data) ? data : data.data),
		staleTime: 60_000
	})
}

export function useSyncStudents() {
	const queryClient = useQueryClient()
	return useMutation({
		mutationFn: () => apiPost(ENDPOINTS.EDBO.SYNC_STUDENTS),
		onSuccess: () => {
			queryClient.invalidateQueries({ queryKey: studentKeys.all })
			toast.success('Синхронізацію студентів з ЄДЕБО завершено')
		},
		onError: (error: unknown) => {
			const message = apiErrorMessage(error, 'Помилка синхронізації')
			toast.error(message)
		}
	})
}

export function useProvisionAllStudentEmails() {
	const queryClient = useQueryClient()

	return useMutation({
		mutationFn: (studentIds: string[]) =>
			apiPost<BulkProvisionResult>(ENDPOINTS.STUDENTS.PROVISION_ALL_EMAILS, {
				studentIds
			}),
		onSuccess: result => {
			queryClient.invalidateQueries({ queryKey: studentKeys.all })

			if (result.credentials.length > 0) {
				const lines = [
					'Корпоративні акаунти студентів',
					'Збережіть цей файл у безпечному місці та видаліть після передачі паролів.',
					'',
					...result.credentials.flatMap(credential => [
						`ПІБ: ${credential.personFIO}`,
						`Логін: ${credential.email}`,
						`Пароль: ${credential.password}`,
						''
					])
				]
				const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], {
					type: 'text/plain;charset=utf-8'
				})
				downloadBlob(blob, `student-accounts-${new Date().toISOString().slice(0, 10)}.txt`)
			}

			if (result.failed > 0) {
				toast.warning(
					`Готово: створено ${result.provisioned}, пропущено ${result.skipped}, помилок ${result.failed}. TXT завантажено.`
				)
				return
			}

			toast.success(
				result.total === 0
					? 'У всіх студентів уже є корпоративна пошта'
					: result.credentials.length > 0
						? `Готово: створено ${result.provisioned}, уже існувало ${result.skipped}. TXT з логінами та паролями завантажено.`
						: `Нових акаунтів не створено. Уже існувало: ${result.skipped}.`
			)
		},
		onError: (error: unknown) => {
			const message =
				apiErrorMessage(error, 'Не вдалося масово створити корпоративну пошту')
			toast.error(message)
		}
	})
}
