'use client'

import { useState } from 'react'
import Link from 'next/link'
import { BellOff, CheckCheck, Loader2, Settings2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import {
  useMarkAllNotificationsRead,
  useNotificationsFeed,
  useUnreadNotificationsCount,
} from '../api'
import { CATEGORY_META, FEED_FILTER_CATEGORIES } from '../lib'
import type { NotificationCategory } from '../types'
import { NotificationItem } from './notification-item'

export function NotificationsClient() {
  const [category, setCategory] = useState<NotificationCategory | null>(null)
  const feed = useNotificationsFeed(category)
  const { data: unreadCount = 0 } = useUnreadNotificationsCount()
  const markAll = useMarkAllNotificationsRead()

  const items = feed.data?.pages.flatMap((page) => page.items) ?? []

  const filters: { value: NotificationCategory | null; label: string }[] = [
    { value: null, label: 'Усі' },
    ...FEED_FILTER_CATEGORIES.map((value) => ({ value, label: CATEGORY_META[value].label })),
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Сповіщення</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Зміни розкладу, нагадування, опитування та події безпеки
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" asChild>
            <Link href="/settings#notifications">
              <Settings2 className="size-4" />
              Налаштування
            </Link>
          </Button>
          <Button
            variant="outline"
            disabled={unreadCount === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck className="size-4" />
            Прочитати всі
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Фільтр за категорією">
        {filters.map(({ value, label }) => (
          <button
            key={value ?? 'all'}
            type="button"
            aria-pressed={category === value}
            onClick={() => setCategory(value)}
            className={cn(
              'rounded-full border px-3 py-1.5 text-sm font-medium transition-colors',
              category === value
                ? 'border-primary bg-primary text-primary-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground'
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-card p-2 sm:p-3">
        {feed.isLoading ? (
          <div className="space-y-2 p-1">
            {Array.from({ length: 5 }, (_, i) => (
              <Skeleton key={i} className="h-20 w-full rounded-xl" />
            ))}
          </div>
        ) : feed.isError ? (
          <div className="flex flex-col items-center gap-3 px-4 py-12 text-center text-sm text-muted-foreground">
            Не вдалося завантажити сповіщення
            <Button variant="outline" size="sm" onClick={() => feed.refetch()}>
              Спробувати ще раз
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-2 px-4 py-16 text-center text-sm text-muted-foreground">
            <BellOff className="size-7" />
            {category ? 'У цій категорії сповіщень немає' : 'Сповіщень поки немає'}
          </div>
        ) : (
          <div className="space-y-1">
            {items.map((notification) => (
              <NotificationItem key={notification.id} notification={notification} />
            ))}
          </div>
        )}

        {feed.hasNextPage && (
          <div className="p-2">
            <Button
              variant="ghost"
              className="w-full"
              disabled={feed.isFetchingNextPage}
              onClick={() => feed.fetchNextPage()}
            >
              {feed.isFetchingNextPage && <Loader2 className="size-4 animate-spin" />}
              Показати ще
            </Button>
          </div>
        )}
      </section>
    </div>
  )
}
