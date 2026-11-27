'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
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

import { LESSON_TYPE_LABELS, type LessonType } from '@/features/schedule/types'

import { useUpdateSession } from '../api'
import type { LessonSessionDto } from '../types'

const LESSON_TYPES = Object.keys(LESSON_TYPE_LABELS) as LessonType[]

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  session: LessonSessionDto
}

/** Тема і вид заняття — редагуються разом і зберігаються одним запитом. */
export function LessonDetailsDialog({ open, onOpenChange, session }: Props) {
  const updateMut = useUpdateSession()

  const [topic, setTopic] = useState(session.topic ?? '')
  const [lessonType, setLessonType] = useState<LessonType>(session.lessonType)
  const [syncedFor, setSyncedFor] = useState(open)

  // Щоразу при відкритті беремо актуальні значення сесії — без useEffect:
  // коригуємо стан під час рендеру, коли діалог щойно відкрили.
  if (open !== syncedFor) {
    setSyncedFor(open)
    if (open) {
      setTopic(session.topic ?? '')
      setLessonType(session.lessonType)
    }
  }

  const trimmed = topic.trim()
  const dirty = trimmed !== (session.topic ?? '') || lessonType !== session.lessonType

  function handleSave() {
    updateMut.mutate(
      {
        id: session.id,
        data: {
          ...(trimmed !== (session.topic ?? '') ? { topic: trimmed } : {}),
          ...(lessonType !== session.lessonType ? { lessonType } : {}),
        },
      },
      { onSuccess: () => onOpenChange(false) },
    )
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Тема заняття</DialogTitle>
        </DialogHeader>

        <form
          id="lesson-details-form"
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            if (dirty) handleSave()
          }}
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lesson-topic">Тема</Label>
            <Input
              id="lesson-topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Тема"
              maxLength={500}
              autoFocus
              disabled={updateMut.isPending}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="lesson-type">Вид заняття</Label>
            <Select
              value={lessonType}
              onValueChange={(v) => setLessonType(v as LessonType)}
              disabled={updateMut.isPending}
            >
              <SelectTrigger id="lesson-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LESSON_TYPES.map((t) => (
                  <SelectItem key={t} value={t}>
                    {LESSON_TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </form>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={updateMut.isPending}
          >
            Скасувати
          </Button>
          <Button
            type="submit"
            form="lesson-details-form"
            disabled={!dirty || updateMut.isPending}
          >
            {updateMut.isPending && <Loader2 className="animate-spin" />}
            Зберегти
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
