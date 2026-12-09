import {
  BookMarked,
  BookOpenCheck,
  Calendar,
  GraduationCap,
  MessageSquareText,
  ShieldCheck,
  UserCheck,
  type LucideIcon,
} from 'lucide-react'

import type { NotificationCategory, NotificationDto } from './types'

export const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; icon: LucideIcon; className: string }
> = {
  schedule: { label: 'Розклад', icon: Calendar, className: 'bg-primary/10 text-primary' },
  grades: {
    label: 'Оцінки',
    icon: GraduationCap,
    className: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  },
  attendance: {
    label: 'Відвідуваність',
    icon: UserCheck,
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  },
  surveys: {
    label: 'Опитування',
    icon: MessageSquareText,
    className: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
  },
  electives: {
    label: 'Вибіркові',
    icon: BookMarked,
    className: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
  },
  journal: {
    label: 'Журнал',
    icon: BookOpenCheck,
    className: 'bg-orange-500/10 text-orange-600 dark:text-orange-400',
  },
  security: { label: 'Безпека', icon: ShieldCheck, className: 'bg-destructive/10 text-destructive' },
}

/** Категорії, які зараз реально надсилає backend — для фільтра стрічки. */
export const FEED_FILTER_CATEGORIES: readonly NotificationCategory[] = [
  'schedule',
  'journal',
  'attendance',
  'surveys',
  'security',
]

/**
 * `data.route` — маршрут мобільного застосунку. Переводимо у сторінку вебкабінету;
 * невідомий маршрут → null (сповіщення лише позначається прочитаним).
 */
const WEB_ROUTE: Record<string, string> = {
  '/schedule': '/schedule',
  // Нагадування викладачу про непозначену відвідуваність — сторінка позначення пар.
  '/journal': '/attendance',
  // Ризик за відвідуваністю для студента — «Мій журнал» у розділі «Успішність».
  '/attendance': '/grades',
  '/group/attendance': '/my-group',
  '/surveys': '/surveys',
  '/settings/security': '/profile/settings',
}

export function notificationHref(notification: NotificationDto): string | null {
  const route = notification.data?.route
  return route ? (WEB_ROUTE[route] ?? null) : null
}

const RELATIVE = new Intl.RelativeTimeFormat('uk-UA', { numeric: 'auto' })
const DATE_SHORT = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'short' })
const DATE_FULL = new Intl.DateTimeFormat('uk-UA', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

/** «щойно», «5 хв тому», «вчора», «3 груд.». */
export function formatNotificationTime(iso: string, now: Date = new Date()): string {
  const date = new Date(iso)
  const diffSec = Math.round((date.getTime() - now.getTime()) / 1000)
  const abs = Math.abs(diffSec)
  if (abs < 60) return 'щойно'
  if (abs < 3600) return RELATIVE.format(Math.round(diffSec / 60), 'minute')
  if (abs < 86_400) return RELATIVE.format(Math.round(diffSec / 3600), 'hour')
  if (abs < 7 * 86_400) return RELATIVE.format(Math.round(diffSec / 86_400), 'day')
  return DATE_SHORT.format(date)
}

export function formatNotificationTimeFull(iso: string): string {
  return DATE_FULL.format(new Date(iso))
}
