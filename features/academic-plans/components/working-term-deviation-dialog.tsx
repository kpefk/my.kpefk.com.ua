'use client'

import { useState } from 'react'

import { Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import { useRemoveAddedWorkingTerm, useUpdateWorkingTermDeviation } from '../api'
import {
  isAddedByWorkingCurriculum,
  TERM_CONTROL_FORM_LABELS,
  type TermControlForm,
  type WorkingComponentTermDto,
} from '../types'

const CONTROL_OPTIONS: TermControlForm[] = ['EXAM', 'CREDIT', 'GRADED_CREDIT']
/** Radix Select не дозволяє value="" — окремий маркер «як у плані». */
const AS_PLAN = 'AS_PLAN'

interface TermDraft {
  ects: string
  controlForm: TermControlForm | typeof AS_PLAN
}

function initTermDraft(t: WorkingComponentTermDto): TermDraft {
  return { ects: t.ects ?? '', controlForm: t.controlForm ?? AS_PLAN }
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  workingCurriculumId: string
  /** Семестри одного компонента в цьому РНП. */
  terms: WorkingComponentTermDto[]
}

/**
 * Відхилення рядка РНП від навчального плану. РНП щороку уточнює план
 * (Наказ МОН №510, п. 5.14), тож кредити, форма контролю й назва можуть
 * відрізнятися; порожнє поле означає «як у навчальному плані».
 */
export function WorkingTermDeviationDialog({
  open,
  onOpenChange,
  workingCurriculumId,
  terms,
}: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && (
        <DeviationForm
          onClose={() => onOpenChange(false)}
          workingCurriculumId={workingCurriculumId}
          terms={terms}
        />
      )}
    </Dialog>
  )
}

/** Вміст діалогу монтується при відкритті, тож стан ініціалізується з поточних даних. */
function DeviationForm({
  onClose,
  workingCurriculumId,
  terms,
}: {
  onClose: () => void
  workingCurriculumId: string
  terms: WorkingComponentTermDto[]
}) {
  const update = useUpdateWorkingTermDeviation()
  const remove = useRemoveAddedWorkingTerm()
  const planName = terms[0]?.componentTerm.component.name ?? ''

  const [displayName, setDisplayName] = useState(
    () => terms.find((t) => t.displayName !== null)?.displayName ?? '',
  )
  const [drafts, setDrafts] = useState<Record<string, TermDraft>>(() =>
    Object.fromEntries(terms.map((t) => [t.id, initTermDraft(t)])),
  )
  const [saving, setSaving] = useState(false)

  const setDraft = (id: string, patch: Partial<TermDraft>) =>
    setDrafts((prev) => {
      const current = prev[id]
      return current ? { ...prev, [id]: { ...current, ...patch } } : prev
    })

  const ectsInvalid = Object.values(drafts).some((d) => {
    if (d.ects.trim() === '') return false
    const n = Number(d.ects.replace(',', '.'))
    return !Number.isFinite(n) || n < 0 || n > 99.99
  })

  const handleSave = async () => {
    setSaving(true)
    try {
      const name = displayName.trim()
      for (const t of terms) {
        const d = drafts[t.id]
        if (!d) continue
        const ects = d.ects.trim() === '' ? null : Number(d.ects.replace(',', '.'))
        const controlForm = d.controlForm === AS_PLAN ? null : d.controlForm
        const nextName = name === '' || name === planName ? null : name

        const data: {
          ects?: number | null
          controlForm?: TermControlForm | null
          displayName?: string | null
        } = {}
        if (ects !== (t.ects === null ? null : Number(t.ects))) data.ects = ects
        if (controlForm !== t.controlForm) data.controlForm = controlForm
        if (nextName !== t.displayName) data.displayName = nextName
        if (Object.keys(data).length === 0) continue

        await update.mutateAsync({ termId: t.id, workingCurriculumId, data })
      }
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Відхилення від навчального плану</DialogTitle>
        <DialogDescription>
          РНП щороку уточнює навчальний план. Порожнє поле — як у плані; сам затверджений план не
          змінюється.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="rnp-name">Назва за РНП</Label>
          <Input
            id="rnp-name"
            value={displayName}
            placeholder={planName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <p className="text-muted-foreground text-[11px]">У плані: {planName}</p>
        </div>

        {terms.map((t) => {
          const d = drafts[t.id]
          if (!d) return null
          const added = isAddedByWorkingCurriculum(t)
          return (
            <div key={t.id} className="border-border space-y-2 rounded-md border p-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {t.componentTerm.semesterNumber} семестр
                  {added && (
                    <span className="ml-2 text-[11px] font-normal text-amber-700 dark:text-amber-400">
                      додано РНП — у плані немає
                    </span>
                  )}
                </span>
                {added && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-destructive h-7 gap-1"
                    disabled={remove.isPending || saving}
                    onClick={() =>
                      remove.mutate({ termId: t.id, workingCurriculumId }, { onSuccess: onClose })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Прибрати
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label className="text-xs">Кредити ЄКТС</Label>
                  <Input
                    inputMode="decimal"
                    value={d.ects}
                    placeholder={`як у плані: ${t.componentTerm.ects}`}
                    onChange={(e) => setDraft(t.id, { ects: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Форма контролю</Label>
                  <Select
                    value={d.controlForm}
                    onValueChange={(v) =>
                      setDraft(t.id, {
                        controlForm: v as TermControlForm | typeof AS_PLAN,
                      })
                    }
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value={AS_PLAN}>
                        Як у плані
                        {t.componentTerm.controlForm
                          ? ` (${TERM_CONTROL_FORM_LABELS[t.componentTerm.controlForm]})`
                          : ' (не вказано)'}
                      </SelectItem>
                      {CONTROL_OPTIONS.map((f) => (
                        <SelectItem key={f} value={f}>
                          {TERM_CONTROL_FORM_LABELS[f]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={saving}>
          Скасувати
        </Button>
        <Button onClick={() => void handleSave()} disabled={saving || ectsInvalid}>
          Зберегти
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
