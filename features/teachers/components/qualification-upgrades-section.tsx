'use client'

import { useState } from 'react'
import { Pencil, Plus, Send, Trash2 } from 'lucide-react'

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import {
  useDeleteQualificationUpgrade,
  usePushQualificationUpgradeToEdbo,
  useQualificationUpgrades,
} from '../api'
import { formatQualificationUpgrade, type QualificationUpgradeDto } from '../types'
import { QualificationUpgradeDialog } from './qualification-upgrade-dialog'

interface QualificationUpgradesSectionProps {
  teacherId: string | null
  /** Сирий текст з ЄДЕБО — показуємо, якщо парсер не дав жодного запису */
  coursesInfo: string | null
  /** Вносити, змінювати й передавати в ЄДЕБО — лише адміністратор */
  canEdit: boolean
}

function SourceBadge({ upgrade }: { upgrade: QualificationUpgradeDto }) {
  if (upgrade.source === 'EDEBO_PARSED') return <Badge variant="secondary">ЄДЕБО</Badge>
  if (upgrade.edboPushedAt) return <Badge variant="success">Передано в ЄДЕБО</Badge>
  return <Badge variant="warning">Лише в системі</Badge>
}

export function QualificationUpgradesSection({ teacherId, coursesInfo, canEdit }: QualificationUpgradesSectionProps) {
  const { data: upgrades, isLoading } = useQualificationUpgrades(teacherId)
  const deleteMut = useDeleteQualificationUpgrade()
  const pushMut = usePushQualificationUpgradeToEdbo()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<QualificationUpgradeDto | null>(null)
  const [pushing, setPushing] = useState<QualificationUpgradeDto | null>(null)
  const [deleting, setDeleting] = useState<QualificationUpgradeDto | null>(null)

  if (!teacherId) return null

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
          Підвищення кваліфікації
        </h3>
        {canEdit && (
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs gap-1"
            onClick={() => {
              setEditing(null)
              setDialogOpen(true)
            }}
          >
            <Plus className="w-3.5 h-3.5" />
            Додати
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-14 w-full" />
        </div>
      ) : upgrades && upgrades.length > 0 ? (
        <div className="space-y-2">
          {upgrades.map((u) => {
            const editable = canEdit && u.source === 'MANUAL' && !u.edboPushedAt
            return (
              <div key={u.id} className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm space-y-1.5">
                <p className="leading-snug">{formatQualificationUpgrade(u)}</p>
                {canEdit && (
                  <div className="flex items-center justify-between gap-2">
                    <SourceBadge upgrade={u} />
                    {editable && (
                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-7 text-xs gap-1"
                          onClick={() => setPushing(u)}
                          disabled={pushMut.isPending}
                        >
                          <Send className="w-3 h-3" />
                          Передати в ЄДЕБО
                        </Button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditing(u)
                            setDialogOpen(true)
                          }}
                          className="p-1 rounded hover:bg-muted text-muted-foreground"
                          title="Редагувати"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleting(u)}
                          className="p-1 rounded hover:bg-muted text-destructive"
                          title="Видалити"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      ) : coursesInfo ? (
        <p className="text-sm text-muted-foreground whitespace-pre-wrap">{coursesInfo}</p>
      ) : (
        <p className="text-sm text-muted-foreground">Відомостей немає</p>
      )}

      {canEdit && (
        <>
          <QualificationUpgradeDialog
            open={dialogOpen}
            onClose={() => setDialogOpen(false)}
            teacherId={teacherId}
            upgrade={editing}
          />

          <AlertDialog open={!!pushing} onOpenChange={(o) => !o && setPushing(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Передати запис у ЄДЕБО?</AlertDialogTitle>
                <AlertDialogDescription>
                  Рядок буде дописано у «Відомості про підвищення кваліфікації» картки працівника в ЄДЕБО. Після
                  цього змінити чи видалити запис можна буде лише в ЄДЕБО.
                </AlertDialogDescription>
              </AlertDialogHeader>
              {pushing && (
                <p className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm leading-snug">
                  {formatQualificationUpgrade(pushing)}
                </p>
              )}
              <AlertDialogFooter>
                <AlertDialogCancel>Скасувати</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    if (pushing) pushMut.mutate({ teacherId, id: pushing.id })
                    setPushing(null)
                  }}
                >
                  Передати
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={!!deleting} onOpenChange={(o) => !o && setDeleting(null)}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Видалити запис?</AlertDialogTitle>
                <AlertDialogDescription>{deleting ? formatQualificationUpgrade(deleting) : null}</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Скасувати</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    if (deleting) deleteMut.mutate({ teacherId, id: deleting.id })
                    setDeleting(null)
                  }}
                >
                  Видалити
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </div>
  )
}
