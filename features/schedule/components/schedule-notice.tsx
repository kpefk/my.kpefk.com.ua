import { AlertTriangle, type LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

const TONE: Record<'warning' | 'danger' | 'info', { box: string; icon: string }> = {
  // Тиха панель: колір несе лише іконка, щоб справжні конфлікти в сітці лишались помітними.
  warning: { box: 'bg-muted/60 text-muted-foreground', icon: 'text-amber-600 dark:text-amber-400' },
  info: { box: 'bg-muted/60 text-muted-foreground', icon: 'text-muted-foreground' },
  // Блокує публікацію — єдиний тон, що забарвлює саму панель.
  danger: { box: 'border border-destructive/40 bg-destructive/5 text-foreground', icon: 'text-destructive' },
}

/** Пояснювальна панель конструктора розкладу (блокування, попередження, підказки). */
export function ScheduleNotice({
  tone = 'warning',
  icon: Icon = AlertTriangle,
  children,
  className,
}: {
  tone?: 'warning' | 'danger' | 'info'
  icon?: LucideIcon
  children: React.ReactNode
  className?: string
}) {
  const t = TONE[tone]
  return (
    <div className={cn('flex items-start gap-3 rounded-lg px-4 py-3 text-sm', t.box, className)}>
      <Icon className={cn('mt-0.5 size-4 shrink-0', t.icon)} strokeWidth={1.75} />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
