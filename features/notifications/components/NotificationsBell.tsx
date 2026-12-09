'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Bell, BellOff, CheckCheck } from 'lucide-react'

import { HeaderIconButton } from '@/components/dashboard/header-icon-button'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Skeleton } from '@/components/ui/skeleton'

import {
  useMarkAllNotificationsRead,
  useNotificationsFeed,
  useUnreadNotificationsCount,
} from '../api'
import { NotificationItem } from './notification-item'

const PREVIEW_LIMIT = 8

export function NotificationsBell() {
  const [open, setOpen] = useState(false)
  const { data: unreadCount = 0 } = useUnreadNotificationsCount()
  // Стрічку вантажимо лише коли панель відкрита.
  const feed = useNotificationsFeed(null, { limit: PREVIEW_LIMIT, enabled: open })
  const markAll = useMarkAllNotificationsRead()

  const items = feed.data?.pages[0]?.items ?? []
  const badge = unreadCount > 99 ? '99+' : String(unreadCount)

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <HeaderIconButton
          aria-label={unreadCount > 0 ? `Сповіщення: ${unreadCount} непрочитаних` : 'Сповіщення'}
          className="relative"
        >
          <Bell className="size-5" />
          {unreadCount > 0 && (
            <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold-400 px-1 text-[10px] font-semibold leading-none text-neutral-900 ring-2 ring-card tabular-nums">
              {badge}
            </span>
          )}
        </HeaderIconButton>
      </PopoverTrigger>
      <PopoverContent align="end" sideOffset={8} className="w-[min(24rem,calc(100vw-1.5rem))] p-0">
        <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
          <div>
            <p className="font-heading text-sm font-semibold">Сповіщення</p>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0 ? `Непрочитаних: ${unreadCount}` : 'Усе прочитано'}
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            disabled={unreadCount === 0 || markAll.isPending}
            onClick={() => markAll.mutate()}
          >
            <CheckCheck className="size-4" />
            Прочитати всі
          </Button>
        </div>

        <div className="max-h-[min(28rem,70vh)] overflow-y-auto p-1.5">
          {feed.isLoading ? (
            <div className="space-y-1.5 p-1.5">
              {Array.from({ length: 3 }, (_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          ) : feed.isError ? (
            <p className="px-3 py-8 text-center text-sm text-muted-foreground">
              Не вдалося завантажити сповіщення
            </p>
          ) : items.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-3 py-10 text-center text-sm text-muted-foreground">
              <BellOff className="size-6" />
              Сповіщень поки немає
            </div>
          ) : (
            items.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                compact
                onNavigate={() => setOpen(false)}
              />
            ))
          )}
        </div>

        <div className="border-t border-border p-1.5">
          <Button variant="ghost" className="w-full" asChild>
            <Link href="/notifications" onClick={() => setOpen(false)}>
              Усі сповіщення
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}
