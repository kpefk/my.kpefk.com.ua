'use client'

import { TriangleAlert } from 'lucide-react'

import { Badge } from '@/components/ui/badge'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

import type { LoadComponentDto, MyLoadPlanDto, MyTeacherLoadDto, TotalHoursDto } from '../types'

type HoursKey = Exclude<keyof TotalHoursDto, 'subtotal'>

/** Види навантаження в порядку, як у тарифікації. СПРС і консультації РНП — не навантаження. */
const HOURS_LABELS: { key: HoursKey; short: string; full: string }[] = [
  { key: 'lecture', short: 'Лекц.', full: 'Лекції' },
  { key: 'practicalLab', short: 'Практ./Лаб.', full: 'Практичні та лабораторні' },
  { key: 'seminar', short: 'Семін.', full: 'Семінари' },
  { key: 'controlAndExam', short: 'Зал./Екз.', full: 'Заліки, екзамени, консультації перед контролем, контрольні' },
  { key: 'practiceSupervision', short: 'Практика', full: 'Керівництво практикою' },
  { key: 'courseWorkSupervision', short: 'Курсові', full: 'Керівництво курсовими роботами' },
  { key: 'courseWorkDefense', short: 'Перев. КР', full: 'Перевірка курсових робіт' },
  { key: 'diplomaCommittee', short: 'Комісія', full: 'Комісія захисту / атестації' },
  { key: 'normControl', short: 'Нормоконтр.', full: 'Нормоконтроль дипломних робіт' },
]

function fmt(v: number): string {
  const r = Math.round(v * 100) / 100
  return Number.isInteger(r) ? String(r) : r.toFixed(2).replace(/0$/, '')
}

function sumComponents(components: LoadComponentDto[], key: HoursKey | 'subtotal'): number {
  return components.reduce((s, c) => s + c.totalHours[key], 0)
}

export function MyTeacherLoadDetailsSheet({
  data,
  open,
  onOpenChange,
}: {
  data: MyTeacherLoadDto
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const allComponents = data.plans.flatMap((p) => p.components)
  const byKind = HOURS_LABELS.map((h) => ({ ...h, hours: sumComponents(allComponents, h.key) })).filter(
    (h) => h.hours > 0,
  )
  const classroomTotal = sumComponents(allComponents, 'subtotal')
  // Решта суми — керівництво/рецензування дипломних робіт (рахується окремо від занять).
  const diplomaTotal = Math.max(0, data.totalTeachingHours - classroomTotal)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:w-[640px] sm:max-w-[640px]"
      >
        <SheetHeader className="border-b border-border">
          <SheetTitle>Моє навантаження · {data.academicYear}</SheetTitle>
          <SheetDescription>
            Години за видами роботи та освітніми компонентами в кожному робочому плані.
          </SheetDescription>
          <div className="mt-2 flex items-center gap-2">
            <span
              className={cn('text-2xl font-bold tabular-nums', data.teachingHoursExceeded && 'text-destructive')}
            >
              {fmt(data.totalTeachingHours)}
            </span>
            <span className="text-sm text-muted-foreground">/ {data.teachingHoursLimit} год</span>
            {data.teachingHoursExceeded && (
              <Badge variant="destructive" className="ml-auto gap-1">
                <TriangleAlert className="h-3 w-3" /> Перевищення
              </Badge>
            )}
          </div>
        </SheetHeader>

        <div className="flex flex-col gap-6 p-4">
          {/* ── За видами роботи ── */}
          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">За видами роботи</h3>
            <ul className="divide-y divide-border rounded-md border border-border">
              {byKind.map((h) => (
                <li key={h.key} className="flex items-center justify-between gap-3 px-3 py-1.5 text-sm">
                  <span className="text-muted-foreground">{h.full}</span>
                  <span className="font-medium tabular-nums">{fmt(h.hours)}</span>
                </li>
              ))}
              {diplomaTotal > 0 && (
                <li className="flex items-center justify-between gap-3 px-3 py-1.5 text-sm">
                  <span className="text-muted-foreground">Керівництво та рецензування дипломних робіт</span>
                  <span className="font-medium tabular-nums">{fmt(diplomaTotal)}</span>
                </li>
              )}
              <li className="flex items-center justify-between gap-3 bg-muted/30 px-3 py-1.5 text-sm font-semibold">
                <span>Разом</span>
                <span className="tabular-nums">{fmt(data.totalTeachingHours)}</span>
              </li>
            </ul>
          </section>

          {/* ── Дипломи ── */}
          {(data.diplomaQuota !== null || data.diplomaReviewHours > 0) && (
            <section className="flex flex-col gap-1 rounded-md border border-border bg-muted/30 px-3 py-2 text-xs">
              <span className="font-medium text-foreground">Дипломні роботи</span>
              {data.diplomaQuota !== null && (
                <span className="text-muted-foreground">
                  Квота керівництва: {data.diplomaQuota} робіт · факт {fmt(data.diplomaHoursActual)} / план{' '}
                  {fmt(data.diplomaHoursPlanned)} год
                </span>
              )}
              {data.diplomaReviewHours > 0 && (
                <span className="text-muted-foreground">Рецензування: {fmt(data.diplomaReviewHours)} год</span>
              )}
            </section>
          )}

          {/* ── По планах ── */}
          {data.plans.map((plan) => (
            <PlanSection key={plan.workingCurriculumId} plan={plan} />
          ))}
        </div>
      </SheetContent>
    </Sheet>
  )
}

function PlanSection({ plan }: { plan: MyLoadPlanDto }) {
  const classroom = sumComponents(plan.components, 'subtotal')
  const diplomaInPlan = Math.max(0, plan.totalTeachingHours - classroom)

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="min-w-0 text-sm font-semibold">{plan.label}</h3>
        <span className="shrink-0 text-sm font-medium tabular-nums">{fmt(plan.totalTeachingHours)} год</span>
      </div>
      <ul className="divide-y divide-border rounded-md border border-border">
        {plan.components.map((c, i) => (
          <li key={`${c.componentCode ?? c.componentName}-${c.semesterNumber}-${i}`} className="px-3 py-2">
            <div className="flex items-start justify-between gap-3 text-sm">
              <span className="min-w-0">
                {c.componentCode !== null && (
                  <span className="mr-1.5 font-mono text-xs text-muted-foreground">{c.componentCode}</span>
                )}
                {c.componentName}
                <span className="ml-1.5 text-xs text-muted-foreground">· {c.semesterNumber} сем.</span>
              </span>
              <span className="shrink-0 font-medium tabular-nums">{fmt(c.totalHours.subtotal)}</span>
            </div>
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
              {HOURS_LABELS.filter((h) => c.totalHours[h.key] > 0).map((h) => (
                <span key={h.key} title={h.full}>
                  {h.short} <span className="tabular-nums text-foreground/80">{fmt(c.totalHours[h.key])}</span>
                </span>
              ))}
            </div>
          </li>
        ))}
        {diplomaInPlan > 0 && (
          <li className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span className="text-muted-foreground">Керівництво дипломними роботами (призначені студенти)</span>
            <span className="font-medium tabular-nums">{fmt(diplomaInPlan)}</span>
          </li>
        )}
      </ul>
    </section>
  )
}
