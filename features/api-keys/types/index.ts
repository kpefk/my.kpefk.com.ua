import type { ApiTokenDto } from '@/features/auth/types'

export type ApiKeyAction = 'read' | 'write'

export interface ApiKeyEndpointDto {
  method: string
  /** Шлях із параметрами у вигляді `:id`. */
  path: string
  summary: string | null
  query: { name: string; required: boolean; description: string | null }[]
}

/** Право, доступне ключам поточної ролі (GET /auth/api-tokens/scopes). */
export interface ApiKeyScopeDto {
  /** `schedule:read` */
  scope: string
  resource: string
  resourceName: string
  action: ApiKeyAction
  endpoints: ApiKeyEndpointDto[]
}

export const API_KEY_TTL_DAYS = [30, 90, 180, 365] as const
export type ApiKeyTtlDays = (typeof API_KEY_TTL_DAYS)[number]

export interface CreateApiKeyPayload {
  name: string
  scopes: string[]
  expiresInDays: ApiKeyTtlDays
}

/** Відповідь на створення: сам ключ приходить лише тут, один раз. */
export interface CreatedApiKeyDto extends ApiTokenDto {
  key: string
}
