'use client'

import { useState } from 'react'
import { Check, Loader2, Plus, Trash2, Undo2 } from 'lucide-react'

import { EmptyState } from '@/components/common/empty-state'
import { StatusMark } from '@/components/common/status-mark'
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
import { useUser } from '@/store/auth.store'

import {
  useConfirmRecognition,
  useCreditRecognitions,
  useDeleteRecognition,
  useRevertRecognition,
} from '../api'
import {
  type CreditRecognitionDto,
  RECOGNITION_STATUS_LABELS,
  RECOGNITION_TYPE_LABELS,
} from '../types'

import { RecognitionDialog } from './recognition-dialog'

const MANAGE_ROLES = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']
const COLUMNS = 7
const SKELETON_ROWS = 5

export function CreditRecognitionClient() {
  const user = useUser()

  if (!user) return <Skeleton className="m-4 h-64 sm:m-6" />
  if (!MANAGE_ROLES.includes(user.role)) {
    return (
      <EmptyState
        className="py-24"
        title="Доступ обмежено"
        text="Перезарахування кредитів доступне навчальній частині та керівництву"
      />
    )
  }

  return <RecognitionView isAdministrator={user.role === 'ADMINISTRATOR'} />
}

function RecognitionView({ isAdministrator }: { isAdministrator: boolean }) {
  const { data: rows = [], isLoading } = useCreditRecognitions()
  const confirmMut = useConfirmRecognition()
  const revertMut = useRevertRecognition()
  const deleteMut = useDeleteRecognition()

  const [dialogOpen, setDialogOpen] = useState(false)

  const busy = confirmMut.isPending || revertMut.isPending || deleteMut.isPending
  const confirmingId = confirmMut.isPending ? confirmMut.variables : null

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">Перезарахування кредитів</h1>
          <p className="text-sm text-muted-foreground">
            Визнання результатів навчання · Наказ 510, п. 6.7, 6.8
          </p>
        </div>
        <Button size="sm" onClick={() => setDialogOpen(true)}>
          <Plus size={16} strokeWidth={1.5} />
          Новий акт
        </Button>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/40 hover:bg-muted/40">
              <TableHead>Здобувач</TableHead>
              <TableHead className="hidden md:table-cell">Підстава</TableHead>
              <TableHead className="hidden lg:table-cell">Заклад</TableHead>
              <TableHead className="hidden whitespace-nowrap text-right sm:table-cell">Компонентів</TableHead>
              <TableHead className="whitespace-nowrap text-right">ЄКТС</TableHead>
              <TableHead>Статус</TableHead>
              <TableHead className="w-24">
                <span className="sr-only">Дії</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading &&
              Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-4 w-44" /></TableCell>
                  <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-28" /></TableCell>
                  <TableCell className="hidden lg:table-cell"><Skeleton className="h-4 w-48" /></TableCell>
                  <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-4 w-6" /></TableCell>
                  <TableCell><Skeleton className="ml-auto h-4 w-8" /></TableCell>
                  <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                  <TableCell />
                </TableRow>
              ))}

            {!isLoading && rows.length === 0 && (
              <TableRow>
                <TableCell colSpan={COLUMNS}>
                  <EmptyState
                    title="Актів ще немає"
                    text="Натисніть «Новий акт», щоб внести перше перезарахування"
                  />
                </TableCell>
              </TableRow>
            )}

            {!isLoading &&
              rows.map((r) => (
                <RecognitionRow
                  key={r.id}
                  row={r}
                  isAdministrator={isAdministrator}
                  busy={busy}
                  confirming={confirmingId === r.id}
                  onConfirm={() => confirmMut.mutate(r.id)}
                  onRevert={() => revertMut.mutate(r.id)}
                  onDelete={() => deleteMut.mutate(r.id)}
                />
              ))}
          </TableBody>
        </Table>
      </div>

      <RecognitionDialog open={dialogOpen} onClose={() => setDialogOpen(false)} />
    </div>
  )
}

function RecognitionRow({
  row,
  isAdministrator,
  busy,
  confirming,
  onConfirm,
  onRevert,
  onDelete,
}: {
  row: CreditRecognitionDto
  isAdministrator: boolean
  busy: boolean
  confirming: boolean
  onConfirm: () => void
  onRevert: () => void
  onDelete: () => void
}) {
  const isDraft = row.status === 'DRAFT'
  return (
    <TableRow>
      <TableCell className="font-medium">{row.studentName}</TableCell>
      <TableCell className="hidden whitespace-nowrap text-sm md:table-cell">
        {RECOGNITION_TYPE_LABELS[row.type]}
      </TableCell>
      <TableCell className="hidden max-w-64 text-sm text-muted-foreground lg:table-cell">
        <span className="block truncate" title={row.sourceInstitutionName}>
          {row.sourceInstitutionName}
        </span>
      </TableCell>
      <TableCell className="hidden text-right text-sm tabular-nums text-muted-foreground sm:table-cell">
        {row.items.length}
      </TableCell>
      <TableCell className="text-right text-sm tabular-nums">{row.totalEcts}</TableCell>
      <TableCell>
        <StatusMark tone={isDraft ? 'hollow' : 'solid'}>
          {RECOGNITION_STATUS_LABELS[row.status]}
        </StatusMark>
      </TableCell>
      <TableCell>
        <RowActions
          isDraft={isDraft}
          canRevert={isAdministrator}
          busy={busy}
          confirming={confirming}
          onConfirm={onConfirm}
          onRevert={onRevert}
          onDelete={onDelete}
        />
      </TableCell>
    </TableRow>
  )
}

function RowActions({
  isDraft,
  canRevert,
  busy,
  confirming,
  onConfirm,
  onRevert,
  onDelete,
}: {
  isDraft: boolean
  canRevert: boolean
  busy: boolean
  confirming: boolean
  onConfirm: () => void
  onRevert: () => void
  onDelete: () => void
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      {isDraft ? (
        <>
          <Button
            size="icon"
            variant="ghost"
            className="size-8"
            title="Підтвердити й внести оцінки"
            aria-label="Підтвердити й внести оцінки"
            disabled={busy}
            onClick={onConfirm}
          >
            {confirming ? (
              <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <Check size={16} strokeWidth={1.5} />
            )}
          </Button>
          <Button
            size="icon"
            variant="ghost"
            className="size-8 text-muted-foreground hover:text-destructive"
            title="Видалити чернетку"
            aria-label="Видалити чернетку"
            disabled={busy}
            onClick={onDelete}
          >
            <Trash2 size={16} strokeWidth={1.5} />
          </Button>
        </>
      ) : (
        canRevert && (
          <Button
            size="icon"
            variant="ghost"
            className="size-8 text-muted-foreground"
            title="Повернути в чернетку й прибрати оцінки"
            aria-label="Повернути в чернетку"
            disabled={busy}
            onClick={onRevert}
          >
            <Undo2 size={16} strokeWidth={1.5} />
          </Button>
        )
      )}
    </div>
  )
}
