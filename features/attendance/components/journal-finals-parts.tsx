'use client'

import { Download, Lock, LockOpen, MoreVertical, Pencil, ShieldCheck } from 'lucide-react'

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'

import { type EntryValue, isFailing, nationalShort, resultMark } from '../lib/finals-cell'
import {
  type JournalGridFinalsDto,
  type JournalGridSheetDto,
  type JournalGridStudentFinalDto,
  type JournalNationalGrade,
  SHEET_KIND_LABEL,
  SHEET_KIND_SHORT,
} from '../types'

/** Назва колонки результату основної відомості за формою контролю. */
export function regularResultLabel(finals: JournalGridFinalsDto): string {
  if (finals.mode === 'EXAM') return 'Екзамен'
  if (finals.mode === 'CREDIT') return 'Залік'
  return 'Оцінка'
}

const HEAD_CLASS =
  'min-w-14 border-b border-r border-border bg-primary/5 px-1 py-1 text-center text-xs font-normal'

export function FinalsPlainHead({ label, title }: { label: string; title: string }) {
  return (
    <th title={title} className={HEAD_CLASS}>
      <span className="font-medium">{label}</span>
    </th>
  )
}

export function SheetHead({
  sheet,
  label,
  dirty,
  onClose,
  onReopen,
  onMeta,
  onPrint,
}: {
  sheet: JournalGridSheetDto
  label: string
  dirty: boolean
  onClose: () => void
  onReopen: () => void
  onMeta: () => void
  onPrint: () => void
}) {
  const closed = sheet.status === 'CLOSED'
  const content = (
    <>
      <div className="flex items-center justify-center gap-1 font-medium">
        {closed ? (
          <Lock className="size-3 text-muted-foreground" aria-label="закрита" />
        ) : null}
        {label}
      </div>
      <div className="font-mono text-[10px] leading-tight text-muted-foreground tabular-nums">
        {sheet.number ? `№${sheet.number}` : ''}
        {sheet.number && sheet.controlDate ? ' · ' : ''}
        {sheet.controlDate ? `${sheet.controlDate.slice(8, 10)}.${sheet.controlDate.slice(5, 7)}` : ''}
      </div>
    </>
  )
  const title = [
    SHEET_KIND_LABEL[sheet.kind],
    closed ? 'закрита' : 'відкрита',
    sheet.reopenReason ? `повторно відкрито: ${sheet.reopenReason}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  if (!sheet.id) {
    return (
      <th title={`${title} — з'явиться з першою оцінкою`} className={HEAD_CLASS}>
        {content}
      </th>
    )
  }

  return (
    <th title={title} className={HEAD_CLASS}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="mx-auto flex flex-col items-center rounded px-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label={`Дії: ${SHEET_KIND_LABEL[sheet.kind]}`}
          >
            {content}
            <MoreVertical className="size-3 text-muted-foreground" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="center">
          {sheet.canClose && (
            <DropdownMenuItem onSelect={onClose} disabled={dirty}>
              <ShieldCheck />
              {dirty ? 'Спершу збережіть зміни' : 'Закрити відомість'}
            </DropdownMenuItem>
          )}
          {sheet.canReopen && (
            <DropdownMenuItem onSelect={onReopen}>
              <LockOpen />
              Відкрити знову
            </DropdownMenuItem>
          )}
          {(sheet.canClose || sheet.canEdit) && (
            <DropdownMenuItem onSelect={onMeta}>
              <Pencil />
              Номер і дата
            </DropdownMenuItem>
          )}
          {(sheet.canClose || sheet.canReopen || sheet.canEdit) && <DropdownMenuSeparator />}
          <DropdownMenuItem onSelect={onPrint}>
            <Download />
            Друк відомості (DOCX)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </th>
  )
}

/** Сіра пропозиція (курсив) у порожній клітинці. */
export function Hint({ children, warn }: { children: React.ReactNode; warn?: boolean }) {
  return (
    <span className="font-normal text-muted-foreground/70 italic">
      {children}
      {warn && <span className="text-amber-700 not-italic dark:text-amber-300">!</span>}
    </span>
  )
}

export function ResultEntryMark({
  value,
  passMark,
  suggestion,
}: {
  value: EntryValue | null
  passMark: number
  suggestion: { finalGrade: number | null; nationalGrade: JournalNationalGrade | null } | null
}) {
  const mark = resultMark(value)
  if (mark !== '') {
    return (
      <span className={cn(isFailing(value, passMark) && 'text-red-700 dark:text-red-300')}>
        {mark}
      </span>
    )
  }
  if (!suggestion) return null
  if (suggestion.finalGrade !== null) return <Hint>{suggestion.finalGrade}</Hint>
  if (suggestion.nationalGrade) return <Hint>{nationalShort(suggestion.nationalGrade)}</Hint>
  return null
}

export function AdmissionMark({ admitted, suggested }: { admitted: boolean; suggested: boolean }) {
  if (!admitted) return <span className="text-red-700 dark:text-red-300">н/д</span>
  if (!suggested) return <span className="font-normal text-amber-700 dark:text-amber-300">?</span>
  return <span className="font-normal text-muted-foreground">+</span>
}

export function FinalResultMark({
  final,
  passMark,
}: {
  final: JournalGridStudentFinalDto
  passMark: number
}) {
  const r = final.result
  if (!r) return null
  const text = r.finalGrade !== null ? String(r.finalGrade) : nationalShort(r.nationalGrade)
  const failing =
    r.nationalGrade === 'UNSATISFACTORY' ||
    r.nationalGrade === 'NOT_PASSED' ||
    (r.finalGrade !== null && r.finalGrade < passMark)
  return (
    <span className={cn(failing && 'text-red-700 dark:text-red-300')}>
      {text}
      {r.attempt > 1 && <sup className="ml-0.5 text-[9px] text-muted-foreground">{r.attempt}</sup>}
      {r.isAdjusted && <span className="ml-0.5 text-[9px] text-muted-foreground">ск.</span>}
      {final.recognized && <span className="ml-0.5 text-[9px] text-muted-foreground">пз</span>}
    </span>
  )
}

export function finalResultTitle(final: JournalGridStudentFinalDto): string | undefined {
  const r = final.result
  if (!r) return 'Семестрову оцінку ще не зафіксовано (відомість не закрита)'
  const parts = [`Чинна семестрова оцінка, спроба ${r.attempt}`]
  if (r.isAdjusted) parts.push('скоригована після закриття відомості')
  if (r.origin === 'RECOGNIZED') parts.push('перезарахована')
  if (r.origin === 'MOBILITY') parts.push('визнана за академічною мобільністю')
  if (!r.fromJournal && r.origin === 'REGULAR') parts.push('виставлена поза журналом')
  return parts.join(' · ')
}

export { SHEET_KIND_SHORT }
