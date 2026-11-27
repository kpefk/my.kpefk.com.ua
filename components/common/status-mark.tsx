import { cn } from '@/lib/utils'

export type StatusMarkTone = 'solid' | 'accent' | 'hollow' | 'destructive'

interface StatusMarkProps {
  /** solid — є/активно, accent — потребує дії, hollow — немає/архів, destructive — заблоковано */
  tone: StatusMarkTone
  children: React.ReactNode
  className?: string
}

/** Тихий статус: точка або кільце + текст. Замінює кольорові бейджі статусів. */
export function StatusMark({ tone, children, className }: StatusMarkProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 whitespace-nowrap text-sm',
        tone === 'destructive' ? 'text-destructive' : 'text-muted-foreground',
        className,
      )}
    >
      <span
        aria-hidden
        className={cn(
          'size-2 shrink-0 rounded-full',
          tone === 'solid' && 'bg-foreground/70',
          tone === 'accent' && 'bg-primary',
          tone === 'hollow' && 'border border-muted-foreground/50',
          tone === 'destructive' && 'bg-destructive',
        )}
      />
      {children}
    </span>
  )
}
