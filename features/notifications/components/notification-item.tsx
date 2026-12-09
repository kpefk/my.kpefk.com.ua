'use client'

import Link from 'next/link'

import { cn } from '@/lib/utils'

import { useMarkNotificationRead } from '../api'
import {
  CATEGORY_META,
  formatNotificationTime,
  formatNotificationTimeFull,
  notificationHref,
} from '../lib'
import type { NotificationDto } from '../types'

interface NotificationItemProps {
  notification: NotificationDto
  /** Компактний рядок для випадного списку в шапці. */
  compact?: boolean
  onNavigate?: () => void
}

export function NotificationItem({ notification, compact, onNavigate }: NotificationItemProps) {
  const markRead = useMarkNotificationRead()
  const meta = CATEGORY_META[notification.category] ?? CATEGORY_META.schedule
  const Icon = meta.icon
  const unread = notification.readAt == null
  const href = notificationHref(notification)

  const handleClick = () => {
    if (unread) markRead.mutate(notification.id)
    if (href) onNavigate?.()
  }

  const content = (
    <>
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-xl',
          compact ? 'size-9' : 'size-10',
          meta.className
        )}
      >
        <Icon className="size-4.5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-2">
          <span
            className={cn(
              'flex-1 text-sm leading-snug',
              unread ? 'font-semibold text-foreground' : 'font-medium text-foreground/80'
            )}
          >
            {notification.title}
          </span>
          {unread && (
            <span className="mt-1.5 size-2 shrink-0 rounded-full bg-primary" aria-label="Непрочитане" />
          )}
        </span>
        <span
          className={cn(
            'mt-0.5 block text-sm text-muted-foreground',
            compact && 'line-clamp-2'
          )}
        >
          {notification.body}
        </span>
        <span
          className="mt-1 block text-xs text-muted-foreground/80"
          title={formatNotificationTimeFull(notification.createdAt)}
        >
          {compact ? null : `${meta.label} · `}
          {formatNotificationTime(notification.createdAt)}
        </span>
      </span>
    </>
  )

  const className = cn(
    'flex w-full gap-3 rounded-xl p-3 text-left transition-colors hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
    unread && 'bg-primary/5'
  )

  if (href) {
    return (
      <Link href={href} onClick={handleClick} className={className}>
        {content}
      </Link>
    )
  }

  return (
    <button type="button" onClick={handleClick} className={className}>
      {content}
    </button>
  )
}
