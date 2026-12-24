'use client'

import { useMemo, useState } from 'react'
import { CheckCircle2, ChevronDown, Loader2, TriangleAlert, WandSparkles } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { type useAutofillBatch, useBatchReadiness } from '../api'
import type { BatchReadiness, ReadinessIssue } from '../types'
import { ComponentNamesDialog } from './ComponentNamesDialog'

interface IssueGroup extends ReadinessIssue {
  students: { id: string; fullName: string; hint: string; message: string }[]
}

/**
 * Групує зауваження за полем: «акредитації бракує у 30 дипломах» — це одна дія,
 * а не тридцять. Спершу пропуски, потім те, що варто перевірити.
 */
function groupIssues(data: BatchReadiness): IssueGroup[] {
  const groups = new Map<string, IssueGroup>()
  for (const item of data.items) {
    for (const issue of item.issues) {
      const group = groups.get(issue.code) ?? { ...issue, students: [] }
      group.students.push({
        id: item.diplomaId,
        fullName: item.fullName,
        hint: issue.hint,
        message: issue.message,
      })
      groups.set(issue.code, group)
    }
  }
  return [...groups.values()].sort(
    (a, b) =>
      Number(a.level === 'check') - Number(b.level === 'check') ||
      b.students.length - a.students.length,
  )
}

/** Для зауважень з різним текстом у кожного здобувача заголовок — спільний. */
const GROUP_TITLES: Record<string, string> = {
  grades: 'Освітні компоненти без оцінки',
  ects: 'Сума кредитів відрізняється від плану',
  professionalQualification: 'Професійна кваліфікація з ЄДЕБО',
  componentNamesEn: 'Освітні компоненти без англійської назви',
  specializationEn: 'Спеціалізація без англійської назви',
}

interface DiplomaReadinessPanelProps {
  batchId: string
  /** Спільне зі сторінкою: після імпорту заповнення запускається саме. */
  autofill: ReturnType<typeof useAutofillBatch>
  onOpenDiploma: (id: string) => void
}

export function DiplomaReadinessPanel({
  batchId,
  autofill,
  onOpenDiploma,
}: DiplomaReadinessPanelProps) {
  const { data, isLoading, isError } = useBatchReadiness(batchId)
  const isFilling = autofill.isPending && autofill.variables === batchId
  const [expanded, setExpanded] = useState<string | null>(null)
  const [translating, setTranslating] = useState(false)

  const groups = useMemo(() => (data ? groupIssues(data) : []), [data])
  const review = (autofill.variables === batchId && autofill.data?.result.review) || []

  return (
    <section
      aria-label="Готовність до друку"
      className="rounded-lg border border-border bg-card p-4 flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-semibold">Готовність до друку</h2>
          {isFilling ? (
            <p className="text-sm text-muted-foreground" role="status">
              Підтягуємо дані здобувачів, оцінки та свідоцтва з ЄДЕБО. Це може тривати кілька
              хвилин.
            </p>
          ) : isLoading ? (
            <Skeleton className="h-4 w-56 mt-1" />
          ) : isError ? (
            <p className="text-sm text-destructive">Не вдалося перевірити дані партії</p>
          ) : (
            data && (
              <p className="text-sm text-muted-foreground">
                Повністю заповнено {data.ready} з {data.total} дипломів
              </p>
            )
          )}
        </div>
        <Button
          size="sm"
          onClick={() => autofill.mutate(batchId)}
          disabled={autofill.isPending}
        >
          {isFilling ? (
            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
          ) : (
            <WandSparkles className="w-4 h-4 mr-1.5" />
          )}
          {isFilling ? 'Заповнення…' : 'Заповнити автоматично'}
        </Button>
      </div>

      {data && groups.length === 0 && (
        <p className="flex items-center gap-2 text-sm text-success">
          <CheckCircle2 className="w-4 h-4" /> Усі поля дипломів і додатків заповнено
        </p>
      )}

      {groups.length > 0 && (
        <ul className="divide-y divide-border/60 border-t border-border/60">
          {groups.map((g) => {
            const isOpen = expanded === g.code
            const title = GROUP_TITLES[g.code]
            return (
              <li key={g.code} className="py-2">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setExpanded(isOpen ? null : g.code)}
                  className="w-full flex items-start gap-2 text-left text-sm"
                >
                  <TriangleAlert
                    className={cn(
                      'w-4 h-4 mt-0.5 shrink-0',
                      g.level === 'missing' ? 'text-destructive' : 'text-warning',
                    )}
                  />
                  <span className="flex-1 min-w-0">
                    <span className="font-medium">{title ?? g.message}</span>
                    {!title && (
                      <span className="block text-xs text-muted-foreground">{g.hint}</span>
                    )}
                  </span>
                  <Badge variant="outline">{g.students.length}</Badge>
                  <ChevronDown
                    className={cn('w-4 h-4 mt-0.5 transition-transform', isOpen && 'rotate-180')}
                  />
                </button>
                {g.code === 'componentNamesEn' && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2 ml-6"
                    onClick={() => setTranslating(true)}
                  >
                    Внести назви
                  </Button>
                )}
                {isOpen && (
                  <ul className="mt-2 ml-6 flex flex-col gap-1">
                    {g.students.map((s) => (
                      <li key={s.id} className="text-sm">
                        <button
                          type="button"
                          onClick={() => onOpenDiploma(s.id)}
                          className="underline-offset-2 hover:underline"
                        >
                          {s.fullName}
                        </button>
                        {title && (
                          <span className="text-xs text-muted-foreground">
                            {' '}
                            {s.message}. {s.hint}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
      )}

      {review.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">
            Перевірте оцінки, визначені за правилом ({review.length})
          </summary>
          <ul className="mt-2 flex flex-col gap-2">
            {review.map((r) => (
              <li key={r.diplomaId}>
                <button
                  type="button"
                  onClick={() => onOpenDiploma(r.diplomaId)}
                  className="font-medium underline-offset-2 hover:underline"
                >
                  {r.fullName}
                </button>
                <ul className="text-xs text-muted-foreground">
                  {r.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </details>
      )}
      {translating && (
        <ComponentNamesDialog batchId={batchId} onClose={() => setTranslating(false)} />
      )}
    </section>
  )
}
