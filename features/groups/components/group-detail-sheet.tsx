'use client'

import { UserPen, UserPlus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'

import { formatDate, getGroupCuratorName, isGroupArchived, type GroupDto } from '../types'

function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-sm font-medium text-foreground">{title}</h3>
      <div className="grid grid-cols-2 gap-x-4 gap-y-3">{children}</div>
    </section>
  )
}

function InfoField({ label, value, span }: { label: string; value: React.ReactNode; span?: boolean }) {
  return (
    <div className={span ? 'col-span-2 min-w-0' : 'min-w-0'}>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-0.5 break-words text-sm">{value ?? '—'}</p>
    </div>
  )
}

interface GroupDetailSheetProps {
  group: GroupDto | null
  open: boolean
  onClose: () => void
  onAssignCurator: () => void
}

export function GroupDetailSheet({ group, open, onClose, onAssignCurator }: GroupDetailSheetProps) {
  if (!group) return null

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="flex flex-col gap-0 overflow-y-auto p-0 data-[side=right]:w-full data-[side=right]:sm:max-w-xl"
      >
        <SheetHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="min-w-0">
            <SheetTitle className="text-lg font-medium leading-snug">{group.name}</SheetTitle>
            <SheetDescription className="mt-1">
              {[
                group.course ? `${group.course} курс` : null,
                group.educationFormName,
                isGroupArchived(group) ? 'архів' : null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Академічна група'}
            </SheetDescription>
          </div>
        </SheetHeader>

        <div className="flex-1 space-y-8 overflow-y-auto px-6 py-6">
          <InfoSection title="Загальна інформація">
            <InfoField label="Назва групи" value={group.name} />
            <InfoField label="Курс" value={group.course} />
            <InfoField label="Форма навчання" value={group.educationFormName} />
            <InfoField label="Кваліфікація" value={group.qualificationGroupName} />
            <InfoField label="Спеціальність" value={group.fullSpecialityName} span />
            <InfoField label="Освітня програма" value={group.studyProgramName} span />
            <InfoField label="Відділення" value={group.facultyName} span />
          </InfoSection>

          <section className="space-y-3">
            <h3 className="text-sm font-medium text-foreground">Куратор</h3>
            {group.curator ? (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">
                    {getGroupCuratorName(group.curator)}
                  </p>
                  {group.curator.positionName && (
                    <p className="text-xs text-muted-foreground mt-0.5 truncate">
                      {group.curator.positionName}
                    </p>
                  )}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={onAssignCurator}
                >
                  <UserPen size={16} strokeWidth={1.5} />
                  Змінити
                </Button>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-border p-3">
                <p className="text-sm text-muted-foreground">Куратора не призначено</p>
                <Button
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                  onClick={onAssignCurator}
                >
                  <UserPlus size={16} strokeWidth={1.5} />
                  Призначити
                </Button>
              </div>
            )}
          </section>

          <InfoSection title="Студенти">
            <InfoField
              label="Кількість студентів"
              value={<span className="tabular-nums">{group.studentsCount ?? '—'}</span>}
            />
            <p className="col-span-2 text-xs text-muted-foreground">
              Список студентів — на сторінці «Студенти»
            </p>
          </InfoSection>

          <InfoSection title="Службові дані">
            <InfoField label="Остання синхронізація" value={formatDate(group.modifyDate)} />
            <InfoField label="Додано" value={formatDate(group.createdAt)} />
          </InfoSection>
        </div>

        <SheetFooter className="px-6 py-4 border-t border-border">
          <Button variant="outline" onClick={onClose} className="w-full sm:w-auto">
            Закрити
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
