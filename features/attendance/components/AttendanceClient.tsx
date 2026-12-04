'use client'

import { useState } from 'react'
import {
  BriefcaseBusiness,
  Calendar,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Loader2,
  RotateCw,
} from 'lucide-react'

import { Button } from '@/components/ui/button'
import { ButtonGroup } from '@/components/ui/button-group'
import { Skeleton } from '@/components/ui/skeleton'
import { GoogleClassroomSheetButton } from '@/features/google-classroom/components/GoogleClassroomSheet'
import { cn } from '@/lib/utils'

import { useLessons, useOpenSession, usePracticeNotices } from '../api'
import type { PracticeNoticeDto } from '../types'
import { LessonJournal } from './lesson-journal'

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

function toYMD(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function shiftDay(ymd: string, delta: number): string {
  const d = new Date(`${ymd}T00:00:00`)
  d.setDate(d.getDate() + delta)
  return toYMD(d)
}

/** «Пʼятниця, 6 листопада» — місяць у родовому відмінку, з малої літери. */
function formatUaDate(ymd: string): string {
  const d = new Date(`${ymd}T00:00:00`)
  const weekday = new Intl.DateTimeFormat('uk-UA', { weekday: 'long' }).format(d)
  const dayMonth = new Intl.DateTimeFormat('uk-UA', { day: 'numeric', month: 'long' }).format(d)
  return `${weekday.charAt(0).toUpperCase()}${weekday.slice(1)}, ${dayMonth}`
}

const TODAY = toYMD(new Date())

export function AttendanceClient() {
  const [date, setDate] = useState(TODAY)
  const [selectedSessionId, setSelectedSessionId] = useState('')
  const [selectedEntryId, setSelectedEntryId] = useState('')

  const { data: lessons = [], isLoading, isError, isFetching, refetch } = useLessons(date)
  const openSession = useOpenSession()
  const { data: practiceNotices = [] } = usePracticeNotices(date)

  function changeDate(next: string) {
    setDate(next)
    setSelectedSessionId('')
    setSelectedEntryId('')
  }

  function selectSlot(entryId: string, sessionId: string | null) {
    setSelectedEntryId(entryId)
    if (sessionId) {
      setSelectedSessionId(sessionId)
      return
    }
    const slot = lessons.find((l) => l.scheduleEntryId === entryId)
    if (!slot) return
    openSession.mutate(
      { scheduleEntryId: slot.scheduleEntryId, date },
      { onSuccess: (s) => setSelectedSessionId(s.id) },
    )
  }

  const nextDisabled = date >= TODAY

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      {/* ── Заголовок + навігація днями ── */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Відвідуваність</h1>
          <p className="mt-1 text-sm text-muted-foreground">{formatUaDate(date)}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Попередній день"
            onClick={() => changeDate(shiftDay(date, -1))}
          >
            <ChevronLeft />
          </Button>
          <input
            type="date"
            value={date}
            max={TODAY}
            onChange={(e) => e.target.value && changeDate(e.target.value)}
            aria-label="Дата"
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-sm tabular-nums outline-none transition-colors hover:bg-muted focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:border-input dark:bg-input/30"
          />
          {date !== TODAY && (
            <Button variant="outline" onClick={() => changeDate(TODAY)}>
              Сьогодні
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            disabled={nextDisabled}
            aria-label="Наступний день"
            onClick={() => changeDate(shiftDay(date, 1))}
          >
            <ChevronRight />
          </Button>
          <GoogleClassroomSheetButton />
        </div>
      </div>

      {practiceNotices.length > 0 && <PracticeNotices notices={practiceNotices} />}

      {/* ── Тіло ── */}
      {isLoading ? (
        <Skeleton className="h-24 w-full" />
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-4 px-4 py-24 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <CloudOff className="size-5 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <div className="flex max-w-sm flex-col gap-1">
            <p className="font-medium text-foreground">Не вдалося завантажити заняття</p>
            <p className="text-sm text-muted-foreground">
              Сервер повернув помилку. Спробуйте ще раз або зверніться до адміністратора.
            </p>
          </div>
          <Button variant="outline" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="animate-spin" /> : <RotateCw />}
            Спробувати ще раз
          </Button>
        </div>
      ) : lessons.length === 0 && practiceNotices.length > 0 ? null : lessons.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-4 px-4 py-24 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-muted">
            <Calendar className="size-5 text-muted-foreground" strokeWidth={1.5} />
          </div>
          <div className="flex max-w-sm flex-col gap-1">
            <p className="font-medium text-foreground">Немає занять</p>
            <p className="text-sm text-muted-foreground">
              На цей день у вас немає занять. Якщо вважаєте, що це помилка — зверніться
              до диспетчера розкладу.
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Кнопки занять дня */}
          <div className="overflow-x-auto">
            <ButtonGroup>
              {lessons.map((l) => {
                const active = selectedEntryId === l.scheduleEntryId
                const opening = openSession.isPending && selectedEntryId === l.scheduleEntryId
                return (
                  <Button
                    key={l.scheduleEntryId}
                    variant={active ? 'default' : 'outline'}
                    onClick={() => selectSlot(l.scheduleEntryId, l.sessionId)}
                    className="h-auto flex-col items-start gap-1 px-3 py-2"
                  >
                    <span className="flex items-center gap-1.5 font-mono text-xs font-medium tabular-nums">
                      {l.startTime}–{l.endTime}
                      {opening ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        l.hasSession && (
                          <CheckCircle2
                            aria-label="Журнал заповнено"
                            className={cn(
                              'size-3.5',
                              active ? 'opacity-80' : 'text-success',
                            )}
                          />
                        )
                      )}
                    </span>
                    <span
                      className={cn(
                        'max-w-40 truncate text-xs font-normal',
                        !active && 'text-muted-foreground',
                      )}
                    >
                      {l.subjectName}
                      {l.subgroupNumber ? ` · ${l.subgroupNumber} підгр.` : ''}
                    </span>
                  </Button>
                )
              })}
            </ButtonGroup>
          </div>

          {/* Журнал обраного заняття */}
          {selectedSessionId ? (
            <LessonJournal sessionId={selectedSessionId} />
          ) : (
            <p className="text-sm text-muted-foreground">
              Оберіть заняття, щоб відмітити відвідуваність
            </p>
          )}
        </>
      )}
    </div>
  )
}

/**
 * Групи на практиці цього дня: аудиторних занять (і відміток) немає — Положення
 * про практичну підготовку ФПО (наказ МОН № 510), пп. 2.3, 4.5.
 */
function PracticeNotices({ notices }: { notices: PracticeNoticeDto[] }) {
  const fmt = (iso: string) => `${iso.slice(8, 10)}.${iso.slice(5, 7)}`
  return (
    <ul className="flex flex-col gap-2">
      {notices.map((n) => (
        <li
          key={`${n.groupId}:${n.dateFrom}`}
          className="flex items-start gap-3 rounded-lg border border-info/30 bg-info/5 px-4 py-3 text-sm"
        >
          <BriefcaseBusiness
            className="mt-0.5 size-4 shrink-0 text-info"
            strokeWidth={1.75}
          />
          <div className="min-w-0">
            <p className="font-medium">
              Група {n.groupName} на практиці
              {n.slotFrom !== null && ` (пари ${n.slotFrom}–${n.slotTo})`}
            </p>
            <p className="text-muted-foreground">
              {n.practiceName}, {fmt(n.dateFrom)}–{fmt(n.dateTo)}. Заняття групи{' '}
              {n.slotFrom !== null ? 'в ці пари' : 'цього дня'} не проводяться, відмітки не
              ставляться.
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
