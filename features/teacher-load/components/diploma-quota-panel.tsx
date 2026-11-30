'use client'

import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Loader2, Plus, X } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { useTeachers } from '@/features/teachers/api'
import { DEFAULT_FILTERS } from '@/features/teachers/types'
import { cn } from '@/lib/utils'

import { useDeleteDiplomaQuota, useDiplomaQuotas, useUpsertDiplomaQuota } from '../api'
import type { DiplomaQuotaRowDto } from '../types'

/** Орієнтовний норматив (Наказ МОН №686 п.20), пропонується як стартове значення квоти. */
const DEFAULT_MAX_SUPERVISIONS = 8

/** Закриває дропдаун при кліку поза ним або натисканні Esc. */
function useDismissable(open: boolean, onClose: () => void) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    function onDocPointer(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('mousedown', onDocPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDocPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])
  return ref
}

// ─── Add teacher dropdown ──────────────────────────────────────────────────────

function AddTeacherCell({
  academicYear,
  excludeTeacherIds,
}: {
  academicYear: string
  excludeTeacherIds: Set<string>
}) {
  const [open, setOpen] = useState(false)
  const [search, setSearch] = useState('')
  const containerRef = useDismissable(open, () => {
    setOpen(false)
    setSearch('')
  })
  const { data: teachers = [] } = useTeachers(DEFAULT_FILTERS)
  const upsert = useUpsertDiplomaQuota()

  const filtered = teachers
    .filter((t) => !excludeTeacherIds.has(t.id))
    .filter((t) => {
      const full = `${t.lastName} ${t.firstName} ${t.middleName ?? ''}`.toLowerCase()
      return full.includes(search.toLowerCase())
    })
    .slice(0, 20)

  function pick(teacherId: string) {
    upsert.mutate({
      teacherId,
      academicYear,
      maxSupervisions: DEFAULT_MAX_SUPERVISIONS,
    })
    setOpen(false)
    setSearch('')
  }

  return (
    <div className="relative inline-block" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded-md border border-dashed border-border px-2.5 py-1.5 text-xs text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
      >
        {upsert.isPending ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
        Додати викладача
      </button>

      {open && (
        <div className="absolute z-50 left-0 top-full mt-0.5 w-64 rounded-md border border-border bg-popover shadow-lg">
          <div className="p-1 border-b border-border">
            <input
              autoFocus
              type="text"
              placeholder="Пошук викладача..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full text-xs px-2 py-1 rounded border border-input bg-background outline-none focus:ring-1 focus:ring-ring"
            />
          </div>
          <ul className="max-h-48 overflow-y-auto py-0.5">
            {filtered.length === 0 && (
              <li className="px-2 py-1.5 text-xs text-muted-foreground">Нікого не знайдено</li>
            )}
            {filtered.map((t) => {
              const label = `${t.lastName} ${t.firstName} ${t.middleName ?? ''}`.trim()
              const short = `${t.lastName} ${t.firstName[0] ?? ''}.${t.middleName ? `${t.middleName[0]}.` : ''}`.trim()
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => pick(t.id)}
                    className="w-full px-2 py-1 text-xs text-left hover:bg-muted"
                    title={label}
                  >
                    {short}
                    {t.positionName !== null && (
                      <span className="ml-1 text-[10px] text-muted-foreground">{t.positionName}</span>
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}

// ─── Editable quota cell ───────────────────────────────────────────────────────

function QuotaInput({ row }: { row: DiplomaQuotaRowDto }) {
  const [prevMax, setPrevMax] = useState(row.maxSupervisions)
  const [value, setValue] = useState(String(row.maxSupervisions))
  const upsert = useUpsertDiplomaQuota()

  // Синхронізує локальне поле з сервером після успішного upsert (не в ефекті —
  // відповідно до React-патерну "adjusting state when a prop changes").
  if (prevMax !== row.maxSupervisions) {
    setPrevMax(row.maxSupervisions)
    setValue(String(row.maxSupervisions))
  }

  function commit() {
    const n = Number(value)
    if (!Number.isInteger(n) || n < 0 || n === row.maxSupervisions) {
      setValue(String(row.maxSupervisions))
      return
    }
    upsert.mutate({
      teacherId: row.teacherId,
      academicYear: row.academicYear,
      maxSupervisions: n,
      notes: row.notes ?? undefined,
    })
  }

  return (
    <input
      type="number"
      min={0}
      max={50}
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') e.currentTarget.blur()
      }}
      className="w-14 text-xs px-1.5 py-1 rounded border border-input bg-background text-center outline-none focus:ring-1 focus:ring-ring tabular-nums"
    />
  )
}

// ─── Main panel ───────────────────────────────────────────────────────────────

export function DiplomaQuotaPanel({ academicYear }: { academicYear: string }) {
  const { data: rows, isLoading, error } = useDiplomaQuotas(academicYear)
  const del = useDeleteDiplomaQuota()

  if (academicYear === '') {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-2 text-center text-muted-foreground">
        <p className="text-sm">Оберіть конкретний навчальний рік, щоб керувати квотами</p>
      </div>
    )
  }

  const excludeIds = new Set((rows ?? []).map((r) => r.teacherId))

  return (
    <div className="flex flex-col gap-0">
      <div className="flex items-center justify-between gap-2 px-3 py-2.5 border-b border-border bg-muted/30">
        <p className="text-xs text-muted-foreground max-w-xl">
          Квота — скільки дипломних робіт максимум візьме викладач цього року (роль «Керівник»).
          Встановлюється заздалегідь, бо здобувачі обирають керівника лише в березні, а наказ про
          навантаження підписується до 1 вересня. Перевищити квоту призначенням не можна.
        </p>
        <AddTeacherCell academicYear={academicYear} excludeTeacherIds={excludeIds} />
      </div>

      {isLoading && (
        <div className="flex flex-col gap-2 p-4">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-8 w-full" />
          ))}
        </div>
      )}

      {error !== null && (
        <div className="p-4 text-sm text-destructive">Помилка завантаження квот дипломного керівництва</div>
      )}

      {!isLoading && error === null && (
        <div className="overflow-auto">
          <table className="w-full border-separate border-spacing-0 text-xs">
            <thead className="sticky top-0 z-10">
              <tr>
                <th className="px-3 py-1.5 text-left text-xs font-medium text-muted-foreground whitespace-nowrap border-b border-border bg-card">
                  Викладач
                </th>
                <th className="px-3 py-1.5 text-center text-xs font-medium text-muted-foreground border-b border-border bg-card">
                  Квота
                </th>
                <th className="px-3 py-1.5 text-center text-xs font-medium text-muted-foreground border-b border-border bg-card">
                  Призначено факт.
                </th>
                <th className="px-3 py-1.5 text-center text-xs font-medium text-muted-foreground border-b border-border bg-card">
                  План, год
                </th>
                <th className="px-3 py-1.5 w-8 border-b border-border bg-card" />
              </tr>
            </thead>
            <tbody>
              {(rows ?? []).map((row) => {
                const overQuota = row.assignedCount > row.maxSupervisions
                return (
                  <tr key={row.id} className="hover:bg-muted/20 transition-colors">
                    <td className="px-3 py-1.5 text-xs border-b border-border/50 whitespace-nowrap">
                      {row.teacherName}
                    </td>
                    <td className="px-3 py-1.5 text-xs border-b border-border/50 text-center">
                      <QuotaInput row={row} />
                    </td>
                    <td className="px-3 py-1.5 text-xs border-b border-border/50 text-center tabular-nums">
                      <span className={cn(overQuota && 'text-destructive font-medium')}>
                        {row.assignedCount} / {row.maxSupervisions}
                      </span>
                      {overQuota && (
                        <AlertTriangle
                          className="inline-block w-3 h-3 ml-1 text-destructive"
                          aria-label="Перевищено квоту"
                        />
                      )}
                    </td>
                    <td
                      className="px-3 py-1.5 text-xs border-b border-border/50 text-center tabular-nums"
                      title={
                        row.plannedHoursFromTariff
                          ? 'З тарифікації: керівництво + загальне керівництво ДП + консультування'
                          : 'Квота × 16 год'
                      }
                    >
                      {Math.round(row.plannedHours * 100) / 100}
                      {row.plannedHoursFromTariff && (
                        <span className="ml-1 text-[10px] text-muted-foreground">тариф.</span>
                      )}
                    </td>
                    <td className="px-3 py-1.5 border-b border-border/50 text-center">
                      <button
                        type="button"
                        onClick={() => del.mutate({ id: row.id, academicYear: row.academicYear })}
                        title="Видалити квоту"
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                )
              })}
              {(rows ?? []).length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-6 text-center text-muted-foreground">
                    Квоти на {academicYear} ще не встановлено
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
