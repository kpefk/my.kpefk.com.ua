'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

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

import { useUpdateGradeSheet } from '../api'
import { type JournalGridSheetDto, SHEET_KIND_LABEL } from '../types'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  sheet: JournalGridSheetDto | null
}

/** Номер і дата проведення відомості — друкуються в DOCX. */
export function GradeSheetMetaDialog({ open, onOpenChange, sheet }: Props) {
  const updateMut = useUpdateGradeSheet()
  const [number, setNumber] = useState('')
  const [date, setDate] = useState('')
  const [syncedFor, setSyncedFor] = useState(false)

  if (open !== syncedFor) {
    setSyncedFor(open)
    if (open) {
      setNumber(sheet?.number ?? '')
      setDate(sheet?.controlDate ?? '')
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!sheet?.id) return
    updateMut.mutate(
      {
        id: sheet.id,
        data: { number: number.trim() || null, controlDate: date || null },
      },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{sheet ? SHEET_KIND_LABEL[sheet.kind] : 'Відомість'}</DialogTitle>
          <DialogDescription>Номер і дата проведення друкуються у відомості.</DialogDescription>
        </DialogHeader>
        <form id="grade-sheet-meta-form" className="flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="grade-sheet-number">Номер</Label>
            <Input
              id="grade-sheet-number"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              maxLength={50}
              placeholder="Напр., 12"
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="grade-sheet-date">Дата проведення</Label>
            <Input
              id="grade-sheet-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-44 tabular-nums"
            />
          </div>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={updateMut.isPending}>
            Скасувати
          </Button>
          <Button type="submit" form="grade-sheet-meta-form" disabled={updateMut.isPending}>
            {updateMut.isPending && <Loader2 className="animate-spin" />}
            Зберегти
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
