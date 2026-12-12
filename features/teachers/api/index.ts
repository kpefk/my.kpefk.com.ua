'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { authKeys } from '@/features/auth/api'
import { api, apiDelete, apiGet, apiPatch, apiPost, apiPut } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { type PaginatedResponse, apiErrorMessage } from '@/types/api'

import type {
  AttestationDueRowDto,
  CreateAttestationPayload,
  ProfileEntryInput,
  QualificationUpgradeDto,
  QualificationUpgradePayload,
  TeacherAttestationDto,
  TeacherDto,
  TeacherFilters,
  TeacherProfileDto,
  TeacherProfileSection,
  UpdateTeacherContactsPayload,
} from '../types'

export const teacherKeys = {
  all: ['teachers'] as const,
  list: (filters: TeacherFilters) => [...teacherKeys.all, 'list', filters] as const,
  detail: (id: string) => [...teacherKeys.all, 'detail', id] as const,
}

export function useTeachers(filters: TeacherFilters) {
  return useQuery({
    queryKey: teacherKeys.list(filters),
    queryFn: () => apiGet<TeacherDto[] | PaginatedResponse<TeacherDto>>(ENDPOINTS.STAFF.LIST),
    select: (data) => (Array.isArray(data) ? data : data.data),
    staleTime: 60_000,
  })
}

export function useQualificationUpgrades(teacherId: string | null) {
  return useQuery({
    queryKey: [...teacherKeys.all, 'qualification-upgrades', teacherId] as const,
    queryFn: () => apiGet<QualificationUpgradeDto[]>(ENDPOINTS.STAFF.QUALIFICATION_UPGRADES(teacherId!)),
    enabled: !!teacherId,
    staleTime: 60_000,
  })
}

function useUpgradeMutation<TVars>(
  mutationFn: (vars: TVars) => Promise<unknown>,
  successMessage: string,
  errorMessage: string,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => {
      // Ширше за ключ списку: передача в ЄДЕБО змінює й coursesInfo, і профіль.
      queryClient.invalidateQueries({ queryKey: teacherKeys.all })
      toast.success(successMessage)
    },
    onError: (error: unknown) => toast.error(apiErrorMessage(error, errorMessage)),
  })
}

/** Чинна ставка викладача (ставка ЄДЕБО — лише підказка). */
export function useUpdateTeacherRate() {
  return useUpgradeMutation(
    (vars: { teacherId: string; rate: number }) =>
      apiPatch(ENDPOINTS.STAFF.RATE(vars.teacherId), { rate: vars.rate }),
    'Ставку збережено',
    'Не вдалося зберегти ставку',
  )
}

export function useCreateQualificationUpgrade() {
  return useUpgradeMutation(
    ({ teacherId, ...payload }: QualificationUpgradePayload & { teacherId: string }) =>
      apiPost<QualificationUpgradeDto>(ENDPOINTS.STAFF.QUALIFICATION_UPGRADES(teacherId), payload),
    'Підвищення кваліфікації додано',
    'Помилка збереження',
  )
}

export function useUpdateQualificationUpgrade() {
  return useUpgradeMutation(
    ({ teacherId, id, ...payload }: QualificationUpgradePayload & { teacherId: string; id: string }) =>
      apiPatch<QualificationUpgradeDto>(ENDPOINTS.STAFF.QUALIFICATION_UPGRADE_ITEM(teacherId, id), payload),
    'Запис оновлено',
    'Помилка збереження',
  )
}

export function useDeleteQualificationUpgrade() {
  return useUpgradeMutation(
    ({ teacherId, id }: { teacherId: string; id: string }) =>
      apiDelete(ENDPOINTS.STAFF.QUALIFICATION_UPGRADE_ITEM(teacherId, id)),
    'Запис видалено',
    'Помилка видалення',
  )
}

export function usePushQualificationUpgradeToEdbo() {
  return useUpgradeMutation(
    ({ teacherId, id }: { teacherId: string; id: string }) =>
      apiPost<QualificationUpgradeDto>(ENDPOINTS.STAFF.QUALIFICATION_UPGRADE_EDBO(teacherId, id)),
    'Запис передано в ЄДЕБО',
    'Не вдалося передати в ЄДЕБО',
  )
}

// ─── Attestation (атестація педпрацівників) ───────────────────────────────────

const attestationKey = (teacherId: string | null) =>
  [...teacherKeys.all, 'attestations', teacherId] as const

export function useTeacherAttestations(teacherId: string | null) {
  return useQuery({
    queryKey: attestationKey(teacherId),
    queryFn: () =>
      apiGet<TeacherAttestationDto[]>(ENDPOINTS.STAFF.ATTESTATIONS(teacherId!)),
    enabled: !!teacherId,
    staleTime: 60_000,
  })
}

export function useCreateAttestation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teacherId, ...payload }: CreateAttestationPayload & { teacherId: string }) =>
      apiPost<TeacherAttestationDto>(ENDPOINTS.STAFF.ATTESTATIONS(teacherId), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.all })
      toast.success('Запис атестації додано')
    },
    onError: (error: unknown) =>
      toast.error(apiErrorMessage(error, 'Помилка збереження')),
  })
}

export function useUpdateAttestation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      teacherId,
      id,
      ...payload
    }: Partial<CreateAttestationPayload> & { teacherId: string; id: string }) =>
      apiPatch<TeacherAttestationDto>(ENDPOINTS.STAFF.ATTESTATION_ITEM(teacherId, id), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.all })
      toast.success('Запис атестації оновлено')
    },
    onError: (error: unknown) =>
      toast.error(apiErrorMessage(error, 'Помилка збереження')),
  })
}

export function useDeleteAttestation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ teacherId, id }: { teacherId: string; id: string }) =>
      apiDelete(ENDPOINTS.STAFF.ATTESTATION_ITEM(teacherId, id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.all })
      toast.success('Запис атестації видалено')
    },
    onError: (error: unknown) =>
      toast.error(apiErrorMessage(error, 'Помилка видалення')),
  })
}

export function useAttestationsDue(year?: number) {
  return useQuery({
    queryKey: [...teacherKeys.all, 'attestations-due', year ?? 'current'] as const,
    queryFn: () => {
      const qs = year ? `?year=${year}` : ''
      return apiGet<AttestationDueRowDto[]>(`${ENDPOINTS.STAFF.ATTESTATIONS_DUE}${qs}`)
    },
    staleTime: 60_000,
  })
}

export function useSyncStaff() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiPost(ENDPOINTS.EDBO.SYNC_STAFF),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: teacherKeys.all })
      toast.success('Синхронізацію з ЄДЕБО завершено')
    },
    onError: (error: unknown) => {
      const message = apiErrorMessage(error, 'Помилка синхронізації')
      toast.error(message)
    },
  })
}

// ─── Профіль викладача ────────────────────────────────────────────────────────

const profileKey = (teacherId: string) => [...teacherKeys.all, 'profile', teacherId] as const

export function useTeacherProfile(teacherId: string) {
  return useQuery({
    queryKey: profileKey(teacherId),
    queryFn: () => apiGet<TeacherProfileDto>(ENDPOINTS.STAFF.PROFILE(teacherId)),
    enabled: !!teacherId,
  })
}

function useProfileMutation<TVariables>(
  mutationFn: (variables: TVariables) => Promise<unknown>,
  successMessage: string,
  { refreshSession = false }: { refreshSession?: boolean } = {},
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: () => {
      // Профіль + картка/список (кваліфікація показується і в бічній панелі).
      queryClient.invalidateQueries({ queryKey: teacherKeys.all })
      // Фото показується й в аватарі шапки — перечитуємо сесію (свій профіль).
      if (refreshSession) queryClient.invalidateQueries({ queryKey: authKeys.me() })
      toast.success(successMessage)
    },
    // Помилки показує глобальний onError QueryClient (providers.tsx).
  })
}

export function useUpdateTeacherContacts(teacherId: string) {
  return useProfileMutation(
    (payload: UpdateTeacherContactsPayload) =>
      apiPatch(ENDPOINTS.STAFF.PROFILE_CONTACTS(teacherId), payload),
    'Контакти збережено',
  )
}

export function useReplaceProfileSection(teacherId: string) {
  return useProfileMutation(
    ({ section, entries }: { section: TeacherProfileSection; entries: ProfileEntryInput[] }) =>
      apiPut(ENDPOINTS.STAFF.PROFILE_SECTION(teacherId, section), { entries }),
    'Розділ збережено',
  )
}

export function useUpdateQualificationLinks(teacherId: string) {
  return useProfileMutation(
    (links: { id: string; url: string | null }[]) =>
      apiPut(ENDPOINTS.STAFF.PROFILE_QUALIFICATION_LINKS(teacherId), { links }),
    'Посилання збережено',
  )
}

export function useUploadTeacherPhoto(teacherId: string) {
  return useProfileMutation(
    (file: File) => {
      const formData = new FormData()
      formData.append('file', file)
      // Content-Type: undefined — браузер сам виставить multipart з boundary.
      return api
        .post(ENDPOINTS.STAFF.PROFILE_PHOTO(teacherId), formData, {
          headers: { 'Content-Type': undefined },
        })
        .then((r) => r.data)
    },
    'Фото оновлено',
    { refreshSession: true },
  )
}

export function useDeleteTeacherPhoto(teacherId: string) {
  return useProfileMutation(
    () => apiDelete(ENDPOINTS.STAFF.PROFILE_PHOTO(teacherId)),
    'Фото видалено',
    { refreshSession: true },
  )
}

export function useSyncTeacherEducation(teacherId: string) {
  return useProfileMutation(
    () => apiPost(ENDPOINTS.STAFF.PROFILE_EDUCATION_SYNC(teacherId)),
    'Дані про освіту оновлено з ЄДЕБО',
  )
}
