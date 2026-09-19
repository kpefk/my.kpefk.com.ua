'use client'

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'

import { apiGet, apiPost } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'

import type { FirstAdministratorDto, SetupStatusDto } from '../types'

// ── Query key factory ─────────────────────────────────────────────

export const setupKeys = {
  status: () => ['setup', 'status'] as const,
}

// ── Queries ───────────────────────────────────────────────────────

/**
 * Чи потрібне первинне налаштування системи.
 *
 * `retry: false` — маршрут публічний і обмежений 20 запитами/хв; повторні
 * спроби після 429 лише погіршили б ситуацію. `staleTime: Infinity` — стан
 * змінюється рівно один раз за життя інсталяції.
 */
export function useSetupStatus(enabled = true) {
  return useQuery({
    queryKey: setupKeys.status(),
    queryFn: () => apiGet<SetupStatusDto>(ENDPOINTS.SETUP.STATUS),
    enabled,
    retry: false,
    staleTime: Infinity,
  })
}

// ── Mutations ─────────────────────────────────────────────────────

/** Створює першого адміністратора. Доступно лише на порожній системі. */
export function useCreateFirstAdministrator() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: { email: string; password: string }) =>
      apiPost<FirstAdministratorDto>(ENDPOINTS.SETUP.ADMINISTRATOR, data),
    onSuccess: () => {
      // Обовʼязково: статус кешується зі `staleTime: Infinity`, тож без цього
      // рядка сторінка входу прочитала б застаріле `needsSetup: true` і одразу
      // відправила користувача назад на /setup — нескінченне коло після
      // успішного створення адміністратора.
      queryClient.setQueryData(setupKeys.status(), { needsSetup: false })
      toast.success('Адміністратора створено. Увійдіть під цими даними.')
    },
  })
}
