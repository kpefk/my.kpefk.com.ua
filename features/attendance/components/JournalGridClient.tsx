'use client'

import { useMemo, useState } from 'react'
import { BookOpen, CloudOff, Loader2, RotateCw } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Combobox, type ComboboxOption } from '@/components/ui/combobox'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { GoogleClassroomJournalCard } from '@/features/google-classroom/components/GoogleClassroomJournalCard'
import { GoogleClassroomSheetButton } from '@/features/google-classroom/components/GoogleClassroomSheet'
import { getCurrentAcademicYear } from '@/lib/academic-year'

import { useJournalGridOptions } from '../api'
import type { JournalGridKey, JournalGridOptionDto } from '../types'

import { JournalGridTable } from './journal-grid-table'

const CURRENT_YEAR = getCurrentAcademicYear()
const YEAR_OPTIONS: string[] = Array.from({ length: 3 }, (_, i) => {
  const start = Number(CURRENT_YEAR.slice(0, 4)) - 2 + i
  return `${start}-${start + 1}`
})

function optionKey(o: JournalGridOptionDto): string {
  return `${o.componentTermId}:${o.semesterNumber}`
}

interface JournalGridClientProps {
  /**
   * Вбудований режим (вкладка «Журнал» на «Моїй групі»): група фіксована,
   * без заголовка сторінки й вибору групи.
   */
  fixedGroupId?: string
}

export function JournalGridClient({ fixedGroupId }: JournalGridClientProps = {}) {
  const embedded = fixedGroupId !== undefined
  const [academicYear, setAcademicYear] = useState(CURRENT_YEAR)
  const [groupId, setGroupId] = useState('')
  const [disciplineKey, setDisciplineKey] = useState('')

  const { data: options = [], isLoading, isError, isFetching, refetch } =
    useJournalGridOptions(academicYear)

  const groupOptions = useMemo<ComboboxOption[]>(() => {
    const byGroup = new Map<string, { name: string; count: number; own: boolean }>()
    for (const o of options) {
      const g = byGroup.get(o.groupId) ?? { name: o.groupName, count: 0, own: false }
      g.count += 1
      g.own ||= o.isOwn
      byGroup.set(o.groupId, g)
    }
    return [...byGroup.entries()].map(([id, g]) => ({
      id,
      label: g.name,
      sublabel: `${g.count} дисц.${g.own ? ' · мої заняття' : ''}`,
    }))
  }, [options])

  // Якщо група одна (типово для куратора) — обираємо її одразу.
  const effectiveGroupId =
    fixedGroupId ??
    (groupId !== '' ? groupId : groupOptions.length === 1 ? (groupOptions[0]?.id ?? '') : '')

  const disciplines = options.filter((o) => o.groupId === effectiveGroupId)
  // Одна дисципліна в групі — обираємо її одразу.
  const only = disciplines.length === 1 ? disciplines[0] : undefined
  const effectiveDisciplineKey =
    disciplineKey !== '' ? disciplineKey : only ? optionKey(only) : ''
  const selected = disciplines.find((o) => optionKey(o) === effectiveDisciplineKey) ?? null

  const gridKey: JournalGridKey | null = selected
    ? {
        groupId: selected.groupId,
        componentTermId: selected.componentTermId,
        academicYear: selected.academicYear,
        semesterNumber: selected.semesterNumber,
      }
    : null

  return (
    <div className={embedded ? 'flex flex-col gap-4' : 'flex flex-col gap-6 p-4 sm:p-6'}>
      {!embedded && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <h1 className="text-2xl font-semibold tracking-tight">Журнал групи</h1>
            <p className="text-sm text-muted-foreground">
              Відвідуваність і поточні оцінки з освітнього компонента за семестр — ті самі дані, що й на
              сторінці «Відвідуваність».
            </p>
          </div>
          <GoogleClassroomSheetButton />
        </div>
      )}

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-xs text-muted-foreground">Навчальний рік</span>
          <Select
            value={academicYear}
            onValueChange={(v) => {
              setAcademicYear(v)
              setGroupId('')
              setDisciplineKey('')
            }}
          >
            <SelectTrigger className="w-36">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {YEAR_OPTIONS.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>

        {!embedded && (
          <div className="flex w-64 flex-col gap-1.5">
            <span className="text-xs text-muted-foreground">Група</span>
            <Combobox
              options={groupOptions}
              value={effectiveGroupId}
              onChange={(id) => {
                setGroupId(id)
                setDisciplineKey('')
              }}
              placeholder="Оберіть групу"
              emptyText="Немає груп із заняттями в журналі"
              loading={isLoading}
            />
          </div>
        )}

        <label className="flex min-w-72 flex-1 flex-col gap-1.5 sm:max-w-md">
          <span className="text-xs text-muted-foreground">Освітній компонент</span>
          <Select
            value={selected ? effectiveDisciplineKey : ''}
            onValueChange={setDisciplineKey}
            disabled={disciplines.length === 0}
          >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Оберіть ОК" />
            </SelectTrigger>
            <SelectContent>
              {disciplines.map((o) => (
                <SelectItem key={optionKey(o)} value={optionKey(o)}>
                  {o.componentCode ? `${o.componentCode}. ` : ''}
                  {o.subjectName} · {o.semesterNumber} сем.
                  {o.isOwn ? '' : ' (перегляд)'}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </label>
      </div>

      {isError ? (
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <CloudOff className="size-4" />
          <span>Не вдалося завантажити перелік освітніх компонентів</span>
          <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
            {isFetching ? <Loader2 className="animate-spin" /> : <RotateCw />}
            Спробувати ще раз
          </Button>
        </div>
      ) : isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : embedded && disciplines.length === 0 ? (
        <EmptyState text="Для цієї групи в журналі цього навчального року ще немає занять." />
      ) : options.length === 0 ? (
        <EmptyState text="У цьому навчальному році немає занять у журналі, доступних вам. Заняття з'являються тут, щойно викладач відкриє їх на сторінці «Відвідуваність»." />
      ) : !gridKey ? (
        <EmptyState text="Оберіть групу й освітній компонент, щоб побачити журнал." />
      ) : (
        <>
          {!embedded && (
            <GoogleClassroomJournalCard
              groupId={gridKey.groupId}
              componentTermId={gridKey.componentTermId}
              academicYear={gridKey.academicYear}
              semesterNumber={gridKey.semesterNumber}
            />
          )}
          <JournalGridTable
          key={`${gridKey.groupId}:${gridKey.componentTermId}:${gridKey.semesterNumber}`}
          gridKey={gridKey}
          />
        </>
      )}
    </div>
  )
}

function EmptyState({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-4 py-20 text-center">
      <div className="flex size-12 items-center justify-center rounded-full bg-muted">
        <BookOpen className="size-5 text-muted-foreground" strokeWidth={1.5} />
      </div>
      <p className="max-w-md text-sm text-muted-foreground">{text}</p>
    </div>
  )
}
