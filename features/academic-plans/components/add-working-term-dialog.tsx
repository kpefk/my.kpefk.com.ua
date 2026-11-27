'use client'

import { useMemo, useState } from 'react'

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

import { useAddWorkingTerm, useCurriculumVersion } from '../api'
import {
  TERM_CONTROL_FORM_LABELS,
  type TermControlForm,
  type WorkingCurriculumDetailDto,
} from '../types'

const CONTROL_OPTIONS: TermControlForm[] = ['EXAM', 'CREDIT', 'GRADED_CREDIT']
const NONE = 'NONE'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  wc: WorkingCurriculumDetailDto
}

/**
 * Додає до РНП семестр, якого немає в навчальному плані (напр. «Основи
 * національного спротиву» на місці ОК9 за змінами МОН). План не змінюється.
 */
export function AddWorkingTermDialog({ open, onOpenChange, wc }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {open && <AddTermForm onClose={() => onOpenChange(false)} wc={wc} />}
    </Dialog>
  )
}

/** Вміст монтується при відкритті — форма щоразу починається з порожніх полів. */
function AddTermForm({ onClose, wc }: { onClose: () => void; wc: WorkingCurriculumDetailDto }) {
  const { data: version } = useCurriculumVersion(wc.versionId)
  const add = useAddWorkingTerm()

  const [componentId, setComponentId] = useState('')
  const [semester, setSemester] = useState('')
  const [hours, setHours] = useState('')
  const [perWeek, setPerWeek] = useState('')
  const [ects, setEcts] = useState('')
  const [controlForm, setControlForm] = useState<TermControlForm | typeof NONE>('CREDIT')
  const [displayName, setDisplayName] = useState('')

  // Лише канонічні обов'язкові компоненти: вибіркові потрапляють у РНП через вибір групи.
  const components = useMemo(
    () =>
      (version?.sections ?? []).flatMap((s) =>
        s.components.filter((c) => c.countsInTotals && c.electiveBlockId === null),
      ),
    [version],
  )

  // Семестри, які в компонента вже є (у плані або додані цим РНП), недоступні.
  const takenSemesters = useMemo(() => {
    const taken = new Set<number>()
    const planComponent = components.find((c) => c.id === componentId)
    planComponent?.terms.forEach((t) => taken.add(t.semesterNumber))
    wc.componentTerms
      .filter((t) => t.componentTerm.component.id === componentId)
      .forEach((t) => taken.add(t.componentTerm.semesterNumber))
    return taken
  }, [components, componentId, wc.componentTerms])

  const freeSemesters = wc.semesterNumbers.filter((s) => !takenSemesters.has(s))

  const hoursN = Number(hours)
  const ectsN = Number(ects.replace(',', '.'))
  const valid =
    componentId !== '' &&
    semester !== '' &&
    Number.isInteger(hoursN) &&
    hoursN >= 0 &&
    ects.trim() !== '' &&
    Number.isFinite(ectsN) &&
    ectsN >= 0

  const handleSubmit = () => {
    if (!valid) return
    const weekly = Number(perWeek)
    add.mutate(
      {
        workingCurriculumId: wc.id,
        data: {
          componentId,
          semesterNumber: Number(semester),
          hours: hoursN,
          hoursPerWeek: perWeek.trim() !== '' && Number.isInteger(weekly) ? weekly : undefined,
          ects: ectsN,
          controlForm: controlForm === NONE ? undefined : controlForm,
          displayName: displayName.trim() || undefined,
        },
      },
      { onSuccess: onClose },
    )
  }

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>Додати семестр за РНП</DialogTitle>
        <DialogDescription>
          Для дисципліни, якої в цьому семестрі немає в навчальному плані, але яку передбачає РНП
          (зміни МОН, рішення педради). Затверджений план не змінюється.
        </DialogDescription>
      </DialogHeader>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label>Компонент навчального плану</Label>
          <Select
            value={componentId}
            onValueChange={(v) => {
              setComponentId(v)
              setSemester('')
            }}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder={version ? 'Оберіть компонент' : 'Завантаження…'} />
            </SelectTrigger>
            <SelectContent>
              {components.map((c) => (
                <SelectItem key={c.id} value={c.id}>
                  {c.code ? `${c.code} ` : ''}
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>Семестр</Label>
            <Select value={semester} onValueChange={setSemester} disabled={componentId === ''}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="—" />
              </SelectTrigger>
              <SelectContent>
                {freeSemesters.map((s) => (
                  <SelectItem key={s} value={String(s)}>
                    {s} семестр
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {componentId !== '' && freeSemesters.length === 0 && (
              <p className="text-muted-foreground text-[11px]">
                Усі семестри цього РНП у компонента вже є — змініть рядок РНП.
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <Label>Форма контролю</Label>
            <Select
              value={controlForm}
              onValueChange={(v) => setControlForm(v as TermControlForm | typeof NONE)}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Не вказано</SelectItem>
                {CONTROL_OPTIONS.map((f) => (
                  <SelectItem key={f} value={f}>
                    {TERM_CONTROL_FORM_LABELS[f]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label>Аудиторних год</Label>
            <Input inputMode="numeric" value={hours} onChange={(e) => setHours(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Год / тиждень</Label>
            <Input
              inputMode="numeric"
              value={perWeek}
              onChange={(e) => setPerWeek(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Кредити ЄКТС</Label>
            <Input inputMode="decimal" value={ects} onChange={(e) => setEcts(e.target.value)} />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Назва за РНП</Label>
          <Input
            value={displayName}
            placeholder="Як у плані"
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </div>
      </div>

      <DialogFooter>
        <Button variant="outline" onClick={onClose} disabled={add.isPending}>
          Скасувати
        </Button>
        <Button onClick={handleSubmit} disabled={!valid || add.isPending}>
          Додати
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
