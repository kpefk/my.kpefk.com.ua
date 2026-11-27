'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { useSpecialties } from '@/features/academic-plans/api'

import { useSetSupervisedSpecialties } from '../api'
import type { AdminUserDto } from '../types'

/**
 * Закріплення спеціальностей за завідувачем відділення.
 * Від них залежить, які групи він бачить на сторінці «Моя група».
 */
export function SupervisedSpecialtiesSection({ user }: { user: AdminUserDto }) {
  const { data: specialties = [], isLoading } = useSpecialties()
  const save = useSetSupervisedSpecialties()

  const savedIds = (user.supervisedSpecialties ?? []).map((s) => s.id)
  // null — користувач ще нічого не змінював, показуємо збережене.
  const [draft, setDraft] = useState<string[] | null>(null)
  const selected = draft ?? savedIds

  const dirty =
    draft !== null &&
    (draft.length !== savedIds.length || draft.some((id) => !savedIds.includes(id)))

  // Неактивні спеціальності лишаємо у списку, якщо вони вже закріплені.
  const options = specialties
    .filter((s) => s.isActive || savedIds.includes(s.id))
    .sort((a, b) => a.code.localeCompare(b.code, 'uk'))

  const toggle = (id: string, checked: boolean) => {
    setDraft(checked ? [...selected, id] : selected.filter((x) => x !== id))
  }

  const handleSave = () => {
    save.mutate(
      { id: user.id, specialtyIds: selected },
      { onSuccess: () => setDraft(null) }
    )
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <h3 className="text-sm font-medium">Спеціальності відділення</h3>
        <p className="text-xs text-muted-foreground">
          Групи цих спеціальностей завідувач бачитиме на сторінці «Моя група»: відвідуваність
          і дані студентів.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-5 w-5/6" />
        </div>
      ) : options.length === 0 ? (
        <p className="text-sm text-muted-foreground">Довідник спеціальностей порожній.</p>
      ) : (
        <ul className="max-h-64 space-y-1 overflow-y-auto rounded-lg border border-border p-2">
          {options.map((s) => {
            const id = `supervised-specialty-${s.id}`
            return (
              <li key={s.id}>
                <label
                  htmlFor={id}
                  className="flex cursor-pointer items-start gap-3 rounded-md px-2 py-1.5 hover:bg-muted/50"
                >
                  <Checkbox
                    id={id}
                    className="mt-0.5"
                    checked={selected.includes(s.id)}
                    onCheckedChange={(v) => toggle(s.id, v === true)}
                  />
                  <span className="text-sm leading-snug">
                    <span className="tabular-nums text-muted-foreground">{s.code}</span>{' '}
                    {s.name}
                    {!s.isActive && (
                      <span className="text-xs text-muted-foreground"> · неактивна</span>
                    )}
                  </span>
                </label>
              </li>
            )
          })}
        </ul>
      )}

      <div className="flex items-center justify-between gap-2">
        <p className="text-xs tabular-nums text-muted-foreground">
          Обрано: {selected.length}
        </p>
        <div className="flex gap-2">
          {dirty && (
            <Button variant="ghost" size="sm" onClick={() => setDraft(null)}>
              Скасувати
            </Button>
          )}
          <Button size="sm" onClick={handleSave} disabled={!dirty || save.isPending}>
            {save.isPending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
            Зберегти
          </Button>
        </div>
      </div>
    </div>
  )
}
