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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { DEFAULT_FILTERS } from '@/features/teachers/types'
import { useTeachers } from '@/features/teachers/api'
import { getFullName } from '@/features/teachers/types'

import { useCreateClassroom, useUpdateClassroom } from '../api'
import {
  CLASSROOM_TYPE_LABELS,
  type ClassroomDto,
  type ClassroomType,
} from '../types'

const NO_TYPE = 'none'

interface ClassroomFormDialogProps {
  open: boolean
  onClose: () => void
  /** Якщо передано — режим редагування, інакше — створення */
  classroom?: ClassroomDto
}

export function ClassroomFormDialog({ open, onClose, classroom }: ClassroomFormDialogProps) {
  const isEdit = !!classroom

  const [number, setNumber] = useState(classroom?.number ?? '')
  const [name, setName] = useState(classroom?.name ?? '')
  const [teacherId, setTeacherId] = useState<string>(classroom?.teacherId ?? 'none')
  const [capacity, setCapacity] = useState<string>(
    classroom?.capacity != null ? String(classroom.capacity) : '',
  )
  const [type, setType] = useState<string>(classroom?.type ?? NO_TYPE)

  // Скидання стану при відкритті — під час рендеру, а не в ефекті
  // (react.dev/learn/you-might-not-need-an-effect#adjusting-some-state-when-a-prop-changes).
  const [prevOpen, setPrevOpen] = useState(false)
  const [prevClassroom, setPrevClassroom] = useState(classroom)
  if (open !== prevOpen || classroom !== prevClassroom) {
    setPrevOpen(open)
    setPrevClassroom(classroom)
    if (open) {
      setNumber(classroom?.number ?? '')
      setName(classroom?.name ?? '')
      setTeacherId(classroom?.teacherId ?? 'none')
      setCapacity(classroom?.capacity != null ? String(classroom.capacity) : '')
      setType(classroom?.type ?? NO_TYPE)
    }
  }

  const { data: teachers = [] } = useTeachers(DEFAULT_FILTERS)
  const createClassroom = useCreateClassroom()
  const updateClassroom = useUpdateClassroom()

  const isPending = createClassroom.isPending || updateClassroom.isPending

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!number.trim() || !name.trim()) return

    const payload = {
      number: number.trim(),
      name: name.trim(),
      teacherId: teacherId === 'none' ? null : teacherId,
      capacity: capacity.trim() === '' ? null : Number(capacity),
      type: type === NO_TYPE ? null : (type as ClassroomType),
    }

    if (isEdit) {
      updateClassroom.mutate(
        { id: classroom.id, data: payload },
        { onSuccess: onClose }
      )
    } else {
      createClassroom.mutate(payload, { onSuccess: onClose })
    }
  }

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="sm:max-w-[460px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? 'Редагувати кабінет' : 'Новий кабінет'}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? `Редагування кабінету №${classroom.number}`
              : 'Заповніть дані нового навчального кабінету'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4 py-2">
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="classroom-number">
                Номер <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="classroom-number"
                placeholder="101"
                required
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                className="bg-background font-mono"
              />
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="classroom-name">
              Назва <span className="text-destructive">*</span>
            </FieldLabel>
            <Input
              id="classroom-name"
              placeholder="Лабораторія програмного забезпечення"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-background"
            />
          </Field>

          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="classroom-capacity">Місткість (місць)</FieldLabel>
              <Input
                id="classroom-capacity"
                type="number"
                min={1}
                placeholder="30"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="bg-background"
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="classroom-type">Тип аудиторії</FieldLabel>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger id="classroom-type" className="bg-background">
                  <SelectValue placeholder="Не вказано" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_TYPE}>— Не вказано</SelectItem>
                  {(Object.keys(CLASSROOM_TYPE_LABELS) as ClassroomType[]).map((t) => (
                    <SelectItem key={t} value={t}>
                      {CLASSROOM_TYPE_LABELS[t]}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          </div>

          <Field>
            <FieldLabel htmlFor="classroom-teacher">Завідувач кабінету</FieldLabel>
            <Select value={teacherId} onValueChange={setTeacherId}>
              <SelectTrigger id="classroom-teacher" className="bg-background">
                <SelectValue placeholder="Не призначено" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">— Не призначено</SelectItem>
                {teachers.map((t) => (
                  <SelectItem key={t.id} value={t.id}>
                    {getFullName(t)}
                    {t.positionName && (
                      <span className="text-muted-foreground ml-1 text-xs">· {t.positionName}</span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <DialogFooter className="mt-2">
            <Button type="button" variant="outline" onClick={onClose}>
              Скасувати
            </Button>
            <Button type="submit" disabled={!number.trim() || !name.trim() || isPending}>
              {isPending
                ? <Loader2 size={16} className="animate-spin" />
                : isEdit ? 'Зберегти' : 'Створити'
              }
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
