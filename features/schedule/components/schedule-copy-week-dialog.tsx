'use client'

import { useState } from 'react'
import { ArrowRight, CopyCheck, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

import { useCopyWeek } from '../api'
import type { CopyWeekSource, ScheduleEntryDto } from '../types'
import { ScheduleNotice } from './schedule-notice'

const WEEK_LABEL: Record<CopyWeekSource, string> = {
  ODD: 'Непарний',
  EVEN: 'Парний',
}

const opposite = (w: CopyWeekSource): CopyWeekSource => (w === 'ODD' ? 'EVEN' : 'ODD')

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  scheduleId: string
  groupName: string
  entries: ScheduleEntryDto[]
  /** Тиждень, відкритий у сітці, — пропонується як джерело. */
  defaultFrom: CopyWeekSource
  /** Після копіювання перемикаємо сітку на цільовий тиждень, щоб одразу побачити результат. */
  onCopied: (target: CopyWeekSource) => void
}

/** Копіювання непарного тижня на парний або навпаки. */
export function ScheduleCopyWeekDialog({
  open,
  onOpenChange,
  scheduleId,
  groupName,
  entries,
  defaultFrom,
  onCopied,
}: Props) {
  const [from, setFrom] = useState<CopyWeekSource>(defaultFrom)
  const copyMut = useCopyWeek()
  const to = opposite(from)

  const toCopy = entries.filter((e) => e.weekParity === from).length
  const toReplace = entries.filter((e) => e.weekParity === to).length
  const every = entries.filter((e) => e.weekParity === 'EVERY').length

  function handleCopy() {
    copyMut.mutate(
      { scheduleId, from },
      {
        onSuccess: () => {
          onCopied(to)
          onOpenChange(false)
        },
      },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Скопіювати тиждень</DialogTitle>
          <DialogDescription>
            {groupName}: обраний тиждень стане таким самим, як інший.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            {(['ODD', 'EVEN'] as const).map((w, i) => (
              <button
                key={w}
                type="button"
                onClick={() => setFrom(w)}
                className={cn(
                  'rounded-md border px-3 py-2 text-sm transition-colors',
                  i === 1 && 'col-start-3',
                  from === w
                    ? 'border-primary bg-primary/10 font-medium text-primary'
                    : 'border-border text-muted-foreground hover:text-foreground',
                )}
              >
                {from === w ? 'З: ' : 'У: '}
                {WEEK_LABEL[w]}
              </button>
            ))}
            <ArrowRight
              className={cn(
                'col-start-2 row-start-1 w-4 h-4 text-muted-foreground transition-transform',
                from === 'EVEN' && 'rotate-180',
              )}
            />
          </div>

          <ul className="space-y-1 text-sm">
            <li>
              Буде скопійовано в {WEEK_LABEL[to].toLowerCase()} тиждень:{' '}
              <span className="font-semibold">{toCopy}</span>
            </li>
            <li>
              Заняття «щотижня» вже є в обох тижнях і не зміняться:{' '}
              <span className="font-semibold">{every}</span>
            </li>
          </ul>

          {toReplace > 0 && (
            <ScheduleNotice>
              У {WEEK_LABEL[to].toLowerCase()} тижні вже є власні заняття ({toReplace}). Їх буде
              замінено копією, зокрема закріплені.
            </ScheduleNotice>
          )}

          {toCopy === 0 && (
            <p className="text-xs text-muted-foreground">
              У {WEEK_LABEL[from].toLowerCase()} тижні немає окремих занять — копіювати нічого
              {toReplace > 0 ? ', а заняття іншого тижня буде видалено' : ''}.
            </p>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Скасувати
          </Button>
          <Button
            size="sm"
            onClick={handleCopy}
            disabled={copyMut.isPending || (toCopy === 0 && toReplace === 0)}
          >
            {copyMut.isPending ? (
              <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
            ) : (
              <CopyCheck className="mr-1.5 h-4 w-4" />
            )}
            {WEEK_LABEL[from]} → {WEEK_LABEL[to].toLowerCase()}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
