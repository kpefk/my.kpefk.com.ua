'use client'

import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

import { useUpdateParentInfo } from '../api'
import type { GroupStudentDto } from '../types'
import type { AttendancePeriod } from './attendance-ui'
import { ParentInfoForm } from './ParentInfoForm'
import { StudentAttendanceTab } from './StudentAttendanceTab'

export type StudentPanelTab = 'personal' | 'attendance' | 'parents' | 'notes'

function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-sm">{value ?? <span className="text-muted-foreground">Не заповнено</span>}</p>
    </div>
  )
}

interface StudentDetailPanelProps {
  student: GroupStudentDto | null
  groupId: string
  open: boolean
  onClose: () => void
  /** Вкладка, з якої відкривається картка. */
  initialTab?: StudentPanelTab
  /** Період статистики відвідуваності: місяць або (null) увесь н. р. */
  period: AttendancePeriod
}

export function StudentDetailPanel({
  student,
  groupId,
  open,
  onClose,
  initialTab = 'personal',
  period,
}: StudentDetailPanelProps) {
  const update = useUpdateParentInfo(groupId, student?.id ?? '')

  if (!student) return null

  const birthday = student.birthday
    ? new Date(student.birthday).toLocaleDateString('uk-UA')
    : null

  return (
    <Sheet open={open} onOpenChange={(v) => !v && onClose()}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:w-[540px] sm:max-w-[540px]"
      >
        <SheetHeader className="border-b px-6 pb-4 pt-6">
          <SheetTitle className="text-lg font-medium">{student.fullName}</SheetTitle>
          <p className="text-sm text-muted-foreground">
            {[student.groupName, student.courseName].filter(Boolean).join(' · ') || '—'}
          </p>
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          <Tabs key={`${student.id}-${initialTab}`} defaultValue={initialTab}>
            <TabsList className="mb-5 w-full">
              <TabsTrigger value="personal" className="flex-1">Особисті дані</TabsTrigger>
              <TabsTrigger value="attendance" className="flex-1">Відвідуваність</TabsTrigger>
              <TabsTrigger value="parents" className="flex-1">Батьки</TabsTrigger>
              <TabsTrigger value="notes" className="flex-1">Нотатки</TabsTrigger>
            </TabsList>

            <TabsContent value="personal" className="grid grid-cols-2 gap-x-4 gap-y-5">
              <InfoRow label="Дата народження" value={birthday} />
              <InfoRow label="Форма навчання" value={student.educationFormName} />
              <InfoRow label="Фінансування" value={student.personEducationPaymentTypeName} />
              <div className="col-span-2">
                <InfoRow label="Корпоративна пошта" value={student.email} />
              </div>
            </TabsContent>

            <TabsContent value="attendance">
              <StudentAttendanceTab
                groupId={groupId}
                studentId={student.id}
                period={period}
                enabled={open}
              />
            </TabsContent>

            <TabsContent value="parents">
              <ParentInfoForm
                initial={student.parentInfo}
                onSave={(data) => update.mutate(data)}
                isSaving={update.isPending}
              />
            </TabsContent>

            <TabsContent value="notes">
              <ParentInfoForm
                initial={student.parentInfo}
                onSave={(data) => update.mutate(data)}
                isSaving={update.isPending}
                notesOnly
              />
            </TabsContent>
          </Tabs>
        </div>
      </SheetContent>
    </Sheet>
  )
}
