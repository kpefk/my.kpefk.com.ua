'use client'

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiGet, apiPut } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { sortGroups } from '@/lib/group-order'
import { ApiError } from '@/types/api'

import type {
	GroupAttendanceDto,
	GroupDetailDto,
	StudentAttendanceDto,
	GroupSummaryDto,
	ParentInfoDto,
	UpdateParentInfoPayload
} from '../types'

export const groupLeaderKeys = {
	all: ['group-leader'] as const,
	myGroups: (month: string | null = null) =>
		[...groupLeaderKeys.all, 'my-groups', month ?? 'year'] as const,
	groupStudents: (groupId: string) => [...groupLeaderKeys.all, 'students', groupId] as const,
	student: (groupId: string, studentId: string) =>
		[...groupLeaderKeys.all, 'student', groupId, studentId] as const,
	groupAttendance: (groupId: string, month: string | null) =>
		[...groupLeaderKeys.all, 'attendance', groupId, month ?? 'year'] as const,
	studentAttendance: (groupId: string, studentId: string, month: string | null) =>
		[...groupLeaderKeys.all, 'student-attendance', groupId, studentId, month ?? 'year'] as const,
	// Admin (no groupId)
	adminParentInfo: (studentId: string) =>
		[...groupLeaderKeys.all, 'admin-parent-info', studentId] as const
}

/** `?month=YYYY-MM` для періоду; null — увесь навчальний рік (без параметра). */
function periodConfig(month: string | null) {
	return month ? { params: { month } } : undefined
}

/**
 * Групи «Моєї групи». `month` задає період підсумків відвідуваності;
 * null — з початку навчального року.
 */
export function useMyGroups(enabled = true, month: string | null = null) {
	return useQuery({
		queryKey: groupLeaderKeys.myGroups(month),
		queryFn: () =>
			apiGet<GroupSummaryDto[]>(ENDPOINTS.GROUP_LEADER.MY_GROUPS, periodConfig(month)),
		select: (data: GroupSummaryDto[]) => sortGroups(data),
		placeholderData: keepPreviousData,
		enabled,
		staleTime: 60_000
	})
}

export function useGroupStudents(groupId: string) {
	return useQuery({
		queryKey: groupLeaderKeys.groupStudents(groupId),
		queryFn: () => apiGet<GroupDetailDto>(ENDPOINTS.GROUP_LEADER.GROUP_STUDENTS(groupId)),
		enabled: !!groupId,
		staleTime: 30_000
	})
}

/** Відвідуваність групи за місяць або (null) з початку навчального року. */
export function useGroupAttendance(groupId: string, month: string | null) {
	return useQuery({
		queryKey: groupLeaderKeys.groupAttendance(groupId, month),
		queryFn: () =>
			apiGet<GroupAttendanceDto>(ENDPOINTS.GROUP_LEADER.ATTENDANCE(groupId), periodConfig(month)),
		placeholderData: keepPreviousData,
		enabled: !!groupId,
		staleTime: 60_000
	})
}

/** Відвідуваність студента за місяць або (null) з початку навчального року. */
export function useStudentAttendance(
	groupId: string,
	studentId: string,
	month: string | null,
	enabled = true
) {
	return useQuery({
		queryKey: groupLeaderKeys.studentAttendance(groupId, studentId, month),
		queryFn: () =>
			apiGet<StudentAttendanceDto>(
				ENDPOINTS.GROUP_LEADER.STUDENT_ATTENDANCE(groupId, studentId),
				periodConfig(month)
			),
		enabled: !!groupId && !!studentId && enabled,
		staleTime: 60_000
	})
}

export function useUpdateParentInfo(groupId: string, studentId: string) {
	const qc = useQueryClient()
	return useMutation({
		mutationFn: (data: UpdateParentInfoPayload) =>
			apiPut<ParentInfoDto>(ENDPOINTS.GROUP_LEADER.PARENT_INFO(groupId, studentId), data),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: groupLeaderKeys.groupStudents(groupId) })
			toast.success('Збережено')
		}
	})
}

// ── Admin hooks (HEAD_OF_DEPARTMENT+, no groupId) ─────────────────────────────

export function useAdminParentInfo(studentId: string, enabled = true) {
	return useQuery({
		queryKey: groupLeaderKeys.adminParentInfo(studentId),
		queryFn: () =>
			apiGet<ParentInfoDto | null>(ENDPOINTS.GROUP_LEADER.ADMIN_PARENT_INFO(studentId)),
		enabled: !!studentId && enabled,
		// 403 — студент поза спеціальностями завідувача, 401 — сесія: повтор нічого не змінить.
		retry: (failureCount, error) =>
			!(error instanceof ApiError && [401, 403].includes(error.statusCode)) &&
			failureCount < 1,
		staleTime: 30_000
	})
}

export function useAdminUpdateParentInfo(studentId: string) {
	const qc = useQueryClient()
	return useMutation({
		mutationFn: (data: UpdateParentInfoPayload) =>
			apiPut<ParentInfoDto>(ENDPOINTS.GROUP_LEADER.ADMIN_PARENT_INFO(studentId), data),
		onSuccess: () => {
			qc.invalidateQueries({ queryKey: groupLeaderKeys.adminParentInfo(studentId) })
			toast.success('Збережено')
		}
	})
}
