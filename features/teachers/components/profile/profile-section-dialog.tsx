'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, Link2, Plus, Trash2 } from 'lucide-react'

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
import { Textarea } from '@/components/ui/textarea'

import { useReplaceProfileSection } from '../../api'
import type { TeacherProfileEntryDto, TeacherProfileSection } from '../../types'

interface DraftRow {
  key: string
  year: string
  text: string
  url: string
}

interface ProfileSectionDialogProps {
  teacherId: string
  section: TeacherProfileSection
  title: string
  withYear: boolean
  placeholder: string
  entries: TeacherProfileEntryDto[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

const MIN_YEAR = 1950
const MAX_YEAR = 2100
const URL_RE = /^https:\/\/\S+$/

function toDraft(entries: TeacherProfileEntryDto[]): DraftRow[] {
  return entries.map((e) => ({ key: e.id, year: e.year != null ? String(e.year) : '', text: e.text, url: e.url ?? '' }))
}

/** Редактор розділу «рік + текст»: зберігає весь список одним запитом. */
export function ProfileSectionDialog(props: ProfileSectionDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {/* key: при кожному відкритті форма починається з актуальних даних */}
      {props.open && <SectionForm key={props.section} {...props} />}
    </Dialog>
  )
}

function SectionForm({
  teacherId,
  section,
  title,
  withYear,
  placeholder,
  entries,
  onOpenChange,
}: ProfileSectionDialogProps) {
  const [rows, setRows] = useState<DraftRow[]>(() => toDraft(entries))
  const save = useReplaceProfileSection(teacherId)

  const update = (key: string, patch: Partial<DraftRow>) =>
    setRows((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)))

  const move = (index: number, delta: -1 | 1) =>
    setRows((prev) => {
      const target = index + delta
      if (target < 0 || target >= prev.length) return prev
      const next = [...prev]
      const [row] = next.splice(index, 1)
      if (row) next.splice(target, 0, row)
      return next
    })

  const addRow = () =>
    setRows((prev) => [...prev, { key: crypto.randomUUID(), year: withYear ? String(new Date().getFullYear()) : '', text: '', url: '' }])

  const filled = rows.filter((r) => r.text.trim().length > 0)
  const invalidYear = filled.some((r) => {
    if (!r.year) return false
    const y = Number(r.year)
    return !Number.isInteger(y) || y < MIN_YEAR || y > MAX_YEAR
  })
  const invalidUrl = filled.some((r) => r.url.trim() !== '' && !URL_RE.test(r.url.trim()))

  const handleSave = () => {
    save.mutate(
      {
        section,
        entries: filled.map((r) => ({
          year: r.year ? Number(r.year) : null,
          text: r.text.trim(),
          url: r.url.trim() || null,
        })),
      },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <DialogContent className="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          Порядок записів тут — порядок на сторінці. Порожні рядки не зберігаються.
        </DialogDescription>
      </DialogHeader>

      <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-1">
        {rows.length === 0 && (
          <p className="text-muted-foreground py-6 text-center text-sm">Записів ще немає.</p>
        )}
        {rows.map((row, index) => (
          <div key={row.key} className="flex items-start gap-2">
            {withYear && (
              <Input
                aria-label="Рік"
                inputMode="numeric"
                className="w-20 shrink-0 tabular-nums"
                value={row.year}
                onChange={(e) => update(row.key, { year: e.target.value.replace(/\D/g, '').slice(0, 4) })}
                placeholder="Рік"
              />
            )}
            <div className="min-w-0 flex-1 space-y-1.5">
              <Textarea
                aria-label="Текст запису"
                className="min-h-10"
                rows={1}
                value={row.text}
                maxLength={2000}
                placeholder={placeholder}
                onChange={(e) => update(row.key, { text: e.target.value })}
              />
              <div className="relative">
                <Link2 size={14} className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2" />
                <Input
                  aria-label="Посилання"
                  type="url"
                  inputMode="url"
                  className="h-8 pl-8 text-sm"
                  value={row.url}
                  maxLength={1000}
                  placeholder="Посилання (необов'язково), https://…"
                  onChange={(e) => update(row.key, { url: e.target.value })}
                />
              </div>
            </div>
            <div className="flex shrink-0 flex-col">
              <Button type="button" variant="ghost" size="icon" className="size-6" aria-label="Вище" disabled={index === 0} onClick={() => move(index, -1)}>
                <ArrowUp size={14} />
              </Button>
              <Button type="button" variant="ghost" size="icon" className="size-6" aria-label="Нижче" disabled={index === rows.length - 1} onClick={() => move(index, 1)}>
                <ArrowDown size={14} />
              </Button>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Видалити запис"
              onClick={() => setRows((prev) => prev.filter((r) => r.key !== row.key))}
            >
              <Trash2 size={16} />
            </Button>
          </div>
        ))}
      </div>

      <Button type="button" variant="outline" size="sm" className="self-start" onClick={addRow}>
        <Plus size={16} />
        Додати запис
      </Button>

      {invalidYear && (
        <p className="text-destructive text-sm">Рік має бути між {MIN_YEAR} і {MAX_YEAR}.</p>
      )}
      {invalidUrl && <p className="text-destructive text-sm">Посилання має починатися з https://</p>}

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Скасувати
        </Button>
        <Button onClick={handleSave} disabled={save.isPending || invalidYear || invalidUrl}>
          {save.isPending ? 'Збереження…' : 'Зберегти'}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
