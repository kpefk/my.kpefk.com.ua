import { cn } from '@/lib/utils'

interface EmptyStateProps {
  title: string
  text?: React.ReactNode
  /** Дія під текстом — кнопка або посилання. */
  action?: React.ReactNode
  className?: string
}

/** Тихий порожній стан для таблиць і панелей: заголовок, пояснення, необов'язкова дія. */
export function EmptyState({ title, text, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center justify-center gap-1 py-16 text-center', className)}>
      <p className="text-base font-medium text-foreground">{title}</p>
      {text && <p className="max-w-md text-sm text-muted-foreground">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  )
}
