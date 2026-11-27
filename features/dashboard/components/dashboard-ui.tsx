'use client'

import Link from 'next/link'
import { ArrowRight } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

/** Заголовок сторінки: назва + контекст (роль, навчальний рік, семестр). */
export function PageHeading({
  title,
  context,
}: {
  title: React.ReactNode
  context?: React.ReactNode
}) {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
      {context && <p className="mt-1 text-sm text-muted-foreground">{context}</p>}
    </div>
  )
}

/** Плитка з ключовим показником: підпис, число, пояснення. */
export function StatCard({
  label,
  value,
  hint,
  href,
  isLoading,
  tone = 'default',
}: {
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  href?: string
  isLoading?: boolean
  /** `warning` — число потребує уваги (напр. відвідуваність < 75%). */
  tone?: 'default' | 'warning'
}) {
  const body = (
    <div
      className={cn(
        'flex h-full flex-col gap-2 rounded-2xl border border-border bg-card p-5',
        href && 'transition-colors hover:bg-muted/50',
      )}
    >
      <p className="text-sm text-muted-foreground">{label}</p>
      {isLoading ? (
        <Skeleton className="h-8 w-16" />
      ) : (
        <p
          className={cn(
            'font-mono text-2xl font-medium tabular-nums',
            tone === 'warning' && 'text-amber-600 dark:text-amber-400',
          )}
        >
          {value}
        </p>
      )}
      {hint && !isLoading && <p className="text-sm text-muted-foreground">{hint}</p>}
    </div>
  )

  return href ? (
    <Link
      href={href}
      className="block h-full rounded-2xl focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      {body}
    </Link>
  ) : (
    body
  )
}

/** Секція-картка з заголовком і опційним посиланням. */
export function DashboardSection({
  title,
  description,
  href,
  hrefLabel = 'Перейти',
  children,
  className,
}: {
  title: string
  description?: string
  href?: string
  hrefLabel?: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section
      className={cn('flex flex-col gap-4 rounded-2xl border border-border bg-card p-5', className)}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-medium">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        {href && (
          <Link
            href={href}
            className="inline-flex shrink-0 items-center gap-1 text-sm text-primary hover:underline"
          >
            {hrefLabel}
            <ArrowRight className="size-3.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  )
}

/** Порожній стан усередині секції. */
export function EmptyHint({ children }: { children: React.ReactNode }) {
  return <p className="py-6 text-center text-sm text-muted-foreground">{children}</p>
}

export interface QuickLink {
  href: string
  label: string
  icon: React.ElementType
}

/** Сітка швидких переходів. */
export function QuickLinks({ links }: { links: QuickLink[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {links.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="flex h-10 items-center gap-2 rounded-lg border border-border px-3 text-sm transition-colors hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <Icon className="size-4 shrink-0 text-muted-foreground" strokeWidth={1.5} />
          <span className="truncate">{label}</span>
        </Link>
      ))}
    </div>
  )
}
