'use client'

import { useRef, useState, type ClipboardEvent, type KeyboardEvent } from 'react'
import { ClipboardPaste, Loader2, Plus, Save, Trash2 } from 'lucide-react'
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
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'

import { useLoadSheetSource, useSaveSheet, useSheetSources } from '../api'
import { CLEAR_KEYS, CREDIT_KEYS, DIFF_KEY_TO_GRADE, GRADE_CELL_STYLE } from '../lib/grades'
import {
  COLUMN_ROLE_LABELS,
  guessColumns,
  guessType,
  mergeRows,
  parseEcts,
  parseGrade,
  readTable,
  rowsFrom,
  type ColumnRole,
} from '../lib/sheet-paste'
import {
  COMPONENT_TYPE_LABELS,
  GRADE_LABELS,
  diplomaFullName,
  formatEcts,
  type DiplomaComponentType,
  type DiplomaDetail,
  type DiplomaGrade,
  type SheetRowInput,
  type SheetSourceKind,
} from '../types'

/** `ectsText` — те, що введено: «4,» під час набору ще не число. */
type EditRow = SheetRowInput & { key: string; ectsText: string }

const SOURCE_LABELS: Record<SheetSourceKind, string> = {
  plan: 'Навчальний план',
  template: 'Шаблон диплома',
  diploma: 'Відомість іншого випускника, без оцінок',
}
const GRADE_CYCLE: (DiplomaGrade | null)[] = [null, 'EXCELLENT', 'GOOD', 'SATISFACTORY', 'PASSED']
const PREVIEW_ROWS = 6

const toEditRow = (row: SheetRowInput): EditRow => ({
  ...row,
  key: crypto.randomUUID(),
  ectsText: row.ects === null ? '' : String(row.ects).replace('.', ','),
})

const emptyRow = (): EditRow =>
  toEditRow({
    code: null,
    nameUk: '',
    nameEn: null,
    ects: null,
    type: 'REGULAR',
    controlForm: null,
    grade: null,
  })

/** Форма контролю має відповідати шкалі оцінки: «зараховано» буває лише після заліку. */
function withGrade(row: EditRow, grade: DiplomaGrade | null): EditRow {
  if (grade === 'PASSED') return { ...row, grade, controlForm: 'CREDIT' }
  const controlForm = grade && row.controlForm === 'CREDIT' ? 'GRADED_CREDIT' : row.controlForm
  return { ...row, grade, controlForm }
}

interface DiplomaSheetDialogProps {
  diploma: DiplomaDetail
  onClose: () => void
  onSaved: (diploma: DiplomaDetail) => void
}

/** Зведена відомість одного випускника: перелік компонентів і оцінки одним списком. */
export function DiplomaSheetDialog({ diploma, onClose, onSaved }: DiplomaSheetDialogProps) {
  const [rows, setRows] = useState<EditRow[]>(() => diploma.components.map(toEditRow))
  const [isDirty, setIsDirty] = useState(false)
  const [confirmClose, setConfirmClose] = useState(false)
  const [pasteOpen, setPasteOpen] = useState(false)
  const [table, setTable] = useState<string[][] | null>(null)
  const [roles, setRoles] = useState<ColumnRole[]>([])
  const gradesRef = useRef<HTMLTableSectionElement>(null)

  const { data: sources = [], isLoading: sourcesLoading } = useSheetSources(diploma.id)
  const loadMut = useLoadSheetSource()
  const saveMut = useSaveSheet()

  const named = rows.filter((r) => r.nameUk.trim())
  const total = named.reduce((sum, r) => sum + (r.ects ?? 0), 0)
  const ungraded = named.filter((r) => r.grade === null).length

  function change(update: (rows: EditRow[]) => EditRow[]) {
    setRows(update)
    setIsDirty(true)
  }
  const patchRow = (key: string, patch: Partial<EditRow>) =>
    change((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  function addRows(incoming: SheetRowInput[]) {
    change((prev) =>
      mergeRows(
        prev.filter((r) => r.nameUk.trim()),
        incoming,
        toEditRow,
      ).map((r) => ({
        ...withGrade(r, r.grade),
        ectsText: r.ects === null ? '' : String(r.ects).replace('.', ','),
      })),
    )
  }

  function requestClose() {
    if (isDirty && !confirmClose) setConfirmClose(true)
    else onClose()
  }

  // ── Джерело переліку ────────────────────────────────────────────────────────

  function chooseSource(value: string) {
    const source = sources.find((s) => `${s.kind}:${s.id}` === value)
    if (!source) return
    loadMut.mutate(source, {
      onSuccess: (loaded) => {
        addRows(loaded)
        toast.success(`Взято компонентів: ${loaded.length}. Перевірте вибіркові й виставте оцінки`)
      },
    })
  }

  // ── Вставка таблиці ─────────────────────────────────────────────────────────

  function handleTablePaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    e.preventDefault()
    const parsed = readTable(
      e.clipboardData.getData('text/html'),
      e.clipboardData.getData('text/plain'),
    )
    if (parsed.length === 0) {
      toast.error('У буфері немає таблиці. Скопіюйте рядки в Excel чи Word і вставте ще раз')
      return
    }
    setTable(parsed)
    setRoles(guessColumns(parsed))
  }

  function setRole(column: number, role: ColumnRole) {
    // Одне призначення — один стовпець.
    setRoles((prev) =>
      prev.map((r, i) => (i === column ? role : r === role && role !== 'skip' ? 'skip' : r)),
    )
  }

  const pasted = table ? rowsFrom(table, roles) : null

  function acceptPaste() {
    if (!pasted) return
    addRows(pasted.rows)
    setTable(null)
    setPasteOpen(false)
    toast.success(`Додано або оновлено рядків: ${pasted.rows.length}`)
  }

  // ── Оцінки з клавіатури ─────────────────────────────────────────────────────

  function focusGrade(index: number) {
    gradesRef.current
      ?.querySelectorAll<HTMLButtonElement>('[data-grade]')
      [Math.max(0, Math.min(rows.length - 1, index))]?.focus()
  }

  function setGrade(index: number, grade: DiplomaGrade | null) {
    change((prev) => prev.map((r, i) => (i === index ? withGrade(r, grade) : r)))
  }

  function handleGradeKey(e: KeyboardEvent, index: number) {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const grade = CREDIT_KEYS.has(e.key) ? 'PASSED' : DIFF_KEY_TO_GRADE[e.key]
    if (grade || CLEAR_KEYS.has(e.key)) {
      e.preventDefault()
      setGrade(index, grade ?? null)
      if (grade) focusGrade(index + 1)
    } else if (e.key === 'ArrowDown' || e.key === 'Enter') {
      e.preventDefault()
      focusGrade(index + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      focusGrade(index - 1)
    }
  }

  /** Стовпець оцінок, вставлений у клітинку, заповнює рядки вниз. */
  function handleGradePaste(e: ClipboardEvent, index: number) {
    e.preventDefault()
    const values = e.clipboardData.getData('text/plain').replace(/\r?\n$/, '').split(/\r?\n/)
    change((prev) =>
      prev.map((r, i) => {
        const value = values[i - index]?.trim()
        const grade = value ? parseGrade(value) : null
        return i >= index && grade ? withGrade(r, grade) : r
      }),
    )
    const unknown = values.filter((v) => v.trim() && !parseGrade(v))
    if (unknown.length > 0) toast.warning(`Не розпізнано оцінок: ${unknown.length}`)
  }

  function handleSave() {
    const unnamed = rows.find((r) => !r.nameUk.trim() && (r.code || r.ects !== null || r.grade))
    if (unnamed) {
      toast.error('Є рядок без назви компонента. Допишіть назву або видаліть рядок')
      return
    }
    if (rows.some((r) => r.ectsText.trim() && !/^\d{1,3}(?:[.,]\d)?$/.test(r.ectsText.trim()))) {
      toast.error('Кредити записуйте числом з одним знаком після коми, наприклад 4,5')
      return
    }
    const components = named.map(
      ({ code, nameUk, nameEn, ects, type, controlForm, grade }): SheetRowInput => ({
        code,
        nameUk,
        nameEn,
        ects,
        type,
        controlForm,
        grade,
      }),
    )
    saveMut.mutate(
      { id: diploma.id, components },
      {
        onSuccess: (saved) => {
          onSaved(saved)
          onClose()
        },
      },
    )
  }

  const cellInput =
    'w-full rounded bg-transparent px-1.5 py-1 hover:bg-muted/40 focus:bg-background focus:outline-none focus:ring-1 focus:ring-ring'

  return (
    <Dialog open onOpenChange={(open) => !open && requestClose()}>
      <DialogContent
        className="flex max-h-[94vh] flex-col sm:max-w-6xl"
        onInteractOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Відомість: {diplomaFullName(diploma)}</DialogTitle>
          <DialogDescription>
            Візьміть готовий перелік або вставте таблицю, тоді виставте оцінки. Англійські назви, які
            система вже знає, допишуться під час збереження.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-1 flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-1">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1 space-y-1">
              <Label>Взяти перелік компонентів</Label>
              <Combobox
                options={sources.map((s) => ({
                  id: `${s.kind}:${s.id}`,
                  label: s.label,
                  sublabel: SOURCE_LABELS[s.kind] + (s.suggested ? ', та сама програма' : ''),
                }))}
                value=""
                onChange={chooseSource}
                loading={sourcesLoading || loadMut.isPending}
                placeholder="З навчального плану, шаблону чи іншого диплома…"
                emptyText="Немає планів і відомостей: вставте таблицю"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              aria-expanded={pasteOpen}
              onClick={() => {
                setPasteOpen((open) => !open)
                setTable(null)
              }}
            >
              <ClipboardPaste className="w-4 h-4 mr-1.5" />
              Вставити з Excel або Word
            </Button>
          </div>

          {pasteOpen && !table && (
            <Textarea
              autoFocus
              value=""
              // Поле лише приймає вставку: набраний текст таблицею не є.
              onChange={() => undefined}
              onPaste={handleTablePaste}
              aria-label="Місце для вставки таблиці"
              placeholder="Скопіюйте таблицю з оцінками в Excel чи Word і натисніть тут Ctrl+V. Заголовки, нумерацію й підсумки можна не прибирати."
              className="min-h-24"
            />
          )}
          {pasteOpen && table && pasted && (
            <PastePreview
              table={table}
              roles={roles}
              onRoleChange={setRole}
              count={pasted.rows.length}
              unknownGrades={pasted.unknownGrades}
              onAccept={acceptPaste}
              onCancel={() => setTable(null)}
            />
          )}

          <div className="min-h-32 overflow-x-auto rounded-lg border border-border">
            <table className="w-full min-w-[860px] text-sm">
              <thead className="bg-muted/40 text-xs text-muted-foreground">
                <tr>
                  <th className="w-8 px-2 py-1.5 text-right">№</th>
                  <th className="w-20 px-2 py-1.5 text-left">Код</th>
                  <th className="px-2 py-1.5 text-left">Освітній компонент</th>
                  <th className="px-2 py-1.5 text-left">Назва англійською</th>
                  <th className="w-16 px-2 py-1.5 text-left">Кредити</th>
                  <th className="w-28 px-2 py-1.5 text-left">Тип</th>
                  <th className="w-28 px-2 py-1.5 text-left">Оцінка</th>
                  <th className="w-9" />
                </tr>
              </thead>
              <tbody ref={gradesRef}>
                {rows.map((row, i) => (
                  <tr key={row.key} className="border-t border-border/60">
                    <td className="px-2 text-right text-xs tabular-nums text-muted-foreground">
                      {i + 1}
                    </td>
                    <td className="p-0.5">
                      <input
                        aria-label={`Код, рядок ${i + 1}`}
                        value={row.code ?? ''}
                        onChange={(e) => patchRow(row.key, { code: e.target.value || null })}
                        maxLength={50}
                        className={cellInput}
                      />
                    </td>
                    <td className="p-0.5">
                      <input
                        aria-label={`Освітній компонент, рядок ${i + 1}`}
                        value={row.nameUk}
                        onChange={(e) => patchRow(row.key, { nameUk: e.target.value })}
                        // Тип визначається за назвою, доки його не змінено вручну.
                        onBlur={() =>
                          row.type === 'REGULAR' &&
                          guessType(row.code, row.nameUk) !== 'REGULAR' &&
                          patchRow(row.key, { type: guessType(row.code, row.nameUk) })
                        }
                        maxLength={500}
                        className={cellInput}
                      />
                    </td>
                    <td className="p-0.5">
                      <input
                        aria-label={`Назва англійською, рядок ${i + 1}`}
                        value={row.nameEn ?? ''}
                        onChange={(e) => patchRow(row.key, { nameEn: e.target.value || null })}
                        maxLength={500}
                        className={cellInput}
                      />
                    </td>
                    <td className="p-0.5">
                      <input
                        aria-label={`Кредити, рядок ${i + 1}`}
                        inputMode="decimal"
                        value={row.ectsText}
                        onChange={(e) =>
                          patchRow(row.key, {
                            ectsText: e.target.value,
                            ects: parseEcts(e.target.value),
                          })
                        }
                        className={cn(cellInput, 'tabular-nums')}
                      />
                    </td>
                    <td className="p-0.5">
                      <select
                        aria-label={`Тип, рядок ${i + 1}`}
                        value={row.type}
                        onChange={(e) =>
                          patchRow(row.key, { type: e.target.value as DiplomaComponentType })
                        }
                        className={cellInput}
                      >
                        {Object.entries(COMPONENT_TYPE_LABELS).map(([type, label]) => (
                          <option key={type} value={type}>
                            {label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-0.5">
                      <button
                        type="button"
                        data-grade
                        aria-label={`Оцінка, рядок ${i + 1}: ${row.grade ? GRADE_LABELS[row.grade] : 'немає'}`}
                        onClick={() =>
                          setGrade(
                            i,
                            GRADE_CYCLE[(GRADE_CYCLE.indexOf(row.grade) + 1) % GRADE_CYCLE.length] ??
                              null,
                          )
                        }
                        onKeyDown={(e) => handleGradeKey(e, i)}
                        onPaste={(e) => handleGradePaste(e, i)}
                        className={cn(
                          'w-full rounded px-2 py-1 text-left focus:outline-none focus:ring-2 focus:ring-primary',
                          row.grade
                            ? GRADE_CELL_STYLE[row.grade]
                            : 'text-muted-foreground hover:bg-muted/40',
                        )}
                      >
                        {row.grade ? GRADE_LABELS[row.grade] : '—'}
                      </button>
                    </td>
                    <td className="text-center">
                      <button
                        type="button"
                        aria-label={`Видалити рядок ${i + 1}`}
                        onClick={() => change((prev) => prev.filter((r) => r.key !== row.key))}
                        className="rounded p-1.5 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-3 py-8 text-center text-muted-foreground">
                      Рядків ще немає
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => change((prev) => [...prev, emptyRow()])}
            >
              <Plus className="w-4 h-4 mr-1.5" />
              Додати рядок
            </Button>
            <span className="text-sm">
              Компонентів: {named.length}, кредитів: {formatEcts(total)}
              {ungraded > 0 && (
                <span className="text-muted-foreground">, без оцінки: {ungraded}</span>
              )}
            </span>
            <span className="text-xs text-muted-foreground">
              Оцінка з клавіатури: 5, 4, 3, «з» зараховано, 0 очистити. Курсор сам переходить униз.
            </span>
          </div>
        </div>

        <DialogFooter className="items-center">
          {confirmClose && (
            <span className="text-sm text-destructive sm:mr-auto">
              Зміни не збережено. Закрити без збереження?
            </span>
          )}
          <Button type="button" variant="outline" onClick={requestClose} disabled={saveMut.isPending}>
            {confirmClose ? 'Закрити без збереження' : 'Скасувати'}
          </Button>
          <Button type="button" onClick={handleSave} disabled={!isDirty || saveMut.isPending}>
            {saveMut.isPending ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            Зберегти відомість
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// ── Перевірка вставленої таблиці ───────────────────────────────────────────────

function PastePreview({
  table,
  roles,
  onRoleChange,
  count,
  unknownGrades,
  onAccept,
  onCancel,
}: {
  table: string[][]
  roles: ColumnRole[]
  onRoleChange: (column: number, role: ColumnRole) => void
  count: number
  unknownGrades: string[]
  onAccept: () => void
  onCancel: () => void
}) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-muted/20 p-3">
      <p className="text-sm">
        Перевірте, чи правильно визначено стовпці. Показано перші рядки з {table.length}.
      </p>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr>
              {roles.map((role, i) => (
                <th key={i} className="p-1 text-left font-normal">
                  <select
                    aria-label={`Стовпець ${i + 1}`}
                    value={role}
                    onChange={(e) => onRoleChange(i, e.target.value as ColumnRole)}
                    className={cn(
                      'w-full min-w-24 rounded-md border border-input bg-background px-2 py-1.5 text-sm',
                      role === 'skip' && 'text-muted-foreground',
                    )}
                  >
                    {Object.entries(COLUMN_ROLE_LABELS).map(([value, label]) => (
                      <option key={value} value={value}>
                        {label}
                      </option>
                    ))}
                  </select>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.slice(0, PREVIEW_ROWS).map((row, r) => (
              <tr key={r} className="border-t border-border/60">
                {row.map((cell, c) => (
                  <td
                    key={c}
                    className={cn(
                      'max-w-64 truncate px-2 py-1',
                      roles[c] === 'skip' && 'text-muted-foreground/60',
                    )}
                  >
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {unknownGrades.length > 0 && (
        <p className="text-sm text-destructive">
          Не розпізнано оцінок: {unknownGrades.length} (
          {[...new Set(unknownGrades)].slice(0, 5).join('; ')}). Ці клітинки лишаться порожніми.
        </p>
      )}
      <div className="flex gap-2">
        <Button type="button" size="sm" onClick={onAccept} disabled={count === 0}>
          Перенести у відомість ({count})
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={onCancel}>
          Вставити інше
        </Button>
      </div>
    </div>
  )
}
