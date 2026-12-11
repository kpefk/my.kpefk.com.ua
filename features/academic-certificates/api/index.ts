'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiGet, apiPost } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'

import type { AcademicCertificateDto, IssueAcademicCertificatePayload } from '../types'

export const academicCertificateKeys = {
  all: ['academic-certificates'] as const,
  byStudent: (studentId: string) =>
    [...academicCertificateKeys.all, 'student', studentId] as const,
  detail: (id: string) => [...academicCertificateKeys.all, 'detail', id] as const,
}

export function useAcademicCertificates(studentId: string, enabled = true) {
  return useQuery({
    queryKey: academicCertificateKeys.byStudent(studentId),
    queryFn: () =>
      apiGet<AcademicCertificateDto[]>(ENDPOINTS.ACADEMIC_CERTIFICATES.LIST, {
        params: { studentId },
      }),
    enabled: enabled && !!studentId,
  })
}

export function useAcademicCertificate(id: string) {
  return useQuery({
    queryKey: academicCertificateKeys.detail(id),
    queryFn: () => apiGet<AcademicCertificateDto>(ENDPOINTS.ACADEMIC_CERTIFICATES.BY_ID(id)),
    enabled: !!id,
    staleTime: Infinity, // зміст довідки — незмінний знімок
  })
}

export function useIssueAcademicCertificate() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: IssueAcademicCertificatePayload) =>
      apiPost<AcademicCertificateDto>(ENDPOINTS.ACADEMIC_CERTIFICATES.ISSUE, data),
    onSuccess: (cert) => {
      queryClient.invalidateQueries({
        queryKey: academicCertificateKeys.byStudent(cert.studentId),
      })
      toast.success(`Академічну довідку ${cert.number} видано`)
    },
  })
}
