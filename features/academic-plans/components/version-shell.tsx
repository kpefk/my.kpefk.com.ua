'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { ArrowLeft, CalendarDays, GitBranch, Layers } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { ElectiveThresholdBadge } from '@/features/individual-plans/components/ElectiveThresholdBadge'
import { cn } from '@/lib/utils'

import { type CurriculumVersionDetailDto } from '../types'

interface VersionShellProps {
  curriculumId: string
  versionId: string
  version: CurriculumVersionDetailDto | undefined
  isLoading: boolean
  children: React.ReactNode
}

const TABS = [
  { label: 'Структура', icon: Layers, segment: 'structure' },
  { label: 'Групи', icon: GitBranch, segment: 'groups' },
  { label: 'РНП', icon: CalendarDays, segment: 'working' },
] as const

function VersionStatus({ version }: { version: CurriculumVersionDetailDto }) {
  const tone = !version.isPublished ? 'accent' : version.deprecatedAt ? 'hollow' : 'solid'
  const label = !version.isPublished ? 'Чернетка' : version.deprecatedAt ? 'Застаріла' : 'Опублікована'
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
      <span
        aria-hidden
        className={cn(
          'size-2 rounded-full',
          tone === 'solid' && 'bg-foreground/70',
          tone === 'accent' && 'bg-primary',
          tone === 'hollow' && 'border border-muted-foreground/50',
        )}
      />
      {label}
    </span>
  )
}

export function VersionShell({
  curriculumId,
  versionId,
  version,
  isLoading,
  children,
}: VersionShellProps) {
  const pathname = usePathname()
  const base = `/academic-plans/${curriculumId}/versions/${versionId}`

  return (
    <div className="flex flex-col gap-0">
      {/* Back link */}
      <div className="px-4 pt-4 sm:px-6">
        <Link
          href={`/academic-plans/${curriculumId}`}
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
          {version?.curriculum?.program?.name ?? 'Навчальний план'}
        </Link>
      </div>

      {/* Version header */}
      <div className="px-4 pb-4 pt-3 sm:px-6">
        {isLoading ? (
          <Skeleton className="h-8 w-64" />
        ) : version ? (
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <h1 className="text-2xl font-medium tracking-tight">
              Версія <span className="font-mono">v{version.versionNumber}</span>
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
              <VersionStatus version={version} />
              <ElectiveThresholdBadge versionId={version.id} />
            </div>
          </div>
        ) : null}
      </div>

      {/* Tab navigation */}
      <div className="border-b border-border px-4 sm:px-6">
        <nav aria-label="Розділи версії" className="-mb-px flex">
          {TABS.map(({ label, icon: Icon, segment }) => {
            const href = `${base}/${segment}`
            const isActive = pathname.startsWith(href)
            return (
              <Link
                key={segment}
                href={href}
                aria-current={isActive ? 'page' : undefined}
                className={cn(
                  'inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-medium transition-colors',
                  isActive
                    ? 'border-foreground text-foreground'
                    : 'border-transparent text-muted-foreground hover:border-border hover:text-foreground',
                )}
              >
                <Icon size={16} strokeWidth={1.5} />
                {label}
              </Link>
            )
          })}
        </nav>
      </div>

      {/* Page content */}
      <div className="flex-1">{children}</div>
    </div>
  )
}
