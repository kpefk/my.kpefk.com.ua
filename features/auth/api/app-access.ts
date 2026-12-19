'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiDelete, apiGet, apiPost } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'

import type { ApiTokenDto, DeviceRequestDto } from '../types'

export const appAccessKeys = {
  all: ['app-access'] as const,
  request: (userCode: string) => [...appAccessKeys.all, 'request', userCode] as const,
  tokens: () => [...appAccessKeys.all, 'tokens'] as const,
}

export function useDeviceRequest(userCode: string | null) {
  return useQuery({
    queryKey: appAccessKeys.request(userCode ?? ''),
    queryFn: () => apiGet<DeviceRequestDto>(ENDPOINTS.APP_ACCESS.DEVICE_REQUEST(userCode ?? '')),
    enabled: Boolean(userCode),
    retry: false,
    staleTime: 0,
  })
}

export function useDecideDeviceRequest() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ userCode, approve }: { userCode: string; approve: boolean }) =>
      apiPost<DeviceRequestDto>(
        approve ? ENDPOINTS.APP_ACCESS.DEVICE_APPROVE(userCode) : ENDPOINTS.APP_ACCESS.DEVICE_DENY(userCode)
      ),
    onSuccess: (data) => {
      qc.setQueryData(appAccessKeys.request(data.userCode), data)
      qc.invalidateQueries({ queryKey: appAccessKeys.tokens() })
    },
  })
}

export function useApiTokens() {
  return useQuery({
    queryKey: appAccessKeys.tokens(),
    queryFn: () => apiGet<ApiTokenDto[]>(ENDPOINTS.APP_ACCESS.TOKENS),
  })
}

export function useRevokeApiToken() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiDelete<void>(ENDPOINTS.APP_ACCESS.TOKEN(id)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: appAccessKeys.tokens() })
      toast.success('Доступ застосунку відкликано')
    },
  })
}
