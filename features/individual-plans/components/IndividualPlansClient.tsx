'use client'

import { Fragment, useMemo, useState } from 'react'
import { Check, ChevronDown, ChevronRight, Loader2, Trash2, Users } from 'lucide-react'
import { toast } from 'sonner'

import { EmptyState } from '@/components/common/empty-state'
import { StatusMark } from '@/components/common/status-mark'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useGroups } from '@/features/groups/api'
import { DEFAULT_GROUP_FILTERS } from '@/features/groups/types'
import { compareGroups } from '@/lib/group-order'
import { cn } from '@/lib/utils'

import {
  useApproveIndividualPlan,
  useDeleteIndividualPlan,
  useGenerateForGroup,
  useIndividualPlansByGroup,
} from '../api'
import type { IndividualPlanDto, IndividualPlanDeviationType } from '../types'

const DEVIATION_LABELS: Record<IndividualPlanDeviationType, string> = {
  ELECTIVE_SELECTION: 'Вибір ВК',
  RETAKE: 'Перездача',
  EXTENDED_DEADLINE: 'Продовження терміну',
  TRANSFERRED_CREDIT: 'Перезарахування',
  EXEMPTED: 'Звільнення',
  ACCELERATED: 'Прискорене',
  ADDITIONAL_COMPONENT: 'Додатковий ОК',
}

const COLUMNS = 6
const SKELETON_ROWS = 6

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('uk-UA')
}

function pluralPlans(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'план'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'плани'
  return 'планів'
}

export function IndividualPlansClient() {
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [expandedPlanId, setExpandedPlanId] = useState<string | null>(null)

  const { data: groups = [], isLoading: groupsLoading } = useGroups(DEFAULT_GROUP_FILTERS)
  const { data: plans = [], isLoading: plansLoading } = useIndividualPlansByGroup(selectedGroupId)

  const generateMut = useGenerateForGroup()
  const approveMut = useApproveIndividualPlan()
  const deleteMut = useDeleteIndividualPlan()

  const sortedGroups = useMemo(() => [...groups].sort(compareGroups), [groups])
  const approvedCount = plans.filter((p) => p.approvedAt).length

  const handleGroupChange = (id: string) => {
    setSelectedGroupId(id)
    setExpandedPlanId(null)
  }

  const handleGenerate = () => {
    const assignmentId = plans[0]?.assignmentId
    if (!selectedGroupId || !assignmentId) {
      toast.error('Оберіть групу з призначеним навчальним планом')
      return
    }
    generateMut.mutate(
      { groupId: selectedGroupId, assignmentId },
      {
        onSuccess: (result) => {
          toast.success(`Створено ІНП: ${result.created}, пропущено наявних: ${result.skipped}`)
        },
      },
    )
  }

  const handleApprove = (plan: IndividualPlanDto) => {
    approveMut.mutate(plan.id, {
      onSuccess: () => toast.success(`ІНП затверджено: ${plan.student.personFIO}`),
    })
  }

  const handleDelete = (plan: IndividualPlanDto) => {
    deleteMut.mutate(plan.id, {
      onSuccess: () => toast.success(`ІНП видалено: ${plan.student.personFIO}`),
    })
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-medium tracking-tight">Індивідуальні навчальні плани</h1>
        <p className="text-sm text-muted-foreground">
          {!selectedGroupId || plansLoading ? (
            'Наказ 510, п. 5.12'
          ) : (
            <>
              <span className="tabular-nums">{plans.length}</span> {pluralPlans(plans.length)} ·
              затверджено <span className="tabular-nums">{approvedCount}</span>
            </>
          )}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {groupsLoading ? (
          <Skeleton className="h-8 w-64" />
        ) : (
          <Select value={selectedGroupId} onValueChange={handleGroupChange}>
            <SelectTrigger className="w-64 bg-background" aria-label="Академічна група">
              <SelectValue placeholder="Оберіть групу" />
            </SelectTrigger>
            <SelectContent>
              {sortedGroups.map((g) => (
                <SelectItem key={g.id} value={g.id}>
                  {g.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {selectedGroupId && (
          <Button
            variant="outline"
            onClick={handleGenerate}
            disabled={generateMut.isPending}
          >
            {generateMut.isPending ? (
              <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
            ) : (
              <Users size={16} strokeWidth={1.5} />
            )}
            Сформувати ІНП для групи
          </Button>
        )}
      </div>

      {!selectedGroupId ? (
        <div className="rounded-xl border border-dashed border-border">
          <EmptyState
            title="Оберіть групу"
            text="Тут з'являться індивідуальні плани здобувачів групи з відхиленнями від робочого плану"
          />
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40 hover:bg-muted/40">
                <TableHead className="w-12 text-right">№</TableHead>
                <TableHead>Здобувач</TableHead>
                <TableHead>Статус</TableHead>
                <TableHead className="hidden whitespace-nowrap text-right sm:table-cell">Відхилень</TableHead>
                <TableHead className="hidden whitespace-nowrap md:table-cell">Затверджено</TableHead>
                <TableHead className="w-24">
                  <span className="sr-only">Дії</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plansLoading &&
                Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell><Skeleton className="ml-auto h-4 w-4" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-48" /></TableCell>
                    <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                    <TableCell className="hidden sm:table-cell"><Skeleton className="ml-auto h-4 w-6" /></TableCell>
                    <TableCell className="hidden md:table-cell"><Skeleton className="h-4 w-20" /></TableCell>
                    <TableCell />
                  </TableRow>
                ))}

              {!plansLoading && plans.length === 0 && (
                <TableRow>
                  <TableCell colSpan={COLUMNS}>
                    <EmptyState
                      title="Планів для групи ще немає"
                      text="Натисніть «Сформувати ІНП для групи», щоб створити плани з робочого навчального плану"
                    />
                  </TableCell>
                </TableRow>
              )}

              {!plansLoading &&
                plans.map((plan, i) => {
                  const expandable = plan.items.length > 0
                  const expanded = expandable && expandedPlanId === plan.id
                  return (
                    <Fragment key={plan.id}>
                      <TableRow
                        className={cn(
                          expandable && 'cursor-pointer',
                          expanded && 'bg-muted/50 hover:bg-muted/50',
                        )}
                        aria-expanded={expandable ? expanded : undefined}
                        onClick={
                          expandable
                            ? () => setExpandedPlanId(expanded ? null : plan.id)
                            : undefined
                        }
                      >
                        <TableCell className="text-right text-sm tabular-nums text-muted-foreground">
                          {i + 1}
                        </TableCell>
                        <TableCell>
                          <span className="inline-flex items-center gap-2 font-medium">
                            {plan.student.personFIO}
                            {expandable &&
                              (expanded ? (
                                <ChevronDown size={16} strokeWidth={1.5} className="text-muted-foreground" />
                              ) : (
                                <ChevronRight size={16} strokeWidth={1.5} className="text-muted-foreground" />
                              ))}
                          </span>
                        </TableCell>
                        <TableCell>
                          <StatusMark tone={plan.approvedAt ? 'solid' : 'hollow'}>
                            {plan.approvedAt ? 'Затверджено' : 'Чернетка'}
                          </StatusMark>
                        </TableCell>
                        <TableCell className="hidden text-right text-sm tabular-nums sm:table-cell">
                          {plan.items.length}
                        </TableCell>
                        <TableCell className="hidden text-sm tabular-nums text-muted-foreground md:table-cell">
                          {plan.approvedAt ? formatDate(plan.approvedAt) : '—'}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            {!plan.approvedAt && (
                              <Button
                                size="icon"
                                variant="ghost"
                                className="size-8"
                                title="Затвердити"
                                aria-label="Затвердити"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleApprove(plan)
                                }}
                                disabled={approveMut.isPending}
                              >
                                <Check size={16} strokeWidth={1.5} />
                              </Button>
                            )}
                            <Button
                              size="icon"
                              variant="ghost"
                              className="size-8 text-muted-foreground hover:text-destructive"
                              title="Видалити"
                              aria-label="Видалити"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDelete(plan)
                              }}
                              disabled={deleteMut.isPending}
                            >
                              <Trash2 size={16} strokeWidth={1.5} />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {expanded && <PlanItemsRow plan={plan} />}
                    </Fragment>
                  )
                })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  )
}

function PlanItemsRow({ plan }: { plan: IndividualPlanDto }) {
  return (
    <TableRow className="hover:bg-transparent">
      <TableCell colSpan={COLUMNS} className="bg-muted/30 p-4">
        <div className="overflow-hidden rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead>Компонент</TableHead>
                <TableHead className="w-20 text-right">Семестр</TableHead>
                <TableHead className="w-20 text-right">ЄКТС</TableHead>
                <TableHead className="hidden sm:table-cell">Відхилення</TableHead>
                <TableHead className="hidden md:table-cell">Примітка</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {plan.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="text-sm">
                    {item.component.code && (
                      <span className="mr-2 font-mono text-xs text-muted-foreground">
                        {item.component.code}
                      </span>
                    )}
                    {item.component.name}
                  </TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{item.semesterNumber}</TableCell>
                  <TableCell className="text-right text-sm tabular-nums">{item.component.totalEcts}</TableCell>
                  <TableCell className="hidden whitespace-nowrap text-sm sm:table-cell">
                    {DEVIATION_LABELS[item.deviationType]}
                  </TableCell>
                  <TableCell className="hidden text-sm text-muted-foreground md:table-cell">
                    {item.notes ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </TableCell>
    </TableRow>
  )
}
