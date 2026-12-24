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
import { Textarea } from '@/components/ui/textarea'

import { useUpdateEducationalProgram } from '../api'
import type { EducationalProgramDto } from '../types'

interface LearningOutcomesDialogProps {
  program: EducationalProgramDto
  onClose: () => void
}

/** Програмні результати навчання ОПП — друкуються в п. 4.2 додатка до диплома. */
export function LearningOutcomesDialog({ program, onClose }: LearningOutcomesDialogProps) {
  const [value, setValue] = useState(program.learningOutcomes ?? '')
  const updateMut = useUpdateEducationalProgram()

  function handleSave() {
    updateMut.mutate({ id: program.id, learningOutcomes: value }, { onSuccess: onClose })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Програмні результати навчання</DialogTitle>
          <DialogDescription>
            {program.name}. Вставте перелік з ОПП, кожен результат з нового рядка. Він
            друкується в додатку до диплома кожного випускника програми.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          aria-label="Програмні результати навчання"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={20_000}
          className="min-h-72 max-h-[60vh]"
          placeholder="РН01. …"
        />
        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={updateMut.isPending}>
            Скасувати
          </Button>
          <Button onClick={handleSave} disabled={updateMut.isPending}>
            {updateMut.isPending ? (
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
