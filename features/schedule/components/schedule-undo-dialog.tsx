'use client'

import { Loader2, Undo2 } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

import { useUndoGeneration } from '../api'
import { ScheduleNotice } from './schedule-notice'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  scheduleId: string
  groupName: string
  /** ISO-дата знімка — коли саме запускали генерацію. */
  undoAvailableAt: string
}

function formatMoment(iso: string): string {
  const d = new Date(iso)
  return d.toLocaleString('uk-UA', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/**
 * Підтвердження відкату генерації. Наголошує головний підводний камінь:
 * відкат повертає стан ДО генерації, тобто зніме й ручні правки, зроблені після неї.
 */
export function ScheduleUndoDialog({
  open,
  onOpenChange,
  scheduleId,
  groupName,
  undoAvailableAt,
}: Props) {
  const undoMut = useUndoGeneration()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Скасувати генерацію?</DialogTitle>
          <DialogDescription>
            Розклад групи {groupName} повернеться до стану, який був перед
            генерацією {formatMoment(undoAvailableAt)}.
          </DialogDescription>
        </DialogHeader>

        <ScheduleNotice>
          Скасуються не тільки результати генерації, а й усі ручні зміни, зроблені після неї —
          зокрема закріплені заняття. Повторний відкат буде неможливий.
        </ScheduleNotice>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={undoMut.isPending}
          >
            Залишити як є
          </Button>
          <Button
            variant="destructive"
            onClick={() =>
              undoMut.mutate(scheduleId, {
                onSuccess: () => onOpenChange(false),
              })
            }
            disabled={undoMut.isPending}
          >
            {undoMut.isPending ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Undo2 className="w-4 h-4 mr-1.5" />
            )}
            Скасувати генерацію
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
