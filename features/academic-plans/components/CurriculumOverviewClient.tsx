'use client'

import { useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, CalendarDays, GitBranch, Layers, Plus, Trash2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useUser } from '@/store/auth.store'

import { useCurriculum, useCurriculumVersions, useDeleteCurriculum } from '../api'
import {
  ADMISSION_BASIS_LABELS,
  EDUCATION_FORM_LABELS,
  formatDate,
  formatDuration,
  getLatestActiveVersion,
  type CurriculumVersionSummaryDto,
} from '../types'
import { CreateVersionDialog } from './create-version-dialog'

const MANAGER_ROLES = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']

function pluralUk(n: number, forms: [string, string, string]): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return forms[0]
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return forms[1]
  return forms[2]
}

type MarkTone = 'solid' | 'accent' | 'hollow'

function Mark({ tone, children }: { tone: MarkTone; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-sm text-muted-foreground">
      <span
        aria-hidden
        className={cn(
          'size-2 rounded-full',
          tone === 'solid' && 'bg-foreground/70',
          tone === 'accent' && 'bg-primary',
          tone === 'hollow' && 'border border-muted-foreground/50',
        )}
      />
      {children}
    </span>
  )
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm tabular-nums">{children}</dd>
    </div>
  )
}

function VersionRow({
  version,
  curriculumId,
  isLatest,
}: {
  version: CurriculumVersionSummaryDto
  curriculumId: string
  isLatest: boolean
}) {
  const base = `/academic-plans/${curriculumId}/versions/${version.id}`
  const isDraft = !version.isPublished
  const isDeprecated = version.isPublished && !!version.deprecatedAt

  const approval = [
    version.approvalDate ? `затверджено ${formatDate(version.approvalDate)}` : null,
    version.approvalOrderNumber ? `наказ № ${version.approvalOrderNumber}` : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <div className="flex flex-col gap-3 border-b border-border/60 px-4 py-4 last:border-0 sm:flex-row sm:items-center sm:px-6">
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-4 gap-y-1">
        <span className="w-8 font-mono text-sm">v{version.versionNumber}</span>
        {isDraft ? (
          <Mark tone="accent">Чернетка</Mark>
        ) : isLatest ? (
          <Mark tone="solid">Актуальна</Mark>
        ) : isDeprecated ? (
          <Mark tone="hollow">Застаріла</Mark>
        ) : (
          <Mark tone="hollow">Опублікована</Mark>
        )}
        {approval && (
          <span className="text-sm tabular-nums text-muted-foreground">{approval}</span>
        )}
      </div>

      <nav aria-label={`Розділи версії ${version.versionNumber}`} className="flex shrink-0 items-center gap-1">
        <Button variant="ghost" size="sm" asChild>
          <Link href={`${base}/structure`}>
            <Layers size={16} strokeWidth={1.5} />
            Структура
          </Link>
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <Link href={`${base}/groups`}>
            <GitBranch size={16} strokeWidth={1.5} />
            Групи
          </Link>
        </Button>
        <Button variant="ghost" size="sm" asChild>
          <Link href={`${base}/working`}>
            <CalendarDays size={16} strokeWidth={1.5} />
            РНП
          </Link>
        </Button>
      </nav>
    </div>
  )
}

export function CurriculumOverviewClient() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const user = useUser()
  const canManage = !!user && MANAGER_ROLES.includes(user.role)

  const [createVersionOpen, setCreateVersionOpen] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  const { data: curriculum, isLoading } = useCurriculum(id)
  const { data: versions = [], isLoading: versionsLoading } = useCurriculumVersions(id)
  const deleteCurriculum = useDeleteCurriculum()

  const latestVersion = getLatestActiveVersion(versions)
  const draftCount = versions.filter((v) => !v.isPublished).length
  const sortedVersions = [...versions].sort((a, b) => b.versionNumber - a.versionNumber)

  const versionsSummary =
    versions.length === 0
      ? 'Версій ще немає'
      : [
          `${versions.length} ${pluralUk(versions.length, ['версія', 'версії', 'версій'])}`,
          draftCount > 0
            ? `${draftCount} ${pluralUk(draftCount, ['чернетка', 'чернетки', 'чернеток'])}`
            : null,
        ]
          .filter(Boolean)
          .join(' · ')

  return (
    <div className="flex flex-col">
      <div className="px-4 pt-4 sm:px-6">
        <Link
          href="/academic-plans"
          className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft size={16} strokeWidth={1.5} />
          Навчальні плани
        </Link>
      </div>

      {/* Header */}
      <header className="border-b border-border px-4 pb-6 pt-4 sm:px-6">
        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-8 w-80" />
            <Skeleton className="h-4 w-64" />
            <Skeleton className="mt-6 h-10 w-full max-w-2xl" />
          </div>
        ) : curriculum ? (
          <>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-6">
              <div className="min-w-0 space-y-1">
                <h1 className="text-2xl font-medium tracking-tight">{curriculum.program.name}</h1>
                <p className="text-sm text-muted-foreground">
                  <span className="font-mono">{curriculum.program.specialty.code}</span>
                  {' · '}
                  {curriculum.program.specialty.name}
                  {' · '}
                  {curriculum.program.qualificationName}
                </p>
              </div>
              <div className="shrink-0 pt-1">
                {curriculum.isActive ? (
                  <Mark tone="solid">Активний</Mark>
                ) : (
                  <Mark tone="hollow">Архівний</Mark>
                )}
              </div>
            </div>

            <dl className="mt-6 grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:flex-wrap">
              <Fact label="Форма навчання">{EDUCATION_FORM_LABELS[curriculum.educationForm]}</Fact>
              <Fact label="Підстава вступу">{ADMISSION_BASIS_LABELS[curriculum.admissionBasis]}</Fact>
              <Fact label="Рік вступу">{curriculum.entryYear}</Fact>
              <Fact label="Тривалість">{formatDuration(curriculum.studyDurationMonths)}</Fact>
              <Fact label="Обсяг">{Number(curriculum.totalEcts)} ЄКТС</Fact>
              <Fact label="Прив’язано груп">{curriculum._count?.groupAssignments ?? 0}</Fact>
            </dl>
          </>
        ) : (
          <p className="text-sm text-muted-foreground">Навчальний план не знайдено</p>
        )}
      </header>

      {/* Versions */}
      <section aria-labelledby="versions-heading" className="flex flex-1 flex-col">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border px-4 py-4 sm:px-6">
          <div className="space-y-1">
            <h2 id="versions-heading" className="text-base font-medium">
              Версії плану
            </h2>
            {!versionsLoading && (
              <p className="text-sm tabular-nums text-muted-foreground">{versionsSummary}</p>
            )}
          </div>
          <div className="flex items-center gap-2">
            {canManage && !versionsLoading && versions.length === 0 && (
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                disabled={deleteCurriculum.isPending}
                onClick={() => setDeleteConfirm(true)}
              >
                <Trash2 size={16} strokeWidth={1.5} />
                Видалити план
              </Button>
            )}
            {canManage && (
              <Button size="sm" onClick={() => setCreateVersionOpen(true)}>
                <Plus size={16} strokeWidth={1.5} />
                Нова версія
              </Button>
            )}
          </div>
        </div>

        {versionsLoading && (
          <div className="space-y-2 px-4 py-4 sm:px-6">
            {Array.from({ length: 3 }).map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        )}

        {!versionsLoading && versions.length === 0 && (
          <div className="flex flex-col items-center justify-center gap-4 px-4 py-16 text-center">
            <div className="space-y-1">
              <p className="text-base font-medium">Версій ще немає</p>
              <p className="text-sm text-muted-foreground">Створіть першу версію навчального плану</p>
            </div>
            {canManage && (
              <Button size="sm" onClick={() => setCreateVersionOpen(true)}>
                <Plus size={16} strokeWidth={1.5} />
                Створити версію
              </Button>
            )}
          </div>
        )}

        {!versionsLoading &&
          sortedVersions.map((version) => (
            <VersionRow
              key={version.id}
              version={version}
              curriculumId={id}
              isLatest={latestVersion?.id === version.id}
            />
          ))}
      </section>

      {canManage && (
        <CreateVersionDialog
          open={createVersionOpen}
          onClose={() => setCreateVersionOpen(false)}
          curriculumId={id}
        />
      )}

      <Dialog open={deleteConfirm} onOpenChange={setDeleteConfirm}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Видалити навчальний план?</DialogTitle>
            <DialogDescription>
              {curriculum && (
                <>
                  Навчальний план{' '}
                  <span className="text-foreground">{curriculum.program.name}</span> (
                  {curriculum.entryYear}) буде безповоротно видалено. Видалення можливе лише
                  якщо план не має жодної версії. Цю дію неможливо скасувати.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteConfirm(false)}>
              Скасувати
            </Button>
            <Button
              variant="destructive"
              disabled={deleteCurriculum.isPending}
              onClick={() => {
                deleteCurriculum.mutate(id, {
                  onSuccess: () => {
                    setDeleteConfirm(false)
                    router.push('/academic-plans')
                  },
                })
              }}
            >
              {deleteCurriculum.isPending ? 'Видалення…' : 'Видалити назавжди'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
