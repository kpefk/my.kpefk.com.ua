'use client'

import { useDraggable } from '@dnd-kit/core'
import {
  AlertTriangle,
  CalendarDays,
  DoorOpen,
  GripVertical,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  User,
  Users,
  Video,
} from 'lucide-react'

import { cn } from '@/lib/utils'

import {
  describeSaturdayRange,
  type ScheduleEntryDto,
} from '../types'

interface Props {
  entries: ScheduleEntryDto[]
  onAdd: () => void
  onEdit: (entry: ScheduleEntryDto) => void
  /** Дозволити перетягування занять із цієї клітинки. */
  draggable?: boolean
  /** Перемикач закріплення. Не передано — показуємо лише індикатор. */
  onToggleLock?: (entry: ScheduleEntryDto) => void
}

export function ScheduleCell({
  entries,
  onAdd,
  onEdit,
  draggable = false,
  onToggleLock,
}: Props) {
  if (entries.length === 0) {
    return (
      <button
        type="button"
        onClick={onAdd}
        className="group w-full h-full min-h-[88px] flex items-center justify-center rounded-lg border border-dashed border-border/60 text-muted-foreground/30 hover:border-primary/50 hover:text-primary transition-colors"
      >
        <Plus className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
      </button>
    )
  }

  return (
    <div className="flex flex-col gap-1.5 h-full min-h-[88px]">
      {entries.map((entry) => (
        <DraggableEntry
          key={entry.id}
          entry={entry}
          onEdit={onEdit}
          draggable={draggable}
          onToggleLock={onToggleLock}
        />
      ))}
      <button
        type="button"
        onClick={onAdd}
        className="shrink-0 flex items-center justify-center rounded-md border border-dashed border-border/60 py-0.5 text-muted-foreground/40 hover:border-primary/50 hover:text-primary transition-colors"
      >
        <Plus className="w-3 h-3" />
      </button>
    </div>
  )
}

/** Візуальна картка заняття. Винесена, щоб її ж малювати в DragOverlay. */
export function ScheduleEntryCard({
  entry,
  compact = false,
}: {
  entry: ScheduleEntryDto
  compact?: boolean
}) {
  return (
    <div className="space-y-0.5">
      <div className="flex items-start justify-between gap-1.5 mb-1">
        <span className="font-medium text-xs leading-snug line-clamp-2">
          {entry.subjectName}
        </span>
      </div>
      {entry.dateFrom && (
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <CalendarDays className="size-3 shrink-0" />
          <span className="tabular-nums">{describeSaturdayRange(entry)}</span>
        </div>
      )}
      {entry.subgroupNumber !== null && (
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Users className="size-3 shrink-0" />
          {entry.subgroupNumber} підгрупа
        </div>
      )}
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
        <User className="size-3 shrink-0" />
        {entry.teacher?.shortName ? (
          <span className="truncate">{entry.teacher.shortName}</span>
        ) : (
          <span className="truncate text-muted-foreground/60">без викладача</span>
        )}
      </div>
      <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
        <DoorOpen className="size-3 shrink-0" />
        {entry.classroom ? (
          <span className="font-mono tabular-nums">ауд. {entry.classroom.number}</span>
        ) : (
          <span className="text-muted-foreground/60">без аудиторії</span>
        )}
      </div>
      {!compact && entry.onlineUrl && (
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Video className="size-3 shrink-0" />
          <span className="truncate">Онлайн</span>
        </div>
      )}
      {!compact && entry.substitutions.length > 0 && (
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <RefreshCw className="size-3 shrink-0" />
          {entry.substitutions.length}{' '}
          {pluralUk(entry.substitutions.length, ['заміна', 'заміни', 'замін'])}
        </div>
      )}
      {!compact && entry.conflicts.length > 0 && (
        <div
          className={cn(
            'flex items-center gap-1 text-[11px]',
            entry.hasBlockingConflict
              ? 'text-destructive'
              : 'text-amber-600 dark:text-amber-400',
          )}
        >
          <AlertTriangle className="size-3 shrink-0" />
          {entry.hasBlockingConflict ? 'Блокує публікацію' : 'Попередження'}
        </div>
      )}
    </div>
  )
}

/** Одне заняття в клітинці — draggable-джерело для перестановки в сітці. */
function DraggableEntry({
  entry,
  onEdit,
  draggable,
  onToggleLock,
}: {
  entry: ScheduleEntryDto
  onEdit: (entry: ScheduleEntryDto) => void
  draggable: boolean
  onToggleLock?: (entry: ScheduleEntryDto) => void
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `entry:${entry.id}`,
    data: { source: 'grid', entry },
    disabled: !draggable,
  })

  const hasConflict = entry.conflicts.length > 0
  // Блокуючі (зайнятий викладач/аудиторія) — червоним, бо без них
  // не опублікувати. Решта — бурштиновим: це попередження.
  const blocking = entry.hasBlockingConflict

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'group/entry relative flex-1 rounded-lg border bg-card transition-colors',
        blocking
          ? 'border-destructive/60'
          : hasConflict
            ? 'border-amber-500/60'
            : 'border-border',
        entry.isLocked && !hasConflict && 'border-foreground/30',
        isDragging && 'opacity-40',
      )}
    >
      {onToggleLock ? (
        <button
          type="button"
          onClick={(ev) => {
            ev.stopPropagation()
            onToggleLock(entry)
          }}
          title={
            entry.isLocked
              ? 'Відкріпити — перегенерація зможе замінити це заняття'
              : 'Закріпити — перегенерація не чіпатиме це заняття'
          }
          className={cn(
            'absolute top-1 right-1 z-10 rounded p-0.5 transition-colors',
            entry.isLocked
              ? 'text-foreground hover:bg-muted'
              : 'text-muted-foreground/0 group-hover/entry:text-muted-foreground/50 hover:!text-foreground hover:bg-muted',
          )}
        >
          {entry.isLocked ? (
            <Pin className="w-3 h-3 fill-current" />
          ) : (
            <PinOff className="w-3 h-3" />
          )}
        </button>
      ) : (
        entry.isLocked && (
          <span
            title="Закріплено"
            className="absolute top-1 right-1 z-10 p-0.5 text-foreground"
          >
            <Pin className="w-3 h-3 fill-current" />
          </span>
        )
      )}

      <div className="flex">
        {draggable && (
          <div
            {...listeners}
            {...attributes}
            title="Перетягніть, щоб перенести заняття"
            className="flex items-center px-0.5 text-muted-foreground/30 group-hover/entry:text-muted-foreground/60 shrink-0 cursor-grab active:cursor-grabbing touch-none"
          >
            <GripVertical className="w-3.5 h-3.5" />
          </div>
        )}
        <button
          type="button"
          onClick={() => onEdit(entry)}
          title={hasConflict ? entry.conflicts.join('\n') : undefined}
          className={cn(
            'flex-1 text-left p-2.5 hover:bg-muted/30 rounded-r-lg transition-colors',
            // місце під іконку-шпильку у правому верхньому куті
            (onToggleLock || entry.isLocked) && 'pr-6',
          )}
        >
          <ScheduleEntryCard entry={entry} />
        </button>
      </div>
    </div>
  )
}

/** 1 заміна · 2 заміни · 5 замін. */
function pluralUk(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last === 1) return forms[0]
  if (last >= 2 && last <= 4) return forms[1]
  return forms[2]
}
