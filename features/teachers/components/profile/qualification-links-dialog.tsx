'use client'

import { useState } from 'react'
import { Link2 } from 'lucide-react'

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

import { useUpdateQualificationLinks } from '../../api'
import type { QualificationUpgradeDto } from '../../types'

const URL_RE = /^https:\/\/\S+$/

interface QualificationLinksDialogProps {
  teacherId: string
  upgrades: QualificationUpgradeDto[]
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Посилання (сертифікат, курс) до записів ПК з ЄДЕБО; самі записи — лише читання. */
export function QualificationLinksDialog(props: QualificationLinksDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && <LinksForm {...props} />}
    </Dialog>
  )
}

function LinksForm({ teacherId, upgrades, onOpenChange }: QualificationLinksDialogProps) {
  const [urls, setUrls] = useState<Record<string, string>>(() =>
    Object.fromEntries(upgrades.map((u) => [u.id, u.url ?? ''])),
  )
  const save = useUpdateQualificationLinks(teacherId)

  const changed = upgrades.filter((u) => (urls[u.id] ?? '').trim() !== (u.url ?? ''))
  const invalid = upgrades.some((u) => {
    const value = (urls[u.id] ?? '').trim()
    return value !== '' && !URL_RE.test(value)
  })

  const handleSave = () => {
    save.mutate(
      changed.map((u) => ({ id: u.id, url: (urls[u.id] ?? '').trim() || null })),
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <DialogContent className="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Посилання до підвищення кваліфікації</DialogTitle>
        <DialogDescription>
          Записи — з ЄДЕБО і тут не змінюються. Можна додати посилання на сертифікат чи курс: назва стане лінком.
        </DialogDescription>
      </DialogHeader>

      <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
        {upgrades.map((u) => (
          <div key={u.id} className="space-y-1.5">
            <p className="text-sm">
              <span className="text-muted-foreground tabular-nums">{new Date(u.endDate).getFullYear()}</span> «
              {u.courseName}»
            </p>
            <div className="relative">
              <Link2
                size={14}
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2"
              />
              <Input
                aria-label={`Посилання: ${u.courseName}`}
                type="url"
                inputMode="url"
                className="h-8 pl-8 text-sm"
                value={urls[u.id] ?? ''}
                maxLength={1000}
                placeholder="https://…"
                onChange={(e) => setUrls((prev) => ({ ...prev, [u.id]: e.target.value }))}
              />
            </div>
          </div>
        ))}
      </div>

      {invalid && <p className="text-destructive text-sm">Посилання має починатися з https://</p>}

      <DialogFooter>
        <Button variant="outline" onClick={() => onOpenChange(false)}>
          Скасувати
        </Button>
        <Button onClick={handleSave} disabled={save.isPending || invalid || changed.length === 0}>
          {save.isPending ? 'Збереження…' : 'Зберегти'}
        </Button>
      </DialogFooter>
    </DialogContent>
  )
}
