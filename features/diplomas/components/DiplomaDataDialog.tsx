'use client'

import { useState, type FormEvent } from 'react'
import { Loader2, Save } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Combobox } from '@/components/ui/combobox'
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
import { Skeleton } from '@/components/ui/skeleton'
import { ADMISSION_BASIS_LABELS } from '@/features/academic-plans/types'
import { cn } from '@/lib/utils'

import { useCreateDiploma, useDiplomaFormOptions, useUpdateDiploma } from '../api'
import {
  diplomaFullName,
  type DiplomaBatch,
  type DiplomaDetail,
  type DiplomaFields,
  type DiplomaFormOptions,
} from '../types'

type FieldKey = keyof DiplomaFields
type FormValues = Record<FieldKey, string>

interface FieldDef {
  key: FieldKey
  label: string
  kind?: 'date' | 'int' | { options: Record<string, string> }
  placeholder?: string
  required?: boolean
  wide?: boolean
}

const same = (...values: string[]): Record<string, string> =>
  Object.fromEntries(values.map((v) => [v, v]))

const PERSON: FieldDef[] = [
  { key: 'lastNameUk', label: 'Прізвище', required: true },
  { key: 'firstNameUk', label: "Ім'я", required: true },
  { key: 'lastNameEn', label: 'Прізвище англійською', placeholder: 'Порожнє: транслітерація' },
  { key: 'firstNameEn', label: "Ім'я англійською", placeholder: 'Порожнє: транслітерація' },
  { key: 'birthday', label: 'Дата народження', kind: 'date' },
  { key: 'sexName', label: 'Стать', kind: { options: same('Чоловіча', 'Жіноча') } },
  { key: 'personId', label: 'Код картки фізичної особи в ЄДЕБО', kind: 'int' },
]

const DOCUMENT: FieldDef[] = [
  { key: 'documentSeries', label: 'Серія диплома', placeholder: 'X26' },
  { key: 'documentNumber', label: 'Номер диплома' },
  { key: 'supplementId', label: 'Реєстраційний номер додатка', kind: 'int' },
  { key: 'graduateDate', label: 'Дата закінчення', kind: 'date' },
  { key: 'issueDate', label: 'Дата видачі', kind: 'date' },
]

const PROGRAM: FieldDef[] = [
  { key: 'specialityName', label: 'Код і спеціальність', placeholder: '073 Менеджмент' },
  { key: 'specialityNameEn', label: 'Спеціальність англійською' },
  { key: 'studyProgramName', label: 'Назва ОПП' },
  { key: 'studyProgramNameEn', label: 'Назва ОПП англійською' },
]

const STUDY: FieldDef[] = [
  {
    key: 'admissionBasis',
    label: 'Основа вступу',
    kind: { options: ADMISSION_BASIS_LABELS },
  },
  {
    key: 'educationFormName',
    label: 'Форма здобуття освіти',
    kind: { options: same('Очна (денна)', 'Заочна', 'Дуальна', 'Дистанційна') },
  },
  { key: 'studyDateBegin', label: 'Початок навчання', kind: 'date' },
  { key: 'studyDateEnd', label: 'Завершення навчання', kind: 'date' },
  {
    key: 'programDurationMonths',
    label: 'Тривалість програми, місяців',
    kind: 'int',
    placeholder: 'Порожнє: за датами навчання',
  },
  { key: 'studyGroupName', label: 'Група' },
  {
    key: 'entryDocumentUk',
    label: 'Документ, з яким вступав(ла)',
    placeholder:
      'Свідоцтво про базову середню освіту, ВК 000000, Ліцей № 1 м. Ковеля, Україна, 15.06.2022',
    wide: true,
  },
  {
    key: 'entryDocumentEn',
    label: 'Документ англійською',
    placeholder: 'Порожнє: система перекладе відомий тип документа',
    wide: true,
  },
]

const INSTITUTION: FieldDef[] = [
  { key: 'universityPrintName', label: 'Назва закладу', wide: true },
  { key: 'universityPrintNameEn', label: 'Назва закладу англійською', wide: true },
  { key: 'bossPost', label: 'Посада керівника' },
  { key: 'bossPostEn', label: 'Посада керівника англійською' },
  { key: 'bossFio', label: "Ім'я та прізвище керівника" },
  { key: 'bossFioEn', label: "Ім'я та прізвище англійською" },
]

const ALL_FIELDS = [...PERSON, ...DOCUMENT, ...PROGRAM, ...STUDY, ...INSTITUTION]
const NEW_BATCH = 'new'
const NONE = 'none'

function toForm(source: Partial<DiplomaFields>): FormValues {
  const values = { programId: source.programId ?? '' } as FormValues
  for (const { key, kind } of ALL_FIELDS) {
    const value = String(source[key] ?? '')
    values[key] = kind === 'date' ? value.slice(0, 10) : value
  }
  return values
}

function toPayload(form: FormValues): DiplomaFields {
  const entries = ALL_FIELDS.map(({ key, kind }) => {
    const value = form[key].trim()
    return [key, value === '' ? null : kind === 'int' ? Number(value) : value]
  })
  return {
    ...(Object.fromEntries(entries) as DiplomaFields),
    programId: form.programId || null,
  }
}

interface DiplomaDataDialogProps {
  /** Наявний диплом; без нього форма створює новий. */
  diploma?: DiplomaDetail
  batches?: DiplomaBatch[]
  batchId?: string
  onClose: () => void
  onCreated?: (created: { id: string; batchId: string }) => void
}

/** Дані диплома, яких система не може взяти з ЄДЕБО: форма додавання й редагування. */
export function DiplomaDataDialog(props: DiplomaDataDialogProps) {
  const { diploma, onClose } = props
  const { data: options, isError } = useDiplomaFormOptions(
    diploma?.batchId ?? (props.batchId || undefined),
  )

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="sm:max-w-3xl"
        // Випадковий клік повз форму не має губити введене.
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>
            {diploma ? `Дані для диплома: ${diplomaFullName(diploma)}` : 'Додати випускника вручну'}
          </DialogTitle>
          <DialogDescription>
            {diploma && !diploma.isManual
              ? 'Дані надійшли із замовлення ЄДЕБО. Зміни тут до ЄДЕБО не передаються.'
              : "Для випускника, якого немає в системі. Обов'язкові лише прізвище та ім'я, решту можна дописати згодом."}
          </DialogDescription>
        </DialogHeader>
        {options ? (
          <DiplomaDataForm {...props} options={options} />
        ) : isError ? (
          <p className="text-sm text-destructive">Не вдалося завантажити перелік програм</p>
        ) : (
          <Skeleton className="h-96 w-full" />
        )}
      </DialogContent>
    </Dialog>
  )
}

function DiplomaDataForm({
  diploma,
  batches = [],
  batchId,
  options,
  onClose,
  onCreated,
}: DiplomaDataDialogProps & { options: DiplomaFormOptions }) {
  const [form, setForm] = useState<FormValues>(() => toForm(diploma ?? options.defaults ?? {}))
  const [targetBatch, setTargetBatch] = useState(batchId || NEW_BATCH)
  const [batchName, setBatchName] = useState('')
  const createMut = useCreateDiploma()
  const updateMut = useUpdateDiploma()
  const isPending = createMut.isPending || updateMut.isPending

  const set = (key: FieldKey, value: string) => setForm((prev) => ({ ...prev, [key]: value }))

  function chooseProgram(id: string) {
    const program = options.programs.find((p) => p.id === id)
    setForm((prev) => ({
      ...prev,
      programId: id,
      ...(program && {
        specialityName: program.specialityName,
        specialityNameEn: program.specialityNameEn ?? '',
        studyProgramName: program.name,
        studyProgramNameEn: program.nameEn ?? '',
      }),
    }))
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault()
    // Діалог відкрито поверх картки диплома: подія не має дійти до її форми.
    e.stopPropagation()
    const data = toPayload(form)
    if (diploma) {
      updateMut.mutate(
        { id: diploma.id, data },
        {
          onSuccess: () => {
            toast.success('Дані диплома збережено')
            onClose()
          },
        },
      )
      return
    }
    createMut.mutate(
      {
        ...data,
        ...(targetBatch === NEW_BATCH ? { batchName: batchName.trim() } : { batchId: targetBatch }),
      },
      {
        onSuccess: (created) => {
          onClose()
          onCreated?.(created)
        },
      },
    )
  }

  const renderFields = (fields: FieldDef[]) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {fields.map((field) => (
        <FormField
          key={field.key}
          field={field}
          value={form[field.key]}
          onChange={(value) => set(field.key, value)}
        />
      ))}
    </div>
  )

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="-mx-1 flex max-h-[65vh] flex-col gap-6 overflow-y-auto px-1 pb-1">
        {!diploma && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="diploma-batch">Партія</Label>
              <Select value={targetBatch} onValueChange={setTargetBatch}>
                <SelectTrigger id="diploma-batch" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NEW_BATCH}>Нова партія</SelectItem>
                  {batches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name} ({b.count})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {targetBatch === NEW_BATCH && (
              <div className="space-y-1">
                <Label htmlFor="diploma-batch-name">Назва партії *</Label>
                <Input
                  id="diploma-batch-name"
                  value={batchName}
                  onChange={(e) => setBatchName(e.target.value)}
                  placeholder="Поза системою, 2026"
                  required
                />
              </div>
            )}
          </div>
        )}

        <Section title="Особа">{renderFields(PERSON)}</Section>
        <Section title="Документ">{renderFields(DOCUMENT)}</Section>
        <Section
          title="Освітня програма"
          hint="З вибраної ОПП у додаток підуть акредитація, результати навчання й професії."
        >
          <Combobox
            options={options.programs.map((p) => ({
              id: p.id,
              label: p.name,
              sublabel: p.specialityName + (p.isActive ? '' : ', неактивна'),
            }))}
            value={form.programId}
            onChange={chooseProgram}
            placeholder="Оберіть ОПП…"
            clearable
          />
          {renderFields(PROGRAM)}
        </Section>
        <Section title="Навчання">{renderFields(STUDY)}</Section>
        <Section
          title="Заклад і підпис"
          hint={diploma ? undefined : 'Підставлено з останнього диплома, перевірте.'}
        >
          {renderFields(INSTITUTION)}
        </Section>
      </div>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Скасувати
        </Button>
        <Button type="submit" disabled={isPending}>
          {isPending ? (
            <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
          ) : (
            <Save className="w-4 h-4 mr-1.5" />
          )}
          {diploma ? 'Зберегти' : 'Додати'}
        </Button>
      </DialogFooter>
    </form>
  )
}

function Section({
  title,
  hint,
  children,
}: {
  title: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <div>
        <h3 className="text-sm font-semibold">{title}</h3>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  )
}

function FormField({
  field,
  value,
  onChange,
}: {
  field: FieldDef
  value: string
  onChange: (value: string) => void
}) {
  const id = `diploma-${field.key}`
  const { kind } = field
  return (
    <div className={cn('space-y-1', field.wide && 'sm:col-span-2')}>
      <Label htmlFor={id}>
        {field.label}
        {field.required && ' *'}
      </Label>
      {typeof kind === 'object' ? (
        <Select value={value || NONE} onValueChange={(v) => onChange(v === NONE ? '' : v)}>
          <SelectTrigger id={id} className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={NONE}>Не вказано</SelectItem>
            {/* Значення з ЄДЕБО може не збігатися з переліком форми. */}
            {Object.entries(
              value && !(value in kind.options) ? { [value]: value, ...kind.options } : kind.options,
            ).map(([option, label]) => (
              <SelectItem key={option} value={option}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          id={id}
          type={kind === 'date' ? 'date' : kind === 'int' ? 'number' : 'text'}
          min={kind === 'int' ? 1 : undefined}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={field.placeholder}
          required={field.required}
        />
      )}
    </div>
  )
}
