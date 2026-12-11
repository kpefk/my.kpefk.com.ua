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
import { NATIONAL_GRADE_LABELS } from '@/features/grades/types'
import { useUniversity } from '@/features/institution/api'

import { useAcademicCertificate } from '../api'

const formatDate = (iso: string | null): string =>
  iso ? new Date(iso).toLocaleDateString('uk-UA') : '—'

function Row({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="grid grid-cols-[220px_1fr] gap-2 py-0.5">
      <span className="text-muted-foreground print:text-black">{label}</span>
      <span>{value ?? '—'}</span>
    </div>
  )
}

/** Друкована форма академічної довідки — зі знімка, збереженого при видачі. */
export function AcademicCertificatePrintClient({ id }: { id: string }) {
  const { data: cert, isLoading } = useAcademicCertificate(id)
  const { data: university } = useUniversity()

  if (isLoading) return <Skeleton className="mx-auto h-96 w-full max-w-3xl" />
  if (!cert) return <p className="text-muted-foreground">Довідку не знайдено.</p>

  const { student, study, results, totalEcts } = cert.content

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between print:hidden">
        <h1 className="text-lg font-semibold">Академічна довідка {cert.number}</h1>
        <Button variant="outline" onClick={() => window.print()}>
          <Printer className="mr-2 h-4 w-4" />
          Друк
        </Button>
      </div>

      <div className="mx-auto w-full max-w-3xl space-y-5 print:max-w-none print:text-sm">
        <div className="text-center">
          {university?.name && <p className="font-medium">{university.name}</p>}
          <p className="mt-3 text-xl font-bold print:text-lg">АКАДЕМІЧНА ДОВІДКА</p>
          <p>
            № {cert.number} від {formatDate(cert.issuedAt)}
          </p>
        </div>

        <div className="text-sm">
          <Row label="Прізвище, ім'я, по батькові" value={student.fullName} />
          <Row label="Дата народження" value={formatDate(student.birthday)} />
          <Row label="Спеціальність" value={study.specialty} />
          <Row label="Освітньо-професійна програма" value={study.program} />
          <Row label="Кваліфікація" value={study.qualification} />
          <Row label="Форма здобуття освіти" value={study.educationForm} />
          <Row
            label="Період навчання"
            value={`${formatDate(study.dateBegin)} — ${formatDate(study.dateEnd)}`}
          />
          <Row label="Курс, група" value={[study.course, study.group].filter(Boolean).join(', ')} />
          <Row label="Підстава видачі" value={cert.reason} />
        </div>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">№</TableHead>
              <TableHead>Освітній компонент</TableHead>
              <TableHead className="w-16 text-center">Сем.</TableHead>
              <TableHead className="w-16 text-right">ЄКТС</TableHead>
              <TableHead className="w-32">Форма контролю</TableHead>
              <TableHead className="w-32">Оцінка</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {results.map((r, i) => (
              <TableRow key={`${r.componentName}-${r.semesterNumber}-${i}`}>
                <TableCell>{i + 1}</TableCell>
                <TableCell>
                  {r.componentCode ? `${r.componentCode} ` : ''}
                  {r.componentName}
                  {r.recognized && <span className="text-muted-foreground"> (перезараховано)</span>}
                </TableCell>
                <TableCell className="text-center">{r.semesterNumber}</TableCell>
                <TableCell className="text-right">{r.ects}</TableCell>
                <TableCell>{TERM_CONTROL_FORM_LABELS[r.controlForm]}</TableCell>
                <TableCell>
                  {r.finalGrade !== null ? `${r.finalGrade} — ` : ''}
                  {NATIONAL_GRADE_LABELS[r.nationalGrade]}
                </TableCell>
              </TableRow>
            ))}
            <TableRow>
              <TableCell colSpan={3} className="font-medium">
                Усього кредитів ЄКТС
              </TableCell>
              <TableCell className="text-right font-medium">{totalEcts}</TableCell>
              <TableCell colSpan={2} />
            </TableRow>
          </TableBody>
        </Table>

        <div className="grid grid-cols-2 gap-8 pt-8 text-sm">
          <p>Керівник закладу ____________________</p>
          <p>Секретар ____________________</p>
        </div>
      </div>
    </div>
  )
}
