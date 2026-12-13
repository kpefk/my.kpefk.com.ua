'use client'

import { useState } from 'react'
import { CalendarDays, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

import { useSetSchedulePeriod } from '../api'

interface ScheduleSessionPeriodPromptProps {
  groupId: string
  groupName: string
  academicYear: string
  semesterNumber: number
  canEdit: boolean
}

/**
 * Заочна форма навчається сесіями: розклад складається на період сесії, а
 * генератор без нього відмовляє. Тут диспетчер задає дати сесії ще до того,
 * як у групи з'явився розклад.
 */
export function ScheduleSessionPeriodPrompt({
  groupId,
  groupName,
  academicYear,
  semesterNumber,
  canEdit,
}: ScheduleSessionPeriodPromptProps) {
  const [validFrom, setValidFrom] = useState('')
  const [validTo, setValidTo] = useState('')
  const mutation = useSetSchedulePeriod()
  const invalid = !validFrom || !validTo || validFrom > validTo

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-lg border border-warning/40 bg-warning/5 px-4 py-3">
      <div className="flex min-w-60 flex-1 items-start gap-2 text-sm">
        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
        <p>
          <span className="font-medium">{groupName}: заочна форма.</span> Розклад складається на
          період сесії, і всі аудиторні години семестру розподіляються на її тижні. Задайте дати
          сесії, потім генеруйте.
        </p>
      </div>
      {canEdit && (
        <>
          <div className="flex flex-col gap-1">
            <Label htmlFor="session-from" className="text-xs">
              Сесія з
            </Label>
            <Input
              id="session-from"
              type="date"
              className="h-9"
              value={validFrom}
              onChange={(e) => setValidFrom(e.target.value)}
            />
          </div>
          <div className="flex flex-col gap-1">
            <Label htmlFor="session-to" className="text-xs">
              по (включно)
            </Label>
            <Input
              id="session-to"
              type="date"
              className="h-9"
              value={validTo}
              min={validFrom}
              onChange={(e) => setValidTo(e.target.value)}
            />
          </div>
          <Button
            size="sm"
            disabled={invalid || mutation.isPending}
            onClick={() =>
              mutation.mutate({ groupId, academicYear, semesterNumber, validFrom, validTo })
            }
          >
            {mutation.isPending && <Loader2 className="animate-spin" />}
            Зберегти період сесії
          </Button>
        </>
      )}
    </div>
  )
}
