'use client'

import { useState } from 'react'
import { Check, Pencil, X } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

import { useUpdateTeacherRate } from '../api'

const formatRate = (value: string | number): string =>
  Number(value).toLocaleString('uk-UA', { maximumFractionDigits: 2 })

interface TeacherRateFieldProps {
  teacherId: string
  rate: string
  edboStaffRate: string | null
  canEdit: boolean
}

/**
 * Ставка викладача. Чинну задає коледж; ставка з ЄДЕБО показується підказкою,
 * бо адміністратор ЄДЕБО може не оновити її на поточний рік.
 */
export function TeacherRateField({ teacherId, rate, edboStaffRate, canEdit }: TeacherRateFieldProps) {
  const [saved, setSaved] = useState<string | null>(null)
  const [draft, setDraft] = useState<string | null>(null)
  const updateMut = useUpdateTeacherRate()

  const current = saved ?? rate
  const differs = edboStaffRate !== null && Number(edboStaffRate) !== Number(current)

  const save = (value: number) => {
    updateMut.mutate(
      { teacherId, rate: value },
      {
        onSuccess: () => {
          setSaved(String(value))
          setDraft(null)
        },
      },
    )
  }

  const parsed = draft === null ? NaN : Number(draft.replace(',', '.'))
  const draftValid = Number.isFinite(parsed) && parsed >= 0.05 && parsed <= 2

  return (
    <div className="col-span-2 min-w-0">
      <p className="text-xs text-muted-foreground">Ставка (ліміт навантаження 720 × ставка)</p>
      {draft === null ? (
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium">
            {formatRate(current)} · {Math.round(720 * Number(current))} год/рік
          </p>
          {canEdit && (
            <Button
              size="icon"
              variant="ghost"
              className="h-7 w-7"
              title="Змінити ставку"
              onClick={() => setDraft(formatRate(current))}
            >
              <Pencil className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <Input
            className="h-8 w-24"
            inputMode="decimal"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label="Ставка"
          />
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            title="Зберегти"
            disabled={!draftValid || updateMut.isPending}
            onClick={() => save(Math.round(parsed * 100) / 100)}
          >
            <Check className="h-4 w-4" />
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="h-8 w-8"
            title="Скасувати"
            onClick={() => setDraft(null)}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {edboStaffRate === null
          ? 'У ЄДЕБО ставку не вказано.'
          : `У ЄДЕБО: ${formatRate(edboStaffRate)}${differs ? ' (відрізняється)' : ''}`}
        {differs && canEdit && draft === null && (
          <Button
            variant="link"
            className="ml-1 h-auto p-0 text-xs"
            disabled={updateMut.isPending}
            onClick={() => save(Number(edboStaffRate))}
          >
            Застосувати
          </Button>
        )}
      </p>
    </div>
  )
}
