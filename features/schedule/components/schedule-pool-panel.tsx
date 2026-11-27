'use client'

import { useDraggable } from '@dnd-kit/core'
import { CheckCircle2, GripVertical, User, Users } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { formatPairs, type ScheduleProgressDto, type ScheduleProgressItemDto } from '../types'

/**
 * Дисципліна в пулі. Тип заняття в конструкторі не показуємо — його згодом
 * визначатиме робоча програма для кожного заняття, — тож пари всіх видів
 * однієї дисципліни зведено в одну картку.
 */
interface PoolSubject {
  curriculumComponentTermId: string
  componentCode: string | null
  subjectName: string
  subgroupCount: number
  requiredPairs: number
  remainingPairs: number
  teacherNames: string[]
  /**
   * Вид заняття з найбільшим залишком. Записом розкладу він досі потрібен
   * бекенду (бюджет пар, викладач, тип аудиторії), але диспетчер його не обирає.
   */
  next: ScheduleProgressItemDto
}

function groupBySubject(items: ScheduleProgressItemDto[]): PoolSubject[] {
  const byTerm = new Map<string, ScheduleProgressItemDto[]>()
  for (const item of items) {
    const list = byTerm.get(item.curriculumComponentTermId)
    if (list) list.push(item)
    else byTerm.set(item.curriculumComponentTermId, [item])
  }

  const result: PoolSubject[] = []
  for (const parts of byTerm.values()) {
    const open = parts.filter((p) => p.remainingPairs > 0)
    const next = [...open].sort((a, b) => b.remainingPairs - a.remainingPairs)[0]
    if (!next) continue
    const teacherNames = [
      ...new Set(
        open
          .map((p) => p.defaultTeacher?.shortName)
          .filter((n): n is string => n !== undefined),
      ),
    ]
    result.push({
      curriculumComponentTermId: next.curriculumComponentTermId,
      componentCode: next.componentCode,
      subjectName: next.subjectName,
      subgroupCount: Math.max(...parts.map((p) => p.subgroupCount)),
      requiredPairs: parts.reduce((s, p) => s + p.requiredPairs, 0),
      remainingPairs: parts.reduce((s, p) => s + p.remainingPairs, 0),
      teacherNames,
      next,
    })
  }
  return result
}

/** Стабільний id draggable-елемента пулу. */
function poolDragId(subject: PoolSubject): string {
  return `pool:${subject.curriculumComponentTermId}`
}

function PoolCard({
  subject,
  disabled,
}: {
  subject: PoolSubject
  disabled: boolean
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: poolDragId(subject),
    data: { source: 'pool', item: subject.next },
    disabled,
  })

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        'rounded-lg border border-border bg-card p-2.5 text-left transition-colors',
        !disabled && 'cursor-grab active:cursor-grabbing hover:border-primary/50',
        isDragging && 'opacity-40',
      )}
    >
      <div className="flex items-start gap-1.5">
        {!disabled && (
          <GripVertical className="w-3.5 h-3.5 shrink-0 mt-0.5 text-muted-foreground/40" />
        )}
        <div className="min-w-0 flex-1">
          <span className="text-xs font-medium leading-snug line-clamp-2">
            {subject.componentCode ? `${subject.componentCode}. ` : ''}
            {subject.subjectName}
          </span>

          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground">
            <span className="font-semibold text-foreground">
              {formatPairs(subject.remainingPairs)}
            </span>
            <span>з {formatPairs(subject.requiredPairs)} пар</span>
            {subject.subgroupCount > 1 && (
              <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                <Users className="w-3 h-3" />
                {subject.subgroupCount} підгр.
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <User className="w-3 h-3 shrink-0 text-primary" />
            <span className="truncate">
              {subject.teacherNames.length > 0
                ? subject.teacherNames.join(', ')
                : '— викладач —'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

interface Props {
  progress: ScheduleProgressDto | undefined
  isLoading: boolean
  /** Перетягування вимкнено (2-й семестр завершено / немає прав). */
  disabled: boolean
}

/**
 * Пул нерозставлених пар: що ще не має місця в сітці. Кожна картка —
 * дисципліна із залишком пар; перетягується стільки разів, скільки пар лишилося.
 */
export function SchedulePoolPanel({ progress, isLoading, disabled }: Props) {
  if (isLoading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-16 w-full" />
      </div>
    )
  }

  if (!progress?.hasWorkingCurriculum) {
    return (
      <p className="text-xs text-muted-foreground py-6 text-center">
        Немає робочого навчального плану на цей рік — пул порожній.
      </p>
    )
  }

  const unplaced = groupBySubject(progress.items)

  if (unplaced.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 text-center">
        <CheckCircle2 className="w-8 h-8 text-primary/50" />
        <p className="text-sm font-medium">Усі пари розставлено</p>
        <p className="text-xs text-muted-foreground max-w-[220px]">
          Норму РНП покрито повністю. Залишок з&apos;явиться тут, якщо
          видалити заняття із сітки.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {unplaced.map((subject) => (
        <PoolCard key={poolDragId(subject)} subject={subject} disabled={disabled} />
      ))}
    </div>
  )
}

/** Індикатор «Заплановано X з Y» над пулом. */
export function ScheduleProgressBar({
  progress,
}: {
  progress: ScheduleProgressDto | undefined
}) {
  if (!progress?.hasWorkingCurriculum || progress.totalRequiredPairs === 0) {
    return null
  }

  const { totalPlacedPairs, totalRequiredPairs } = progress
  const percent = Math.round((totalPlacedPairs / totalRequiredPairs) * 100)
  const done = totalPlacedPairs >= totalRequiredPairs

  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="text-muted-foreground">Заплановано</span>
        <span className="font-mono tabular-nums">
          {formatPairs(totalPlacedPairs)}{' '}
          <span className="text-muted-foreground">з {formatPairs(totalRequiredPairs)}</span>
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className={cn(
            'h-full rounded-full transition-[width]',
            done ? 'bg-emerald-500' : 'bg-primary',
          )}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  )
}
