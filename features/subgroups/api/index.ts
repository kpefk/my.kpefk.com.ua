'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiGet, apiPost, apiPut } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { ApiError } from '@/types/api'

import { attendanceKeys } from '@/features/attendance/api'

import type { AutoSplitPayload, SetSubgroupsPayload, SubgroupSplitDto } from '../types'

// ─── Query key factory ────────────────────────────────────────────────────────

export const subgroupKeys = {
  all: ['subgroups'] as const,
  split: (componentTermId: string, groupId: string, academicYear: string) =>
    [...subgroupKeys.all, 'split', componentTermId, groupId, academicYear] as const,
}

// ─── Queries ──────────────────────────────────────────────────────────────────

export function useSubgroupSplit(
  componentTermId: string,
  groupId: string,
  academicYear: string,
  enabled = true,
) {
  return useQuery({
    queryKey: subgroupKeys.split(componentTermId, groupId, academicYear),
    queryFn: () => {
      const params = new URLSearchParams({ groupId, academicYear })
      return apiGet<SubgroupSplitDto>(`${ENDPOINTS.SUBGROUPS.SPLIT(componentTermId)}?${params}`)
    },
    enabled: enabled && componentTermId !== '' && groupId !== '' && academicYear !== '',
  })
}

// ─── Mutations ────────────────────────────────────────────────────────────────

/**
 * Після зміни поділу перечитуємо й журнал: склад студентів підгрупового
 * заняття береться саме з цього поділу.
 */
function onSplitSaved(
  queryClient: ReturnType<typeof useQueryClient>,
  split: SubgroupSplitDto,
  academicYear: string,
) {
  queryClient.setQueryData(
    subgroupKeys.split(split.componentTermId, split.groupId, academicYear),
    split,
  )
  queryClient.invalidateQueries({ queryKey: subgroupKeys.all })
  queryClient.invalidateQueries({ queryKey: attendanceKeys.all })
}

export function useSetSubgroups() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ componentTermId, data }: { componentTermId: string; data: SetSubgroupsPayload }) =>
      apiPut<SubgroupSplitDto>(ENDPOINTS.SUBGROUPS.SPLIT(componentTermId), data),
    onSuccess: (split, { data }) => {
      onSplitSaved(queryClient, split, data.academicYear)
      toast.success('Поділ на підгрупи збережено')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося зберегти поділ'
      toast.error(msg)
    },
  })
}

export function useAutoSplitSubgroups() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ componentTermId, data }: { componentTermId: string; data: AutoSplitPayload }) =>
      apiPost<SubgroupSplitDto>(ENDPOINTS.SUBGROUPS.AUTO_SPLIT(componentTermId), data),
    onSuccess: (split, { data }) => {
      onSplitSaved(queryClient, split, data.academicYear)
      toast.success('Студентів поділено на підгрупи')
    },
    onError: (err: unknown) => {
      const msg = err instanceof ApiError ? err.message : 'Не вдалося поділити на підгрупи'
      toast.error(msg)
    },
  })
}
