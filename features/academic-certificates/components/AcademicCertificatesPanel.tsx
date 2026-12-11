'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FileText, Loader2, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'

import { useAcademicCertificates, useIssueAcademicCertificate } from '../api'

interface AcademicCertificatesPanelProps {
  studentId: string
  /** Причина відрахування з ЄДЕБО; без неї підставу треба вказати вручну. */
  expelReason: string | null
  canIssue: boolean
}

/**
 * Академічні довідки здобувача (Наказ МОН № 510, п. 10.2): журнал виданих і
 * видача нової. Відрахованому підставою стає причина відрахування з ЄДЕБО.
 */
export function AcademicCertificatesPanel({
  studentId,
  expelReason,
  canIssue,
}: AcademicCertificatesPanelProps) {
  const { data: certificates, isLoading } = useAcademicCertificates(studentId)
  const issue = useIssueAcademicCertificate()
  const [reason, setReason] = useState('')
  const needsReason = !expelReason

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        Академічна довідка видається здобувачу, який не завершив навчання: перелік освітніх
        компонентів з кредитами й оцінками на момент видачі.
      </p>

      {isLoading ? (
        <Skeleton className="h-16 w-full" />
      ) : certificates && certificates.length > 0 ? (
        <ul className="flex flex-col divide-y divide-border rounded-md border">
          {certificates.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
              <div className="min-w-0">
                <p className="font-medium">{c.number}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(c.issuedAt).toLocaleDateString('uk-UA')} · {c.content.totalEcts} ЄКТС
                  {c.reason ? ` · ${c.reason}` : ''}
                </p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href={`/academic-certificates/${c.id}`} target="_blank">
                  <FileText className="mr-1.5 h-4 w-4" />
                  Друк
                </Link>
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Довідок ще не видавали.</p>
      )}

      {canIssue && (
        <div className="flex flex-col gap-2 rounded-md border border-dashed p-3">
          <Label htmlFor="cert-reason">
            Підстава видачі{needsReason ? ' *' : ''}
          </Label>
          <Input
            id="cert-reason"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={expelReason ?? 'Напр.: переведення до іншого закладу освіти'}
          />
          <Button
            className="w-fit"
            disabled={issue.isPending || (needsReason && reason.trim().length === 0)}
            onClick={() =>
              issue.mutate(
                { studentId, reason: reason.trim() || undefined },
                { onSuccess: () => setReason('') },
              )
            }
          >
            {issue.isPending ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Plus className="mr-2 h-4 w-4" />
            )}
            Видати довідку
          </Button>
        </div>
      )}
    </div>
  )
}
