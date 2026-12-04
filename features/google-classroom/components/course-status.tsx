import { ExternalLink } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

import type { ClassroomCourseRowDto } from '../types'

const SYNC_FORMAT = new Intl.DateTimeFormat('uk-UA', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatSyncedAt(iso: string | null): string {
  return iso ? SYNC_FORMAT.format(new Date(iso)) : 'ще не синхронізовано'
}

export function rowTitle(row: ClassroomCourseRowDto): string {
  const code = row.componentCode ? `${row.componentCode}. ` : ''
  const subgroup = row.subgroupNumber > 0 ? ` · підгр. ${row.subgroupNumber}` : ''
  return `${code}${row.subjectName}${subgroup}`
}

/** Стан курсу одним бейджем: не створено / активний / помилка синхронізації / архів. */
export function CourseStatusBadge({ row }: { row: ClassroomCourseRowDto }) {
  const course = row.course
  if (!course) {
    return row.blocker ? (
      <Badge variant="warning" title={row.blocker}>
        Неможливо створити
      </Badge>
    ) : (
      <Badge variant="outline">Не створено</Badge>
    )
  }
  if (course.state === 'ARCHIVED') return <Badge variant="secondary">Архів</Badge>
  if (course.lastSyncError) {
    return (
      <Badge variant="destructive" title={course.lastSyncError}>
        Помилка синхронізації
      </Badge>
    )
  }
  return <Badge variant="success">Активний</Badge>
}

export function OpenCourseButton({ href }: { href: string | null }) {
  if (!href) return null
  return (
    <Button
      variant="ghost"
      size="icon-sm"
      aria-label="Відкрити в Google Classroom"
      title="Відкрити в Google Classroom"
      asChild
    >
      <a href={href} target="_blank" rel="noopener noreferrer">
        <ExternalLink />
      </a>
    </Button>
  )
}
