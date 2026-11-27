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
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'

import { useCreateVersion } from '../api'

interface CreateVersionDialogProps {
  open: boolean
  onClose: () => void
  curriculumId: string
}

export function CreateVersionDialog({
  open,
  onClose,
  curriculumId,
}: CreateVersionDialogProps) {
  const [notes, setNotes] = useState('')

  const createVersion = useCreateVersion()

  // Скидання стану при відкритті — під час рендеру, а не в ефекті
  // (react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes).
  const [prevOpen, setPrevOpen] = useState(false)
  if (open !== prevOpen) {
    setPrevOpen(open)
    if (open) {
      setNotes('')
    }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    createVersion.mutate(
      {
        curriculumId,
        data: {
          notes: notes.trim() || undefined,
        },
      },
      { onSuccess: onClose },
    )
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>Нова версія навчального плану</DialogTitle>
          <DialogDescription>
            Створюється нова чернеткова версія. Після заповнення структури її можна опублікувати.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          <Field>
            <FieldLabel htmlFor="cv-notes">Примітки</FieldLabel>
            <Input
              id="cv-notes"
              placeholder="Необов'язково"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="bg-background"
            />
          </Field>

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" disabled={createVersion.isPending}>
              {createVersion.isPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                'Створити чернетку'
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
