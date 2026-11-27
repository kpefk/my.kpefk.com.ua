'use client'

import { DoorOpen, ShieldAlert, User } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

import type { BlockingConflictDto } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  conflicts: BlockingConflictDto[]
}

/**
 * Пояснює, чому розклад не публікується. Блокують лише фізично нездійсненні
 * конфлікти: викладач або аудиторія вже зайняті в цей час іншим заняттям.
 */
export function SchedulePublishBlockedDialog({
  open,
  onOpenChange,
  conflicts,
}: Props) {
  const teacherCount = conflicts.filter((c) => c.kind === 'TEACHER_BUSY').length
  const classroomCount = conflicts.filter((c) => c.kind === 'CLASSROOM_BUSY').length

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-destructive" />
            Розклад не опубліковано
          </DialogTitle>
          <DialogDescription>
            {conflicts.length === 1
              ? 'Одне заняття не можна провести: ресурс уже зайнятий у цей час.'
              : `${conflicts.length} занять не можна провести: ресурси вже зайняті в цей час.`}{' '}
            Виправте їх і спробуйте знову.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-wrap gap-2 text-xs">
          {teacherCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/5 px-2.5 py-1 text-destructive">
              <User className="w-3.5 h-3.5" />
              Зайнятий викладач: {teacherCount}
            </span>
          )}
          {classroomCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-md border border-destructive/40 bg-destructive/5 px-2.5 py-1 text-destructive">
              <DoorOpen className="w-3.5 h-3.5" />
              Зайнята аудиторія: {classroomCount}
            </span>
          )}
        </div>

        <ul className="max-h-64 overflow-y-auto rounded-md border border-border divide-y divide-border">
          {conflicts.map((c) => (
            <li key={`${c.entryId}:${c.kind}`} className="px-3 py-2 text-xs">
              {c.message}
            </li>
          ))}
        </ul>

        <p className="text-[11px] text-muted-foreground">
          Інші зауваження — ліміт пар на день, тип чи місткість аудиторії —
          публікацію не блокують і лишаються попередженнями.
        </p>

        <DialogFooter>
          <Button onClick={() => onOpenChange(false)}>Зрозуміло</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
