'use client'

import { useState } from 'react'
import { AlertTriangle, Loader2, Pin, Trash2 } from 'lucide-react'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { useClearSchedule } from '../api'
import type { ClearScheduleMode } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  scheduleId: string
  groupName: string
  totalEntries: number
  lockedCount: number
}

const MODES: {
  id: ClearScheduleMode
  title: string
  description: string
}[] = [
  {
    id: 'KEEP_LOCKED',
    title: 'Крім закріплених',
    description:
      'Видалити тільки те, що поставив генератор. Закріплені заняття — усе, що ви додавали чи правили вручну — залишаться.',
  },
  {
    id: 'ALL',
    title: 'Усе',
    description:
      'Видалити всі заняття групи, зокрема закріплені. Розклад стане порожнім.',
  },
]

/** Масове очищення розкладу групи з вибором обсягу. */
export function ScheduleClearDialog({
  open,
  onOpenChange,
  scheduleId,
  groupName,
  totalEntries,
  lockedCount,
}: Props) {
  const [mode, setMode] = useState<ClearScheduleMode>('KEEP_LOCKED')
  const clearMut = useClearSchedule()

  const affected = mode === 'ALL' ? totalEntries : totalEntries - lockedCount

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Очистити розклад групи {groupName}</DialogTitle>
          <DialogDescription>
            Зараз у розкладі {totalEntries} занять, із них закріплених{' '}
            {lockedCount}.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setMode(m.id)}
              className={cn(
                'w-full rounded-lg border p-3 text-left transition-colors',
                mode === m.id
                  ? 'border-primary bg-primary/5'
                  : 'border-border hover:bg-muted/40',
              )}
            >
              <div className="flex items-center gap-1.5 text-sm font-medium">
                {m.id === 'KEEP_LOCKED' && (
                  <Pin className="w-3.5 h-3.5 fill-current text-amber-600 dark:text-amber-400" />
                )}
                {m.title}
              </div>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                {m.description}
              </p>
            </button>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-md border border-destructive/40 bg-destructive/5 p-3">
          <AlertTriangle className="w-4 h-4 shrink-0 text-destructive mt-0.5" />
          <p className="text-xs text-destructive">
            Буде видалено занять: <b>{Math.max(0, affected)}</b>. Скасувати цю
            дію не можна — знімок створює лише генерація.
          </p>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={clearMut.isPending}
          >
            Скасувати
          </Button>
          <Button
            variant="destructive"
            onClick={() =>
              clearMut.mutate(
                { scheduleId, mode },
                { onSuccess: () => onOpenChange(false) },
              )
            }
            disabled={clearMut.isPending || affected <= 0}
          >
            {clearMut.isPending ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4 mr-1.5" />
            )}
            Очистити
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
