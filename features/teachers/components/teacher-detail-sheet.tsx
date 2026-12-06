'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Pencil, Plus, Trash2 } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { useUser } from '@/store/auth.store'

import { useDeleteAttestation, useQualificationUpgrades, useTeacherAttestations } from '../api'
import {
  ATTESTATION_TYPE_LABELS,
  formatDate,
  formatStage,
  getFullName,
  type TeacherAttestationDto,
  type TeacherDto,
  teacherProfileHref,
} from '../types'
import { AttestationDialog } from './attestation-dialog'

const MANAGE_ROLES = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']

// ── Reusable primitives ───────────────────────────────────────────

function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
        {title}
      </h3>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</div>
    </div>
  )
}

function InfoField({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm font-medium break-words">{value ?? '—'}</p>
    </div>
  )
}

// ── Sheet component ───────────────────────────────────────────────

interface TeacherDetailSheetProps {
  teacher: TeacherDto | null
  open: boolean
  onClose: () => void
}

export function TeacherDetailSheet({ teacher, open, onClose }: TeacherDetailSheetProps) {
  const user = useUser()
  const canManage = !!user && MANAGE_ROLES.includes(user.role)

  const { data: upgrades, isLoading: upgradesLoading } = useQualificationUpgrades(
    open ? (teacher?.id ?? null) : null,
  )
  // Атестації видно лише керівництву (контролер обмежений — інакше 403).
  const { data: attestations } = useTeacherAttestations(
    open && canManage ? (teacher?.id ?? null) : null,
  )
  const deleteAtt = useDeleteAttestation()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editing, setEditing] = useState<TeacherAttestationDto | null>(null)

  if (!teacher) return null

  const fullName = getFullName(teacher)

  const stageLabel =
    teacher.stage != null
      ? [formatStage(teacher.stage), teacher.stageTypeName].filter(Boolean).join(' — ')
      : null

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="w-full sm:w-[560px] sm:max-w-[560px] overflow-y-auto flex flex-col gap-0 p-0"
      >
        {/* Header */}
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <SheetTitle className="text-lg leading-snug">{fullName}</SheetTitle>
              <SheetDescription className="mt-0.5">
                {teacher.positionName ?? 'Посада не вказана'}
              </SheetDescription>
            </div>
            <Badge variant={teacher.isActive ? 'success' : 'destructive'} className="shrink-0">
              {teacher.isActive ? 'Працює' : 'Звільнений'}
            </Badge>
          </div>
          {/* Профіль є лише у викладацької картки (slug); адміністративна — без нього. */}
          {teacher.slug && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link href={teacherProfileHref(teacher)}>
                  Профіль викладача
                  <ArrowUpRight size={14} />
                </Link>
              </Button>
              {/* Публічна сторінка — лише перегляд; редагування — у кабінеті. */}
              {canManage && (
                <Button variant="outline" size="sm" asChild>
                  <Link href={`/teachers/${teacher.id}/edit`}>
                    <Pencil size={14} />
                    Редагувати профіль
                  </Link>
                </Button>
              )}
            </div>
          )}
        </SheetHeader>

        {/* Body */}
        <div className="flex-1 px-6 py-5 space-y-6 overflow-y-auto">

          <InfoSection title="Персональні дані">
            <InfoField label="Дата народження" value={formatDate(teacher.birthday)} />
            <InfoField label="Стать" value={teacher.personSexName} />
            <InfoField label="Громадянство" value={teacher.countryName} />
            <InfoField label="ЄДЕБО ID" value={teacher.staffId} />
          </InfoSection>

          <InfoSection title="Місце роботи">
            <InfoField label="Факультет" value={teacher.universityFacultyFullName} />
            <InfoField label="Кафедра" value={teacher.universityFacultyChairFullName} />
            <InfoField label="Посада" value={teacher.positionName} />
            <InfoField label="Трудовий статус" value={teacher.positionPluralityName} />
            <InfoField label="Місце основної роботи" value={teacher.positionPlace} />
          </InfoSection>

          <InfoSection title="Кваліфікація">
            <InfoField label="Кваліфікаційна категорія" value={teacher.skillName} />
            <InfoField label="Педагогічні звання" value={teacher.dignityNames} />
            <InfoField label="Професія" value={teacher.profession} />
            <InfoField label="Розряд" value={teacher.rang} />
          </InfoSection>

          <InfoSection title="Стаж">
            <InfoField label="Стаж" value={stageLabel} />
            <InfoField label="Дата початку" value={formatDate(teacher.startDate)} />
            <InfoField label="Дата прийому" value={formatDate(teacher.dateRecruit)} />
            {teacher.dateFire && (
              <InfoField label="Дата звільнення" value={formatDate(teacher.dateFire)} />
            )}
          </InfoSection>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
              Підвищення кваліфікації
            </h3>
            {upgradesLoading ? (
              <div className="space-y-2">
                <Skeleton className="h-14 w-full" />
                <Skeleton className="h-14 w-full" />
              </div>
            ) : upgrades && upgrades.length > 0 ? (
              <div className="space-y-2">
                {upgrades.map((u) => (
                  <div
                    key={u.id}
                    className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm space-y-0.5"
                  >
                    <p className="font-medium leading-snug">{u.courseName}</p>
                    {u.organizationName && (
                      <p className="text-muted-foreground text-xs">{u.organizationName}</p>
                    )}
                    <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-1">
                      <span>{formatDate(u.endDate)}</span>
                      <span>{u.hours} год</span>
                      {u.certificateNumber && <span>№ {u.certificateNumber}</span>}
                    </div>
                  </div>
                ))}
              </div>
            ) : teacher.coursesInfo ? (
              <p className="text-sm text-muted-foreground whitespace-pre-wrap">{teacher.coursesInfo}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Відомостей немає</p>
            )}
          </div>

          {canManage && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                  Атестація
                </h3>
                <Button
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1"
                  onClick={() => { setEditing(null); setDialogOpen(true) }}
                >
                  <Plus className="w-3.5 h-3.5" />
                  Додати
                </Button>
              </div>
              {attestations && attestations.length > 0 ? (
                <div className="space-y-2">
                  {attestations.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-md border border-border bg-muted/30 px-3 py-2 text-sm space-y-0.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-medium leading-snug">{a.resultCategory}</p>
                        <div className="flex shrink-0 gap-0.5">
                          <button
                            type="button"
                            onClick={() => { setEditing(a); setDialogOpen(true) }}
                            className="p-1 rounded hover:bg-muted text-muted-foreground"
                            title="Редагувати"
                          >
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteAtt.mutate({ teacherId: teacher.id, id: a.id })}
                            className="p-1 rounded hover:bg-muted text-destructive"
                            title="Видалити"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      {a.resultTitle && (
                        <p className="text-muted-foreground text-xs">{a.resultTitle}</p>
                      )}
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground mt-1">
                        <span>{formatDate(a.attestationDate)}</span>
                        <span>{ATTESTATION_TYPE_LABELS[a.type]}</span>
                        {!a.correspondsToPosition && (
                          <span className="text-warning">не відповідає посаді</span>
                        )}
                        <span>наступна: {formatDate(a.nextAttestationDate)}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Записів атестації немає</p>
              )}
            </div>
          )}

          <InfoSection title="Службові дані">
            <InfoField
              label="Остання зміна в ЄДЕБО"
              value={formatDate(teacher.modifyDate)}
            />
            <InfoField
              label="Додано до системи"
              value={formatDate(teacher.createdAt)}
            />
            <div className="col-span-2">
              <p className="text-xs text-muted-foreground">Акаунт в системі</p>
              {teacher.userId ? (
                <p className="text-sm font-medium text-success">
                  Підключено
                </p>
              ) : (
                <p className="text-sm font-medium text-muted-foreground">Відсутній</p>
              )}
            </div>
          </InfoSection>

        </div>

        {/* Footer */}
        <SheetFooter className="px-6 py-4 border-t border-border">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Закрити
          </Button>
        </SheetFooter>
      </SheetContent>

      {canManage && (
        <AttestationDialog
          open={dialogOpen}
          onClose={() => setDialogOpen(false)}
          teacherId={teacher.id}
          attestation={editing}
        />
      )}
    </Sheet>
  )
}
