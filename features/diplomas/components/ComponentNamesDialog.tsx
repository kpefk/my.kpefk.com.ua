'use client'

import { useState } from 'react'
import { Loader2, Save } from 'lucide-react'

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
import { Skeleton } from '@/components/ui/skeleton'

import { useComponentNames, useSetComponentNames } from '../api'

interface ComponentNamesDialogProps {
  batchId: string
  onClose: () => void
}

/** Англійські назви освітніх компонентів для всіх дипломів партії (п. 4.3 додатка). */
export function ComponentNamesDialog({ batchId, onClose }: ComponentNamesDialogProps) {
  const { data: names, isLoading, isError } = useComponentNames(batchId)
  const saveMut = useSetComponentNames()
  const [edited, setEdited] = useState<Record<string, string>>({})

  function handleSave() {
    const changed = Object.entries(edited).map(([nameUk, nameEn]) => ({ nameUk, nameEn }))
    saveMut.mutate({ batchId, names: changed }, { onSuccess: onClose })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Англійські назви компонентів</DialogTitle>
          <DialogDescription>
            Назва запишеться в усі дипломи партії, а в наступних партіях підставиться сама.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[60vh] overflow-y-auto pr-1">
          {isLoading && <Skeleton className="h-64 w-full" />}
          {isError && <p className="text-sm text-destructive">Не вдалося завантажити компоненти</p>}
          <ul className="flex flex-col gap-2">
            {names?.map(({ nameUk, nameEn }) => (
              <li key={nameUk} className="grid items-center gap-1 sm:grid-cols-2 sm:gap-3">
                <span className="text-sm">{nameUk}</span>
                <Input
                  aria-label={`Англійська назва: ${nameUk}`}
                  value={edited[nameUk] ?? nameEn ?? ''}
                  onChange={(e) => setEdited((prev) => ({ ...prev, [nameUk]: e.target.value }))}
                  maxLength={500}
                />
              </li>
            ))}
          </ul>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={saveMut.isPending}>
            Скасувати
          </Button>
          <Button
            onClick={handleSave}
            disabled={saveMut.isPending || Object.keys(edited).length === 0}
          >
            {saveMut.isPending ? (
              <Loader2 className="w-4 h-4 mr-1.5 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-1.5" />
            )}
            Зберегти
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
