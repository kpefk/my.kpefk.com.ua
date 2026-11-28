'use client'

import { useState } from 'react'
import { BookOpen, CloudOff, Loader2, RotateCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { LESSON_TYPE_LABELS } from '@/features/schedule/types'

import { useMyJournal } from '../api'
import { cellMark } from '../lib/grid-cell'
import { nationalShort, resultMark } from '../lib/finals-cell'
import {
  ATTENDANCE_STATUS_LABELS,
  type MyJournalDisciplineDto,
  type MyJournalLessonDto,
  SHEET_KIND_LABEL,
} from '../types'

/**
 * «Мої оцінки» студента: поточні оцінки й відвідуваність по дисциплінах,
 * атестації, результати закритих відомостей і чинна семестрова.
 */
export function MyJournal({ academicYear }: { academicYear: string }) {
  const { data, isLoading, isError, isFetching, refetch } = useMyJournal(academicYear)
  const [semester, setSemester] = useState<number | null>(null)

  if (isError && !data) {
    return (
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <CloudOff className="size-4" />
        <span>Не вдалося завантажити оцінки</span>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? <Loader2 className="animate-spin" /> : <RotateCw />}
          Спробувати ще раз
        </Button>
      </div>
    )
  }
  if (isLoading || !data) return <Skeleton className="h-64 w-full" />

  if (data.disciplines.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-muted">
          <BookOpen className="size-5 text-muted-foreground" strokeWidth={1.5} />
        </div>
        <p className="max-w-md text-sm text-muted-foreground">
          У цьому навчальному році в журналі ще немає ваших занять.
        </p>
      </div>
    )
  }

  // Типово — останній семестр, у якому вже є заняття.
  const active = semester !== null && data.semesters.includes(semester)
    ? semester
    : (data.semesters[data.semesters.length - 1] ?? null)
  const disciplines = data.disciplines.filter((d) => d.semesterNumber === active)

  return (
    <div className="flex flex-col gap-4">
      {data.semesters.length > 1 && (
        <ButtonGroup aria-label="Семестр">
          {data.semesters.map((n) => (
            <Button
              key={n}
              variant={n === active ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSemester(n)}
            >
              {n} семестр
            </Button>
          ))}
        </ButtonGroup>
      )}
      <div className="grid gap-3 lg:grid-cols-2">
        {disciplines.map((d) => (
          <DisciplineCard key={d.componentTermId} discipline={d} />
        ))}
      </div>
    </div>
  )
}

function DisciplineCard({ discipline: d }: { discipline: MyJournalDisciplineDto }) {
  const pass = d.gradeScale === 'FIVE_POINT' ? 3 : 4
  const attended = d.stats.present + d.stats.late
  const marked = attended + d.stats.absent + d.stats.excused

  return (
    <section className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-medium leading-snug">
            {d.componentCode ? `${d.componentCode}. ` : ''}
            {d.subjectName}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {d.controlForm === 'EXAM'
              ? 'Екзамен'
              : d.controlForm === 'CREDIT'
                ? 'Залік'
                : d.controlForm === 'GRADED_CREDIT'
                  ? 'Диференційований залік'
                  : 'Семестрова оцінка'}
            {' · '}
            {d.gradeScale === 'FIVE_POINT' ? 'поточні 1–5' : 'поточні 1–12'}
          </p>
        </div>
        <FinalBadge discipline={d} pass={pass} />
      </header>

      <dl className="grid grid-cols-3 gap-2 text-sm">
        <Stat label="Середній бал" value={d.stats.averageGrade?.toFixed(1) ?? '—'} />
        <Stat
          label="Відвідано"
          value={marked > 0 ? `${attended} з ${marked}` : '—'}
        />
        <Stat
          label="Пропуски"
          value={
            d.stats.absent + d.stats.excused > 0
              ? `${d.stats.absent} н · ${d.stats.excused} нп`
              : '0'
          }
          hint={d.stats.madeUp > 0 ? `відпрацьовано ${d.stats.madeUp}` : undefined}
          danger={d.stats.absent - d.stats.madeUp > 0}
        />
      </dl>

      {d.lessons.length > 0 && (
        <div className="flex flex-wrap gap-1" aria-label="Заняття">
          {d.lessons.map((l, i) => (
            <LessonChip key={`${l.date}-${i}`} lesson={l} />
          ))}
        </div>
      )}

      {(d.thematic.length > 0 || d.currentGrade !== null || d.sheets.length > 0) && (
        <ul className="flex flex-col divide-y divide-border border-t border-border text-sm">
          {d.thematic.map((t, i) => (
            <Row
              key={`t-${i}`}
              label={t.title}
              sub={formatDate(t.date)}
              value={t.notAttested ? 'н/а' : (t.value?.toString() ?? '—')}
              danger={t.notAttested || (t.value !== null && t.value < pass)}
            />
          ))}
          {d.currentGrade !== null && (
            <Row label="Семестрова за атестаціями" value={String(d.currentGrade)} />
          )}
          {d.sheets.map((s) => (
            <Row
              key={s.kind}
              label={SHEET_KIND_LABEL[s.kind]}
              sub={s.controlDate ? formatDate(s.controlDate) : undefined}
              value={resultMark(s) || '—'}
              danger={
                !s.admitted ||
                s.outcome === 'ABSENT' ||
                s.outcome === 'ABSENT_EXCUSED' ||
                s.nationalGrade === 'NOT_PASSED' ||
                s.nationalGrade === 'UNSATISFACTORY'
              }
            />
          ))}
        </ul>
      )}
    </section>
  )
}

function FinalBadge({ discipline: d, pass }: { discipline: MyJournalDisciplineDto; pass: number }) {
  const r = d.result
  if (!r) {
    return (
      <span className="shrink-0 rounded-md border border-dashed border-border px-2 py-1 text-xs text-muted-foreground">
        ще не виставлено
      </span>
    )
  }
  const failing =
    r.nationalGrade === 'UNSATISFACTORY' ||
    r.nationalGrade === 'NOT_PASSED' ||
    (r.finalGrade !== null && r.finalGrade < pass)
  return (
    <span
      title={[
        'Семестрова оцінка',
        r.attempt > 1 ? `спроба ${r.attempt}` : null,
        r.isAdjusted ? 'скоригована' : null,
      ]
        .filter(Boolean)
        .join(' · ')}
      className={cn(
        'shrink-0 rounded-md px-2.5 py-1 text-center font-mono text-sm font-semibold tabular-nums',
        failing ? 'bg-red-600/10 text-red-700 dark:text-red-300' : 'bg-primary/10 text-primary',
      )}
    >
      {r.finalGrade !== null ? r.finalGrade : nationalShort(r.nationalGrade)}
      {r.attempt > 1 && <sup className="ml-0.5 text-[10px] font-normal">{r.attempt}</sup>}
    </span>
  )
}

function Stat({
  label,
  value,
  hint,
  danger,
}: {
  label: string
  value: string
  hint?: string
  danger?: boolean
}) {
  return (
    <div className="flex flex-col gap-0.5 rounded-lg bg-muted/40 px-2.5 py-2">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('font-medium tabular-nums', danger && 'text-red-700 dark:text-red-300')}>
        {value}
      </dd>
      {hint && <dd className="text-[11px] text-muted-foreground">{hint}</dd>}
    </div>
  )
}

function Row({
  label,
  sub,
  value,
  danger,
}: {
  label: string
  sub?: string
  value: string
  danger?: boolean
}) {
  return (
    <li className="flex items-center justify-between gap-3 py-1.5">
      <span className="min-w-0 truncate">
        {label}
        {sub && <span className="ml-1.5 text-xs text-muted-foreground">{sub}</span>}
      </span>
      <span
        className={cn(
          'shrink-0 font-mono font-semibold tabular-nums',
          danger && 'text-red-700 dark:text-red-300',
        )}
      >
        {value}
      </span>
    </li>
  )
}

function LessonChip({ lesson: l }: { lesson: MyJournalLessonDto }) {
  const mark = cellMark(l.status === null ? null : { status: l.status, grade: l.grade, madeUp: l.madeUp })
  const title = [
    formatDate(l.date),
    LESSON_TYPE_LABELS[l.lessonType as keyof typeof LESSON_TYPE_LABELS] ?? l.lessonType,
    l.status ? ATTENDANCE_STATUS_LABELS[l.status] : 'немає відмітки',
    l.grade !== null ? `оцінка ${l.grade}` : null,
    l.madeUp ? 'відпрацьовано' : null,
    l.topic ? `Тема: ${l.topic}` : null,
  ]
    .filter(Boolean)
    .join(' · ')
  return (
    <span
      title={title}
      className={cn(
        'flex h-9 min-w-9 flex-col items-center justify-center rounded-md border border-border px-1 font-mono leading-none tabular-nums',
        l.grade === null && l.status === 'ABSENT' && !l.madeUp && 'border-red-600/30 text-red-700 dark:text-red-300',
        l.grade === null && l.status === 'EXCUSED' && 'text-sky-700 dark:text-sky-300',
        l.madeUp && 'text-muted-foreground line-through',
      )}
    >
      <span className="text-sm font-semibold">{mark || '·'}</span>
      <span className="mt-0.5 text-[9px] text-muted-foreground no-underline">
        {l.date.slice(8, 10)}.{l.date.slice(5, 7)}
      </span>
    </span>
  )
}

function formatDate(ymd: string): string {
  return `${ymd.slice(8, 10)}.${ymd.slice(5, 7)}`
}
