'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import {
  CloudOff,
  Download,
  Loader2,
  MoreVertical,
  Pencil,
  Plus,
  RotateCw,
  Save,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react'
import { toast } from 'sonner'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { downloadJournal, downloadVidomist } from '@/features/grades/api'
import { LESSON_TYPE_LABELS } from '@/features/schedule/types'

import {
  useCloseGradeSheet,
  useCreateGradeSheet,
  useDeleteJournalColumn,
  useJournalGrid,
  useReopenGradeSheet,
  useSaveGridCells,
} from '../api'
import {
  type EntryValue,
  parseAdmissionInput,
  parseGradeInput,
  parseResultInput,
  resultToInput,
} from '../lib/finals-cell'
import {
  cellMark,
  cellToInput,
  type GridCellValue,
  parseCellInput,
  parseThematicInput,
  sameCell,
  sameThematic,
  thematicMark,
  type ThematicValue,
} from '../lib/grid-cell'
import {
  type FinalsUpdate,
  type JournalGridCellDto,
  type JournalGridColumnDto,
  type JournalGridDto,
  type JournalGridKey,
  type JournalGridSheetDto,
  type JournalGridStudentDto,
  type JournalGridThematicCellDto,
  type JournalGridThematicColumnDto,
  SHEET_KIND_LABEL,
  SHEET_KIND_SHORT,
} from '../types'

import { GradeSheetMetaDialog } from './grade-sheet-meta-dialog'
import { JournalColumnDialog } from './journal-column-dialog'
import {
  AdmissionMark,
  FinalResultMark,
  finalResultTitle,
  FinalsPlainHead,
  Hint,
  regularResultLabel,
  ResultEntryMark,
  SheetHead,
} from './journal-finals-parts'

interface Pos {
  row: number
  /** Індекс у displayColumns (заняття й атестації впереміш). */
  col: number
}

type DisplayColumn =
  | { kind: 'lesson'; index: number; lesson: JournalGridColumnDto }
  | { kind: 'thematic'; index: number; column: JournalGridThematicColumnDto }
  | { kind: 'current' }
  | { kind: 'admission' }
  | { kind: 'sheet'; index: number; sheet: JournalGridSheetDto }
  | { kind: 'result' }
  | { kind: 'annual' }

function isDateColumn(
  c: DisplayColumn,
): c is Extract<DisplayColumn, { kind: 'lesson' | 'thematic' }> {
  return c.kind === 'lesson' || c.kind === 'thematic'
}

const ACCESS_NOTE: Record<JournalGridDto['access'], string | null> = {
  TEACHER: null,
  FULL: null,
  CURATOR: 'Перегляд як куратор групи',
  DEPARTMENT: 'Перегляд як завідувач відділення',
}

const LESSON_TYPE_ABBR: Record<string, string> = {
  LECTURE: 'Л',
  PRACTICE: 'Пр',
  LAB: 'Лаб',
  SEMINAR: 'Сем',
  CONSULTATION: 'Конс',
  SPRS: 'СПРС',
}

const MONTHS = [
  'січень',
  'лютий',
  'березень',
  'квітень',
  'травень',
  'червень',
  'липень',
  'серпень',
  'вересень',
  'жовтень',
  'листопад',
  'грудень',
]

const TODAY = new Date().toISOString().slice(0, 10)

function lessonKey(sessionId: string, studentId: string): string {
  return `${sessionId}:${studentId}`
}

function thematicKey(columnId: string, studentId: string): string {
  return `${columnId}:${studentId}`
}

/** Атестація стоїть після занять з датою ≤ її дати. */
function buildDisplayColumns(grid: JournalGridDto): DisplayColumn[] {
  const out: DisplayColumn[] = []
  let t = 0
  grid.columns.forEach((lesson, index) => {
    while (t < grid.thematicColumns.length && (grid.thematicColumns[t]?.date ?? '') < lesson.date) {
      const column = grid.thematicColumns[t]
      if (column) out.push({ kind: 'thematic', index: t, column })
      t++
    }
    out.push({ kind: 'lesson', index, lesson })
  })
  for (; t < grid.thematicColumns.length; t++) {
    const column = grid.thematicColumns[t]
    if (column) out.push({ kind: 'thematic', index: t, column })
  }
  // Підсумкові: семестрова → допуск (екзамен) → відомості → чинна → річна.
  out.push({ kind: 'current' })
  if (grid.finals.mode === 'EXAM') out.push({ kind: 'admission' })
  grid.finals.sheets.forEach((sheet, index) => out.push({ kind: 'sheet', index, sheet }))
  out.push({ kind: 'result' })
  if (grid.finals.showAnnual) out.push({ kind: 'annual' })
  return out
}

function finalsKey(kind: string, studentId: string): string {
  return `${kind}:${studentId}`
}

export function JournalGridTable({ gridKey }: { gridKey: JournalGridKey }) {
  const { data: grid, isLoading, isError, isFetching, refetch } = useJournalGrid(gridKey)
  const saveMut = useSaveGridCells()
  const deleteColumnMut = useDeleteJournalColumn()
  const closeSheetMut = useCloseGradeSheet()
  const reopenSheetMut = useReopenGradeSheet()
  const createSheetMut = useCreateGradeSheet()

  const [lessonDrafts, setLessonDrafts] = useState<Map<string, GridCellValue>>(new Map())
  const [thematicDrafts, setThematicDrafts] = useState<Map<string, ThematicValue>>(new Map())
  const [finalsDrafts, setFinalsDrafts] = useState<Map<string, FinalsUpdate>>(new Map())
  const [annualDrafts, setAnnualDrafts] = useState<Map<string, number | null>>(new Map())
  const [metaSheet, setMetaSheet] = useState<JournalGridSheetDto | null>(null)
  const [active, setActive] = useState<Pos | null>(null)
  const [editText, setEditText] = useState<string | null>(null)
  const [downloading, setDownloading] = useState(false)
  const [columnDialog, setColumnDialog] = useState<{
    open: boolean
    column: JournalGridThematicColumnDto | null
  }>({ open: false, column: null })
  const containerRef = useRef<HTMLDivElement>(null)

  const draftCount =
    lessonDrafts.size + thematicDrafts.size + finalsDrafts.size + annualDrafts.size
  const dirty = draftCount > 0

  // Попередження при закритті вкладки з незбереженими змінами.
  useEffect(() => {
    if (!dirty) return
    const handler = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [dirty])

  const displayColumns = useMemo(() => (grid ? buildDisplayColumns(grid) : []), [grid])
  const months = useMemo(() => monthSpans(displayColumns.filter(isDateColumn)), [displayColumns])
  const finalColumnCount = displayColumns.filter((c) => !isDateColumn(c)).length

  if (isError && !grid) {
    return (
      <div className="flex items-center gap-4 text-sm text-muted-foreground">
        <CloudOff className="size-4" />
        <span>Не вдалося відкрити журнал</span>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? <Loader2 className="animate-spin" /> : <RotateCw />}
          Спробувати ще раз
        </Button>
      </div>
    )
  }
  if (isLoading || !grid) return <Skeleton className="h-96 w-full" />

  const anyEditable =
    grid.columns.some((c) => c.canEdit) ||
    grid.thematicColumns.some((c) => c.canEdit) ||
    grid.finals.sheets.some((sh) => sh.canEdit)
  const accessNote = ACCESS_NOTE[grid.access]
  const fivePoint = grid.gradeScale === 'FIVE_POINT'
  const kindLabel = fivePoint ? 'проміжна атестація' : 'тематична оцінка'

  // ── Доступ до клітинок ─────────────────────────────────────────────────────

  function studentAt(row: number): JournalGridStudentDto | undefined {
    return grid?.students[row]
  }

  function lessonOriginal(student: JournalGridStudentDto, index: number): JournalGridCellDto | null {
    return student.cells[index] ?? null
  }

  function thematicOriginal(
    student: JournalGridStudentDto,
    index: number,
  ): JournalGridThematicCellDto | undefined {
    return student.thematic[index]
  }

  function lessonShown(student: JournalGridStudentDto, c: JournalGridColumnDto, index: number) {
    return lessonDrafts.get(lessonKey(c.sessionId, student.studentId)) ?? lessonOriginal(student, index)
  }

  function thematicShown(
    student: JournalGridStudentDto,
    c: JournalGridThematicColumnDto,
    index: number,
  ): ThematicValue | null {
    const draft = thematicDrafts.get(thematicKey(c.columnId, student.studentId))
    if (draft) return draft
    const original = thematicOriginal(student, index)
    return original ? { value: original.value, notAttested: original.notAttested } : null
  }

  const finals = grid.finals
  const regularSheet = finals.sheets[0]

  function entryShown(student: JournalGridStudentDto, index: number): EntryValue | null {
    const original = student.final.entries[index] ?? null
    const sheet = finals.sheets[index]
    if (!original || !sheet) return null
    const d = finalsDrafts.get(finalsKey(sheet.kind, student.studentId))
    if (!d) return original
    return {
      admitted: d.admitted ?? original.admitted,
      outcome: d.outcome !== undefined ? d.outcome : original.outcome,
      finalGrade: d.finalGrade !== undefined ? d.finalGrade : original.finalGrade,
      nationalGrade: d.nationalGrade !== undefined ? d.nationalGrade : original.nationalGrade,
    }
  }

  function currentShown(student: JournalGridStudentDto): number | null {
    const d = finalsDrafts.get(finalsKey('REGULAR', student.studentId))
    return d?.currentGrade !== undefined ? d.currentGrade : student.final.currentGrade
  }

  function annualShown(student: JournalGridStudentDto): number | null {
    return annualDrafts.has(student.studentId)
      ? (annualDrafts.get(student.studentId) ?? null)
      : (student.final.annual?.value ?? null)
  }

  /** Злиття змін рядка відомості; рядок без відмінностей від збереженого — прибирається. */
  function patchFinals(index: number, student: JournalGridStudentDto, patch: Omit<FinalsUpdate, 'kind' | 'studentId'>) {
    const sheet = finals.sheets[index]
    if (!sheet) return
    const id = finalsKey(sheet.kind, student.studentId)
    const original = student.final.entries[index]
    setFinalsDrafts((prev) => {
      const next = new Map(prev)
      const merged: FinalsUpdate = { ...(prev.get(id) ?? { kind: sheet.kind, studentId: student.studentId }), ...patch }
      const same =
        original &&
        (merged.admitted ?? original.admitted) === original.admitted &&
        (merged.outcome !== undefined ? merged.outcome : original.outcome) === original.outcome &&
        (merged.finalGrade !== undefined ? merged.finalGrade : original.finalGrade) === original.finalGrade &&
        (merged.nationalGrade !== undefined ? merged.nationalGrade : original.nationalGrade) ===
          original.nationalGrade &&
        (merged.currentGrade !== undefined ? merged.currentGrade : student.final.currentGrade) ===
          student.final.currentGrade
      if (same) next.delete(id)
      else next.set(id, merged)
      return next
    })
  }

  function isEditable(pos: Pos): boolean {
    const student = studentAt(pos.row)
    const col = displayColumns[pos.col]
    if (!student || !col) return false
    switch (col.kind) {
      case 'thematic':
        return col.column.canEdit
      case 'lesson':
        return col.lesson.canEdit && lessonOriginal(student, col.index) !== null
      case 'current':
      case 'admission':
        return !!regularSheet?.canEdit && !student.final.recognized
      case 'sheet':
        return (
          col.sheet.canEdit &&
          student.final.entries[col.index] != null &&
          !(col.sheet.kind === 'REGULAR' && student.final.recognized)
        )
      case 'annual':
        return finals.canEditAnnual
      case 'result':
        return false
    }
  }

  function inputFor(pos: Pos): string {
    const student = studentAt(pos.row)
    const col = displayColumns[pos.col]
    if (!student || !col) return ''
    switch (col.kind) {
      case 'lesson':
        return cellToInput(lessonShown(student, col.lesson, col.index))
      case 'thematic':
        return thematicMark(thematicShown(student, col.column, col.index))
      case 'current':
        return currentShown(student)?.toString() ?? ''
      case 'admission':
        return entryShown(student, 0)?.admitted === false ? 'нд' : '+'
      case 'sheet':
        return resultToInput(entryShown(student, col.index))
      case 'annual':
        return annualShown(student)?.toString() ?? ''
      case 'result':
        return ''
    }
  }

  function hasValue(pos: Pos): boolean {
    const student = studentAt(pos.row)
    const col = displayColumns[pos.col]
    if (!student || !col) return false
    switch (col.kind) {
      case 'lesson':
        return lessonShown(student, col.lesson, col.index)?.status != null
      case 'thematic': {
        const v = thematicShown(student, col.column, col.index)
        return v !== null && (v.value !== null || v.notAttested)
      }
      case 'current':
        return currentShown(student) !== null
      case 'admission':
        return entryShown(student, 0)?.admitted === false
      case 'sheet': {
        const e = entryShown(student, col.index)
        return !!e && (!e.admitted || e.outcome !== null)
      }
      case 'annual':
        return annualShown(student) !== null
      case 'result':
        return false
    }
  }

  // ── Редагування ─────────────────────────────────────────────────────────────

  function setThematicDraft(columnId: string, student: JournalGridStudentDto, index: number, v: ThematicValue) {
    const original = thematicOriginal(student, index)
    const base: ThematicValue = {
      value: original?.value ?? null,
      notAttested: original?.notAttested ?? false,
    }
    const id = thematicKey(columnId, student.studentId)
    setThematicDrafts((prev) => {
      const next = new Map(prev)
      if (sameThematic(v, base)) next.delete(id)
      else next.set(id, v)
      return next
    })
  }

  /** Повертає true, якщо введення прийнято. */
  function commit(pos: Pos, text: string): boolean {
    const student = studentAt(pos.row)
    const col = displayColumns[pos.col]
    if (!grid || !student || !col) return false

    if (col.kind === 'current' || col.kind === 'annual') {
      const [min, max] = col.kind === 'annual' ? [1, 12] : [finals.finalMin, finals.finalMax]
      const result = parseGradeInput(text, min, max)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      if (col.kind === 'current') {
        patchFinals(0, student, { currentGrade: result.value })
      } else {
        const original = student.final.annual?.value ?? null
        setAnnualDrafts((prev) => {
          const next = new Map(prev)
          if (result.value === original) next.delete(student.studentId)
          else next.set(student.studentId, result.value)
          return next
        })
      }
      setEditText(null)
      return true
    }

    if (col.kind === 'admission') {
      const result = parseAdmissionInput(text)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      patchFinals(
        0,
        student,
        result.value ? { admitted: true } : { admitted: false, outcome: null, finalGrade: null, nationalGrade: null },
      )
      setEditText(null)
      return true
    }

    if (col.kind === 'sheet') {
      const result = parseResultInput(text, finals.mode, finals.finalMin, finals.finalMax)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      patchFinals(col.index, student, result.value)
      setEditText(null)
      return true
    }

    if (col.kind === 'result') return false

    if (col.kind === 'thematic') {
      const result = parseThematicInput(text, grid.thematicMin, grid.thematicMax)
      if (!result.ok) {
        toast.error(result.error)
        return false
      }
      setThematicDraft(col.column.columnId, student, col.index, result.value)
      setEditText(null)
      return true
    }

    const original = lessonOriginal(student, col.index)
    const result = parseCellInput(text, grid.gradeMax, original)
    if (!result.ok) {
      toast.error(result.error)
      return false
    }
    const id = lessonKey(col.lesson.sessionId, student.studentId)
    setLessonDrafts((prev) => {
      const next = new Map(prev)
      // Порожнє поле на клітинці без відмітки — лише прибираємо чернетку.
      if ((text.trim() === '' && original?.status === null) || sameCell(result.value, original)) {
        next.delete(id)
      } else {
        next.set(id, result.value)
      }
      return next
    })
    setEditText(null)
    return true
  }

  function move(pos: Pos, dRow: number, dCol: number): Pos {
    if (!grid) return pos
    const row = Math.min(Math.max(pos.row + dRow, 0), grid.students.length - 1)
    const col = Math.min(Math.max(pos.col + dCol, 0), displayColumns.length - 1)
    return { row, col }
  }

  function focusGrid() {
    containerRef.current?.focus({ preventScroll: true })
  }

  /** Навігація без редагування: стрілки, Tab, Enter/F2 — редагувати, Delete — очистити. */
  function handleNavKey(e: React.KeyboardEvent, pos: Pos): void {
    const arrows: Record<string, [number, number]> = {
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
    }
    const delta = arrows[e.key]
    if (delta) {
      e.preventDefault()
      setActive(move(pos, delta[0], delta[1]))
      focusGrid()
      return
    }
    if (e.key === 'Tab') {
      e.preventDefault()
      setActive(move(pos, 0, e.shiftKey ? -1 : 1))
      focusGrid()
      return
    }
    if (!isEditable(pos)) return
    if (e.key === 'Enter' || e.key === 'F2') {
      e.preventDefault()
      setEditText(inputFor(pos))
      return
    }
    if (e.key === 'Delete' || e.key === 'Backspace') {
      e.preventDefault()
      if (hasValue(pos)) commit(pos, '')
    }
  }

  /** Клавіші на контейнері — лише коли активна клітинка без поля введення. */
  function handleGridKey(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.target !== e.currentTarget || !active) return
    handleNavKey(e, active)
  }

  /**
   * Поле активної клітинки. Поки не редагуємо — порожнє й прозоре: будь-який
   * введений символ (з фізичної, екранної клавіатури чи IME) починає редагування.
   */
  function handleCellInputKey(e: React.KeyboardEvent<HTMLInputElement>, pos: Pos) {
    if (editText === null) {
      handleNavKey(e, pos)
      return
    }
    if (e.key === 'Escape') {
      e.preventDefault()
      setEditText(null)
      return
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      if (commit(pos, e.currentTarget.value)) {
        setActive(
          e.key === 'Enter' ? move(pos, e.shiftKey ? -1 : 1, 0) : move(pos, 0, e.shiftKey ? -1 : 1),
        )
        focusGrid()
      }
    }
  }

  /** Заповнити порожні клітинки атестації пропозиціями (крім тих, де замало оцінок). */
  function fillSuggestions(column: JournalGridThematicColumnDto, index: number) {
    if (!grid) return
    let filled = 0
    let skipped = 0
    for (const student of grid.students) {
      const shown = thematicShown(student, column, index)
      if (shown && (shown.value !== null || shown.notAttested)) continue
      const suggestion = thematicOriginal(student, index)?.suggestion
      if (!suggestion) continue
      if (suggestion.notAttested) {
        setThematicDraft(column.columnId, student, index, { value: null, notAttested: true })
        filled++
      } else if (suggestion.value !== null && !suggestion.insufficient) {
        setThematicDraft(column.columnId, student, index, { value: suggestion.value, notAttested: false })
        filled++
      } else if (suggestion.value !== null) {
        skipped++
      }
    }
    if (filled > 0) toast.success(`Заповнено пропозиціями: ${filled}. Перевірте й збережіть.`)
    if (skipped > 0)
      toast.warning(
        `Пропущено ${skipped}: менше двох поточних оцінок — потрібен контрольний зріз (п. 3.5 Положення).`,
      )
    if (filled === 0 && skipped === 0) toast.info('Порожніх клітинок із пропозицією немає')
  }

  function handleDeleteColumn(column: JournalGridThematicColumnDto) {
    if (!window.confirm(`Видалити колонку «${column.title}»?`)) return
    deleteColumnMut.mutate(column.columnId)
  }

  function discardDrafts() {
    setLessonDrafts(new Map())
    setThematicDrafts(new Map())
    setFinalsDrafts(new Map())
    setAnnualDrafts(new Map())
  }

  function handleSave() {
    if (!grid || !dirty) return
    const lessonIndex = new Map(grid.columns.map((c, i) => [c.sessionId, i]))
    const rowById = new Map(grid.students.map((s, i) => [s.studentId, i]))
    const cells = [...lessonDrafts.entries()].map(([id, value]) => {
      const [sessionId = '', studentId = ''] = id.split(':')
      const original =
        grid.students[rowById.get(studentId) ?? -1]?.cells[lessonIndex.get(sessionId) ?? -1]
      return {
        sessionId,
        studentId,
        status: value.status,
        grade: value.grade,
        comment: original?.comment ?? null,
        madeUp: value.madeUp,
      }
    })
    const thematic = [...thematicDrafts.entries()].map(([id, v]) => {
      const [columnId = '', studentId = ''] = id.split(':')
      return { columnId, studentId, value: v.value, notAttested: v.notAttested }
    })
    const finalsItems = [...finalsDrafts.values()]
    const annual = [...annualDrafts.entries()].map(([studentId, value]) => ({ studentId, value }))
    saveMut.mutate(
      {
        cells,
        thematic,
        ...(finalsItems.length > 0 || annual.length > 0
          ? { key: gridKey, finals: finalsItems, annual }
          : {}),
      },
      { onSuccess: discardDrafts },
    )
  }

  // ── Відомості ───────────────────────────────────────────────────────────────

  function handleCloseSheet(sheet: JournalGridSheetDto) {
    if (!sheet.id) return
    if (
      !window.confirm(
        `Закрити: ${SHEET_KIND_LABEL[sheet.kind].toLowerCase()}? Оцінки буде зафіксовано в заліковій і рейтингу, редагування заблокується. Відкрити знову зможе завідувач відділення або керівництво.`,
      )
    )
      return
    closeSheetMut.mutate(sheet.id)
  }

  function handleReopenSheet(sheet: JournalGridSheetDto) {
    if (!sheet.id) return
    const reason = window.prompt('Причина повторного відкриття відомості (буде в журналі аудиту):')
    if (!reason?.trim()) return
    reopenSheetMut.mutate({ id: sheet.id, reason: reason.trim() })
  }

  async function handlePrintSheet(sheet: JournalGridSheetDto) {
    if (!grid) return
    try {
      await downloadVidomist(
        grid.componentTermId,
        grid.groupId,
        grid.academicYear,
        grid.subjectName,
        sheet.kind,
      )
    } catch {
      toast.error('Не вдалося сформувати відомість')
    }
  }

  async function handleDownload() {
    if (!grid) return
    setDownloading(true)
    try {
      await downloadJournal(
        grid.componentTermId,
        grid.groupId,
        grid.academicYear,
        grid.semesterNumber,
        grid.subjectName,
      )
    } catch {
      toast.error('Не вдалося сформувати журнал')
    } finally {
      setDownloading(false)
    }
  }

  const lastLessonDate = grid.columns[grid.columns.length - 1]?.date
  const defaultColumnDate = lastLessonDate && lastLessonDate < TODAY ? lastLessonDate : TODAY
  const defaultColumnTitle = `${fivePoint ? 'Атестація' : 'Тема'} ${grid.thematicColumns.length + 1}`

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col gap-1">
          <p className="text-base font-medium">
            {grid.componentCode ? `${grid.componentCode}. ` : ''}
            {grid.subjectName}
          </p>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <span>{grid.groupName}</span>
            <span aria-hidden>·</span>
            <span>{grid.semesterNumber} семестр</span>
            <Badge variant="outline">Поточні 1–{grid.gradeMax}</Badge>
            <Badge variant="outline">
              {fivePoint ? 'Атестації' : 'Тематичні'} {grid.thematicMin}–{grid.thematicMax}
            </Badge>
            {accessNote && <Badge variant="secondary">{accessNote}</Badge>}
            {!accessNote && !anyEditable && grid.columns.length > 0 && (
              <Badge variant="secondary">Редагування поза дозволеним періодом</Badge>
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {finals.nextKind && (
            <Button
              variant="outline"
              onClick={() => createSheetMut.mutate({ ...gridKey, kind: finals.nextKind ?? 'RETAKE' })}
              disabled={createSheetMut.isPending}
              title={`Боржників: ${finals.nextDebtors}`}
            >
              {createSheetMut.isPending ? <Loader2 className="animate-spin" /> : <Plus />}
              {finals.nextKind === 'RETAKE' ? 'Перескладання' : 'Комісія'} ({finals.nextDebtors})
            </Button>
          )}
          {grid.canManageColumns && grid.columns.length > 0 && (
            <Button variant="outline" onClick={() => setColumnDialog({ open: true, column: null })}>
              <Plus />
              {fivePoint ? 'Атестація' : 'Тематична'}
            </Button>
          )}
          <Button variant="outline" onClick={handleDownload} disabled={downloading}>
            {downloading ? <Loader2 className="animate-spin" /> : <Download />}
            Журнал (DOCX)
          </Button>
        </div>
      </div>

      {grid.columns.length === 0 ? (
        <p className="py-12 text-center text-sm text-muted-foreground">
          З цієї дисципліни ще не відкрито жодного заняття.
        </p>
      ) : (
        <div
          ref={containerRef}
          tabIndex={0}
          onKeyDown={handleGridKey}
          className="relative max-h-[70vh] overflow-auto rounded-lg border border-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          aria-label="Журнал: студенти × заняття"
        >
          <table className="border-separate border-spacing-0 text-sm">
            <thead className="sticky top-0 z-20 bg-background">
              <tr>
                <th
                  rowSpan={2}
                  className="sticky left-0 z-30 min-w-44 border-b border-r border-border bg-background px-3 py-2 text-left font-medium"
                >
                  Студент
                </th>
                {months.map((m) => (
                  <th
                    key={m.key}
                    colSpan={m.span}
                    className="border-b border-r border-border px-1 py-1 text-xs font-normal text-muted-foreground"
                  >
                    {m.label}
                  </th>
                ))}
                <th
                  colSpan={finalColumnCount}
                  className="border-b border-r border-border bg-primary/5 px-2 py-1 text-xs font-normal text-muted-foreground"
                >
                  Семестровий контроль
                </th>
                <th
                  colSpan={4}
                  className="border-b border-border px-2 py-1 text-xs font-normal text-muted-foreground"
                >
                  Відвідуваність
                </th>
              </tr>
              <tr>
                {displayColumns.map((dc) =>
                  dc.kind === 'current' ? (
                    <FinalsPlainHead
                      key="current"
                      label="Сем."
                      title="Семестрова за результатами атестацій / тематичних (п. 2.10, 4.11 Положення). Сірим — середнє виставлених атестацій."
                    />
                  ) : dc.kind === 'admission' ? (
                    <FinalsPlainHead
                      key="admission"
                      label="Доп."
                      title="Допуск до екзамену (п. 4.9.1): «+» — допущений, «нд» — не допущений; «?» — є н/а або незадовільні атестації"
                    />
                  ) : dc.kind === 'sheet' ? (
                    <SheetHead
                      key={`sheet-${dc.sheet.kind}`}
                      sheet={dc.sheet}
                      label={dc.sheet.kind === 'REGULAR' ? regularResultLabel(finals) : SHEET_KIND_SHORT[dc.sheet.kind]}
                      dirty={dirty}
                      onClose={() => handleCloseSheet(dc.sheet)}
                      onReopen={() => handleReopenSheet(dc.sheet)}
                      onMeta={() => setMetaSheet(dc.sheet)}
                      onPrint={() => void handlePrintSheet(dc.sheet)}
                    />
                  ) : dc.kind === 'result' ? (
                    <FinalsPlainHead
                      key="result"
                      label="Підсумк."
                      title="Чинна семестрова оцінка (залікова, рейтинг): фіксується закриттям відомості"
                    />
                  ) : dc.kind === 'annual' ? (
                    <FinalsPlainHead
                      key="annual"
                      label="Річна"
                      title="Річна оцінка ЗСО — за семестровими (п. 4.12); коригуванню не підлягає"
                    />
                  ) : dc.kind === 'lesson' ? (
                    <th
                      key={dc.lesson.sessionId}
                      title={columnTitle(dc.lesson)}
                      className="min-w-11 border-b border-r border-border px-1 py-1 text-center font-normal"
                    >
                      <div className="font-mono text-xs tabular-nums">{dc.lesson.date.slice(8, 10)}</div>
                      <div className="text-[10px] leading-tight text-muted-foreground">
                        {LESSON_TYPE_ABBR[dc.lesson.lessonType] ?? ''}
                        {dc.lesson.subgroupNumber > 0 ? ` п${dc.lesson.subgroupNumber}` : ''}
                      </div>
                    </th>
                  ) : (
                    <ThematicHead
                      key={dc.column.columnId}
                      column={dc.column}
                      kindLabel={kindLabel}
                      onFill={() => fillSuggestions(dc.column, dc.index)}
                      onEdit={() => setColumnDialog({ open: true, column: dc.column })}
                      onDelete={() => handleDeleteColumn(dc.column)}
                    />
                  ),
                )}
                <StatHead title="Середній бал поточних оцінок">Сер.</StatHead>
                <StatHead title="Пропуски без поважної причини">н</StatHead>
                <StatHead title="Пропуски з поважної причини">нп</StatHead>
                <StatHead title="Відпрацьовано пропусків">відпр.</StatHead>
              </tr>
            </thead>
            <tbody>
              {grid.students.map((s, row) => (
                <tr key={s.studentId}>
                  <td
                    title={s.fullName}
                    className="sticky left-0 z-10 max-w-44 truncate border-b border-r border-border bg-background px-3 py-1.5 whitespace-nowrap sm:max-w-none"
                  >
                    <span className="mr-2 inline-block w-5 text-right font-mono text-xs text-muted-foreground tabular-nums">
                      {row + 1}
                    </span>
                    {s.fullName}
                    {s.subgroupNumber > 0 && (
                      <span className="ml-1.5 text-xs text-muted-foreground">п{s.subgroupNumber}</span>
                    )}
                  </td>
                  {displayColumns.map((dc, col) => {
                    const pos = { row, col }
                    const isActive = active?.row === row && active.col === col
                    const editing = isActive && editText !== null
                    const editable = isEditable(pos)

                    let content: React.ReactNode
                    let title: string | undefined
                    let isDraft: boolean
                    let unavailable = false
                    let key: string
                    let hasComment = false

                    if (dc.kind === 'current') {
                      const value = currentShown(s)
                      key = 'current'
                      isDraft = finalsDrafts.get(finalsKey('REGULAR', s.studentId))?.currentGrade !== undefined
                      const sug = s.final.currentSuggestion
                      title = sug.value !== null
                        ? `Середнє атестацій: ${sug.value}${sug.incomplete ? ' · є н/а або не всі атестації виставлено' : ''}`
                        : 'Атестацій ще немає'
                      content =
                        value !== null ? (
                          <span>{value}</span>
                        ) : sug.value !== null ? (
                          <Hint warn={sug.incomplete}>{sug.value}</Hint>
                        ) : null
                    } else if (dc.kind === 'admission') {
                      const e = entryShown(s, 0)
                      key = 'admission'
                      isDraft = finalsDrafts.get(finalsKey('REGULAR', s.studentId))?.admitted !== undefined
                      title = s.final.admissionSuggestion
                        ? undefined
                        : 'Є «н/а» або незадовільні атестації — навчальний план не виконано (п. 4.9.1)'
                      content = s.final.recognized ? null : (
                        <AdmissionMark admitted={e?.admitted ?? true} suggested={s.final.admissionSuggestion} />
                      )
                    } else if (dc.kind === 'sheet') {
                      const e = entryShown(s, dc.index)
                      key = `sheet-${dc.sheet.kind}`
                      isDraft = finalsDrafts.has(finalsKey(dc.sheet.kind, s.studentId))
                      unavailable = s.final.entries[dc.index] == null
                      title = unavailable
                        ? 'Студента немає у цій відомості'
                        : s.final.recognized && dc.sheet.kind === 'REGULAR'
                          ? 'Оцінку перезараховано — у журналі не змінюється'
                          : undefined
                      content =
                        s.final.recognized && dc.sheet.kind === 'REGULAR' ? (
                          <span className="text-[10px] font-normal text-muted-foreground">перез.</span>
                        ) : (
                          <ResultEntryMark
                            value={e}
                            passMark={finals.passMark}
                            suggestion={dc.sheet.kind === 'REGULAR' && e?.admitted !== false ? s.final.finalSuggestion : null}
                          />
                        )
                    } else if (dc.kind === 'result') {
                      key = 'result'
                      isDraft = false
                      title = finalResultTitle(s.final)
                      content = <FinalResultMark final={s.final} passMark={finals.passMark} />
                    } else if (dc.kind === 'annual') {
                      const value = annualShown(s)
                      key = 'annual'
                      isDraft = annualDrafts.has(s.studentId)
                      const sug = s.final.annual?.suggestion ?? null
                      title = sug !== null ? `Середнє семестрових: ${sug}` : 'Семестрових оцінок ще немає'
                      content = value !== null ? <span>{value}</span> : sug !== null ? <Hint>{sug}</Hint> : null
                    } else if (dc.kind === 'lesson') {
                      const original = lessonOriginal(s, dc.index)
                      const draft = lessonDrafts.get(lessonKey(dc.lesson.sessionId, s.studentId))
                      const shown = draft ?? original
                      key = dc.lesson.sessionId
                      isDraft = draft !== undefined
                      unavailable = original === null
                      hasComment = !!original?.comment
                      title = cellTitle(shown, original?.comment ?? null)
                      content = <CellMark cell={shown} />
                    } else {
                      const original = thematicOriginal(s, dc.index)
                      const draft = thematicDrafts.get(thematicKey(dc.column.columnId, s.studentId))
                      const shown = thematicShown(s, dc.column, dc.index)
                      key = dc.column.columnId
                      isDraft = draft !== undefined
                      title = thematicTitle(original)
                      content = <ThematicMark value={shown} suggestion={original?.suggestion ?? null} />
                    }

                    return (
                      <td
                        key={key}
                        onClick={() => {
                          // Активна клітинка вже має своє поле; попередню редаговану
                          // зберігає її onBlur.
                          if (isActive) return
                          setActive(pos)
                          focusGrid()
                        }}
                        onDoubleClick={() => {
                          if (editable && editText === null) setEditText(inputFor(pos))
                        }}
                        title={title}
                        className={cn(
                          'relative h-8 border-b border-r border-border p-0 text-center font-mono tabular-nums',
                          dc.kind === 'thematic' && 'min-w-12 bg-muted/50 font-semibold',
                          !isDateColumn(dc) && 'min-w-14 bg-primary/5 font-semibold',
                          unavailable &&
                            'bg-[repeating-linear-gradient(135deg,transparent,transparent_4px,var(--color-muted)_4px,var(--color-muted)_5px)]',
                          isDraft && 'bg-amber-500/10',
                          isActive && 'outline-2 -outline-offset-2 outline-primary',
                          editable ? 'cursor-cell' : 'cursor-default',
                        )}
                      >
                        {editing ? null : content}
                        {isActive && editable && (
                          <input
                            autoFocus
                            value={editText ?? ''}
                            onChange={(e) => setEditText(e.target.value)}
                            onKeyDown={(e) => handleCellInputKey(e, pos)}
                            onBlur={(e) => {
                              if (editText !== null) commit(pos, e.target.value)
                            }}
                            inputMode="text"
                            autoComplete="off"
                            aria-label={`${s.fullName}, ${columnLabel(dc)}`}
                            className={cn(
                              'absolute inset-0 w-full text-center font-mono outline-none',
                              editing
                                ? 'bg-background outline-2 -outline-offset-2 outline-primary'
                                : 'bg-transparent caret-transparent',
                            )}
                          />
                        )}
                        {hasComment && (
                          <span
                            aria-hidden
                            className="absolute top-0.5 right-0.5 size-1.5 rounded-full bg-primary/60"
                          />
                        )}
                      </td>
                    )
                  })}
                  <StatCell>
                    {s.stats.averageGrade !== null ? s.stats.averageGrade.toFixed(1) : '—'}
                  </StatCell>
                  <StatCell className={s.stats.absent > 0 ? 'text-red-700 dark:text-red-300' : undefined}>
                    {s.stats.absent}
                  </StatCell>
                  <StatCell>{s.stats.excused}</StatCell>
                  <StatCell>{s.stats.madeUp}</StatCell>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div className="flex flex-col gap-1 text-xs text-muted-foreground">
        <p>
          Заняття: цифра — оцінка; «н» — відсутній; «нп» — з поважної причини; «з» або «з5» —
          запізнення; «+» або порожньо — присутній; «нв», «нпв» — пропуск відпрацьовано.
        </p>
        <p>
          {fivePoint ? 'Атестація' : 'Тематична'} (сіра колонка): оцінка {grid.thematicMin}–
          {grid.thematicMax} або «н/а». Сірим курсивом — пропозиція: середнє поточних оцінок теми;
          «!» — менше двох оцінок, потрібен контрольний зріз. Enter — редагувати, стрілки —
          переміщення, Delete — очистити.
        </p>
        <p>
          Семестровий контроль: «Сем.» — семестрова за атестаціями; результат — оцінка, «ня» (не
          з&apos;явився), «нпя» (з поважної), «нд» (не допущений)
          {finals.mode === 'CREDIT' ? ', залік — «з» / «нз»' : ''}. Закриття відомості фіксує оцінки
          в заліковій і рейтингу; відкрити знову може завідувач відділення або керівництво. Для
          боржників — відомість перескладання (викладачу), далі комісійна.
        </p>
        {anyEditable && (
          <p>
            Викладач змінює відмітки й атестації до 30 днів назад, керівництво — у межах семестру,
            адміністратор — будь-коли. Зміни керівництва й виправлення вже виставлених атестацій
            записуються в журнал аудиту.
          </p>
        )}
      </div>

      {dirty && (
        <div className="sticky bottom-4 z-30 flex items-center justify-between gap-3 rounded-lg border border-border bg-background/95 px-4 py-3 shadow-sm backdrop-blur">
          <span className="text-sm">
            Незбережених змін: <span className="font-medium tabular-nums">{draftCount}</span>
          </span>
          <div className="flex items-center gap-2">
            <Button variant="outline" onClick={discardDrafts} disabled={saveMut.isPending}>
              <Undo2 />
              Скасувати
            </Button>
            <Button onClick={handleSave} disabled={saveMut.isPending}>
              {saveMut.isPending ? <Loader2 className="animate-spin" /> : <Save />}
              Зберегти
            </Button>
          </div>
        </div>
      )}

      <GradeSheetMetaDialog
        open={metaSheet !== null}
        onOpenChange={(open) => {
          if (!open) setMetaSheet(null)
        }}
        sheet={metaSheet}
      />

      {grid.canManageColumns && (
        <JournalColumnDialog
          open={columnDialog.open}
          onOpenChange={(open) => setColumnDialog((prev) => ({ ...prev, open }))}
          gridKey={gridKey}
          column={columnDialog.column}
          defaultDate={defaultColumnDate}
          defaultTitle={defaultColumnTitle}
          kindLabel={kindLabel}
        />
      )}
    </div>
  )
}

function ThematicHead({
  column,
  kindLabel,
  onFill,
  onEdit,
  onDelete,
}: {
  column: JournalGridThematicColumnDto
  kindLabel: string
  onFill: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const label = (
    <>
      <div className="max-w-24 truncate text-xs font-medium">{column.title}</div>
      <div className="font-mono text-[10px] leading-tight text-muted-foreground tabular-nums">
        {column.date.slice(8, 10)}.{column.date.slice(5, 7)}
      </div>
    </>
  )
  return (
    <th
      title={`${column.title} (${kindLabel}), ${column.date.split('-').reverse().join('.')}`}
      className="min-w-12 border-b border-r border-border bg-muted/50 px-1 py-1 text-center font-normal"
    >
      {column.canManage ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              className="mx-auto flex flex-col items-center rounded px-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50"
              aria-label={`Дії з колонкою ${column.title}`}
            >
              {label}
              <MoreVertical className="size-3 text-muted-foreground" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="center">
            {column.canEdit && (
              <DropdownMenuItem onSelect={onFill}>
                <Wand2 />
                Заповнити за пропозицією
              </DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={onEdit}>
              <Pencil />
              Назва й дата
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="destructive" onSelect={onDelete}>
              <Trash2 />
              Видалити колонку
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        label
      )}
    </th>
  )
}

function ThematicMark({
  value,
  suggestion,
}: {
  value: ThematicValue | null
  suggestion: JournalGridThematicCellDto['suggestion'] | null
}) {
  const mark = thematicMark(value)
  if (mark !== '') {
    return <span className={cn(value?.notAttested && 'text-red-700 dark:text-red-300')}>{mark}</span>
  }
  if (!suggestion) return null
  const hint = suggestion.notAttested ? 'н/а' : suggestion.value !== null ? String(suggestion.value) : ''
  if (hint === '') return null
  return (
    <span className="font-normal text-muted-foreground/70 italic">
      {hint}
      {suggestion.insufficient && !suggestion.notAttested && (
        <span className="text-amber-700 not-italic dark:text-amber-300">!</span>
      )}
    </span>
  )
}

function CellMark({ cell }: { cell: GridCellValue | JournalGridCellDto | null }) {
  if (!cell || cell.status === null) return null
  const mark = cellMark(cell)
  return (
    <span
      className={cn(
        cell.grade === null && cell.status === 'ABSENT' && 'text-red-700 dark:text-red-300',
        cell.grade === null && cell.status === 'EXCUSED' && 'text-sky-700 dark:text-sky-300',
        cell.status === 'LATE' && 'text-amber-700 dark:text-amber-300',
        cell.madeUp && 'text-muted-foreground line-through',
      )}
    >
      {mark}
    </span>
  )
}

function StatHead({ children, title }: { children: React.ReactNode; title: string }) {
  return (
    <th
      title={title}
      className="min-w-12 border-b border-r border-border px-2 py-1 text-center text-xs font-normal text-muted-foreground"
    >
      {children}
    </th>
  )
}

function StatCell({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <td
      className={cn(
        'border-b border-r border-border px-2 py-1.5 text-center font-mono text-xs tabular-nums',
        className,
      )}
    >
      {children}
    </td>
  )
}

function columnTitle(c: JournalGridColumnDto): string {
  const parts = [
    `${c.date.split('-').reverse().join('.')}, ${c.slotNumber} пара`,
    LESSON_TYPE_LABELS[c.lessonType as keyof typeof LESSON_TYPE_LABELS] ?? c.lessonType,
    c.subgroupNumber > 0 ? `${c.subgroupNumber} підгрупа` : null,
    c.teacherName,
    c.topic ? `Тема: ${c.topic}` : null,
  ]
  return parts.filter(Boolean).join('\n')
}

function cellTitle(
  cell: GridCellValue | JournalGridCellDto | null,
  comment: string | null,
): string | undefined {
  if (cell === null) return 'Студент не в підгрупі цього заняття'
  const parts: string[] = []
  if (cell.status === 'ABSENT') parts.push('Відсутній')
  if (cell.status === 'EXCUSED') parts.push('Відсутній з поважної причини')
  if (cell.status === 'LATE') parts.push('Запізнився')
  if (cell.madeUp) parts.push('відпрацьовано')
  if (comment) parts.push(comment)
  return parts.length > 0 ? parts.join(' · ') : undefined
}

function thematicTitle(cell: JournalGridThematicCellDto | undefined): string | undefined {
  if (!cell) return undefined
  const s = cell.suggestion
  const parts: string[] = []
  if (s.gradesCount > 0) {
    parts.push(`Пропозиція: ${s.value ?? '—'} (середнє з ${s.gradesCount} оцінок)`)
  } else if (s.notAttested) {
    parts.push('Пропозиція: н/а — немає оцінок, є пропуски без поважної причини')
  } else {
    parts.push('Поточних оцінок за тему немає')
  }
  if (s.insufficient && s.gradesCount > 0)
    parts.push('Менше двох оцінок — потрібен контрольний зріз (п. 3.5)')
  if (s.unexcusedAbsences > 0) parts.push(`Пропусків без поважної причини: ${s.unexcusedAbsences}`)
  if (cell.comment) parts.push(cell.comment)
  return parts.join('\n')
}

function columnLabel(c: DisplayColumn): string {
  switch (c.kind) {
    case 'lesson':
      return c.lesson.date
    case 'thematic':
      return c.column.title
    case 'current':
      return 'семестрова'
    case 'admission':
      return 'допуск'
    case 'sheet':
      return SHEET_KIND_LABEL[c.sheet.kind]
    case 'result':
      return 'підсумкова'
    case 'annual':
      return 'річна'
  }
}

function monthSpans(
  columns: Extract<DisplayColumn, { kind: 'lesson' | 'thematic' }>[],
): { key: string; label: string; span: number }[] {
  const spans: { key: string; label: string; span: number }[] = []
  for (const c of columns) {
    const key = (c.kind === 'lesson' ? c.lesson.date : c.column.date).slice(0, 7)
    const last = spans[spans.length - 1]
    if (last && last.key === key) last.span += 1
    else spans.push({ key, label: MONTHS[Number(key.slice(5, 7)) - 1] ?? key, span: 1 })
  }
  return spans
}
