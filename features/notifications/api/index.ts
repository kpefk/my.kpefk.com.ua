'use client'

import {
  type InfiniteData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'

import { apiGet, apiPatch, apiPost } from '@/lib/api/client'
import { ENDPOINTS } from '@/lib/api/endpoints'

import type {
  MarkAllReadResultDto,
  NotificationCategory,
  NotificationDto,
  NotificationPageDto,
  NotificationPreferencesDto,
  UnreadCountDto,
  UpdateNotificationPreferencesPayload,
} from '../types'

// ─── Query key factory ────────────────────────────────────────────────────────

export const notificationsKeys = {
  all: ['notifications'] as const,
  feeds: () => [...notificationsKeys.all, 'feed'] as const,
  feed: (category: NotificationCategory | null, limit: number) =>
    [...notificationsKeys.feeds(), category ?? 'all', limit] as const,
  unreadCount: () => [...notificationsKeys.all, 'unread-count'] as const,
  preferences: () => [...notificationsKeys.all, 'preferences'] as const,
}

/** Нові сповіщення приходять лише з бекенду (без websocket) — опитуємо. */
const POLL_INTERVAL_MS = 60_000

type FeedData = InfiniteData<NotificationPageDto, string | null>

// ─── Feed ─────────────────────────────────────────────────────────────────────

export function useNotificationsFeed(
  category: NotificationCategory | null = null,
  { limit = 20, enabled = true }: { limit?: number; enabled?: boolean } = {}
) {
  return useInfiniteQuery({
    queryKey: notificationsKeys.feed(category, limit),
    queryFn: ({ pageParam }) =>
      apiGet<NotificationPageDto>(ENDPOINTS.NOTIFICATIONS.LIST, {
        params: {
          limit,
          ...(pageParam ? { cursor: pageParam } : {}),
          ...(category ? { category } : {}),
        },
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    staleTime: 30_000,
    enabled,
  })
}

export function useUnreadNotificationsCount() {
  return useQuery({
    queryKey: notificationsKeys.unreadCount(),
    queryFn: () => apiGet<UnreadCountDto>(ENDPOINTS.NOTIFICATIONS.UNREAD_COUNT),
    select: (data) => data.unreadCount,
    refetchInterval: POLL_INTERVAL_MS,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: true,
    staleTime: 30_000,
  })
}

/** Оптимістично ставить `readAt` у всіх завантажених стрічках. */
function patchFeeds(
  queryClient: ReturnType<typeof useQueryClient>,
  update: (item: NotificationDto) => NotificationDto
) {
  queryClient.setQueriesData<FeedData>({ queryKey: notificationsKeys.feeds() }, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({ ...page, items: page.items.map(update) })),
        }
      : data
  )
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => apiPatch<NotificationDto>(ENDPOINTS.NOTIFICATIONS.READ(id)),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: notificationsKeys.feeds() })
      const now = new Date().toISOString()
      patchFeeds(queryClient, (item) =>
        item.id === id && !item.readAt ? { ...item, readAt: now } : item
      )
      queryClient.setQueryData<UnreadCountDto>(notificationsKeys.unreadCount(), (prev) =>
        prev ? { unreadCount: Math.max(0, prev.unreadCount - 1) } : prev
      )
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: notificationsKeys.all })
    },
  })
}

export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => apiPost<MarkAllReadResultDto>(ENDPOINTS.NOTIFICATIONS.READ_ALL),
    onMutate: async () => {
      await queryClient.cancelQueries({ queryKey: notificationsKeys.feeds() })
      const now = new Date().toISOString()
      patchFeeds(queryClient, (item) => (item.readAt ? item : { ...item, readAt: now }))
      queryClient.setQueryData<UnreadCountDto>(notificationsKeys.unreadCount(), { unreadCount: 0 })
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: notificationsKeys.all })
    },
  })
}

// ─── Preferences ──────────────────────────────────────────────────────────────

export function useNotificationPreferences() {
  return useQuery({
    queryKey: notificationsKeys.preferences(),
    queryFn: () => apiGet<NotificationPreferencesDto>(ENDPOINTS.NOTIFICATIONS.PREFERENCES),
    staleTime: 5 * 60_000,
  })
}

export function useUpdateNotificationPreferences() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: UpdateNotificationPreferencesPayload) =>
      apiPatch<NotificationPreferencesDto>(ENDPOINTS.NOTIFICATIONS.PREFERENCES, payload),
    onMutate: async (payload) => {
      await queryClient.cancelQueries({ queryKey: notificationsKeys.preferences() })
      const previous = queryClient.getQueryData<NotificationPreferencesDto>(
        notificationsKeys.preferences()
      )
      if (previous) {
        queryClient.setQueryData(notificationsKeys.preferences(), { ...previous, ...payload })
      }
      return { previous }
    },
    onError: (_err, _payload, context) => {
      if (context?.previous) {
        queryClient.setQueryData(notificationsKeys.preferences(), context.previous)
      }
    },
    onSuccess: (data) => {
      queryClient.setQueryData(notificationsKeys.preferences(), data)
    },
  })
}
