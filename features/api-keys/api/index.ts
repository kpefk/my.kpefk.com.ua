'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { appAccessKeys } from '@/features/auth/api/app-access'
import { apiGet, apiPost } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'
import { downloadBlob } from '@/lib/download'

import type { ApiKeyScopeDto, CreateApiKeyPayload, CreatedApiKeyDto } from '../types'

export const apiKeysKeys = {
  all: ['api-keys'] as const,
  scopes: () => [...apiKeysKeys.all, 'scopes'] as const,
}

export function useApiKeyScopes() {
  return useQuery({
    queryKey: apiKeysKeys.scopes(),
    queryFn: () => apiGet<ApiKeyScopeDto[]>(ENDPOINTS.APP_ACCESS.SCOPES),
  })
}

export function useCreateApiKey() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (payload: CreateApiKeyPayload) =>
      apiPost<CreatedApiKeyDto>(ENDPOINTS.APP_ACCESS.TOKENS, payload),
    // Ключі й токени застосунків — один список на бекенді.
    onSuccess: () => qc.invalidateQueries({ queryKey: appAccessKeys.tokens() }),
  })
}

/** OpenAPI-опис доступних ролі маршрутів — для Postman, генераторів клієнтів тощо. */
export function useDownloadOpenApi() {
  return useMutation({
    mutationFn: () => apiGet<unknown>(ENDPOINTS.APP_ACCESS.OPENAPI),
    onSuccess: (document) =>
      downloadBlob(
        new Blob([JSON.stringify(document, null, 2)], { type: 'application/json' }),
        'mykpefk-openapi.json'
      ),
  })
}
