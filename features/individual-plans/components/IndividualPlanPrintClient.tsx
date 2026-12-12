'use client'

import { Printer } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TERM_CONTROL_FORM_LABELS } from '@/features/academic-plans/types'
import { useUniversity } from '@/features/institution/api'

import { useIndividualPlanDocument } from '../api'

const formatEcts = (value: number): string =>
  Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',')

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="grid grid-cols-[220px_1fr] gap-2 py-0.5">
      <span className="text-muted-foreground print:text-black">{label}</span>
      <span>{value ?? '—'}</span>
    </div>
  )
}

/**
 * Друкована копія ІНП здобувача на навчальний рік: ОК робочого навчального плану
 * групи разом із вибором ВК і відхиленнями з ІНП. Здобувачу ІНП не показується —
 * копія для паперової справи.
 */
export function IndividualPlanPrintClient({ id }: { id: string }) {
  const { data: doc, isLoading } = useIndividualPlanDocument(id)
  const { data: university } = useUniversity()

  if (isLoading) return <Skeleton className="mx-auto h-96 w-full max-w-3xl" />
  if (!doc) return <p className="text-muted-foreground">ІНП не знайдено.</p>

  const { student } = doc

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-lg font-semibold">ІНП: {student.fullName}</h1>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" />
          Друк
        </Button>
      </div>

      <div className="mx-auto w-full max-w-3xl space-y-5 print:max-w-none print:text-sm">
        <div className="text-center">
          {university?.name && <p className="font-medium">{university.name}</p>}
          <p className="mt-3 text-xl font-bold print:text-lg">
            ІНДИВІДУАЛЬНИЙ НАВЧАЛЬНИЙ ПЛАН ЗДОБУВАЧА ОСВІТИ
          </p>
          <p>на {doc.academicYear} навчальний рік</p>
        </div>

        <div className="text-sm">
          <Row label="Прізвище, ім'я, по батькові" value={student.fullName} />
          <Row label="Спеціальність" value={student.speciality} />
          <Row label="Освітньо-професійна програма" value={student.program} />
          <Row label="Форма здобуття освіти" value={student.educationForm} />
          <Row
            label="Курс, група"
            value={[student.course, student.group].filter(Boolean).join(', ')}
          />
        </div>

        {doc.semesters.map((sem) => (
          <div key={sem.semesterNumber} className="space-y-2 break-inside-avoid">
            <p className="font-medium">{sem.semesterNumber} семестр</p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-10">№</TableHead>
                  <TableHead>Освітній компонент</TableHead>
                  <TableHead className="w-16 text-right">ЄКТС</TableHead>
                  <TableHead className="w-16 text-right">Год.</TableHead>
                  <TableHead className="w-32">Форма контролю</TableHead>
                  <TableHead className="w-48">Примітка</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sem.rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-muted-foreground text-center">
                      Освітніх компонентів не заплановано.
                    </TableCell>
                  </TableRow>
                ) : (
                  sem.rows.map((r, i) => (
                    <TableRow key={`${r.code ?? ''}-${r.name}-${i}`}>
                      <TableCell>{i + 1}</TableCell>
                      <TableCell>
                        {r.code ? `${r.code} ` : ''}
                        {r.name}
                      </TableCell>
                      <TableCell className="text-right">{formatEcts(r.ects)}</TableCell>
                      <TableCell className="text-right">{r.hours ?? '—'}</TableCell>
                      <TableCell>
                        {r.controlForm ? TERM_CONTROL_FORM_LABELS[r.controlForm] : '—'}
                      </TableCell>
                      <TableCell className="text-muted-foreground print:text-black">
                        {r.notes || '—'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
                <TableRow>
                  <TableCell colSpan={2} className="font-medium">
                    Усього за семестр
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatEcts(sem.totalEcts)}
                  </TableCell>
                  <TableCell colSpan={3} />
                </TableRow>
              </TableBody>
            </Table>
          </div>
        ))}

        <p className="text-sm font-medium">
          Усього кредитів ЄКТС за навчальний рік: {formatEcts(doc.totalEcts)}
        </p>

        <div className="grid grid-cols-2 gap-8 pt-8 text-sm">
          <p>Здобувач освіти ____________________</p>
          <p>Завідувач відділення ____________________</p>
        </div>
      </div>
    </div>
  )
}
