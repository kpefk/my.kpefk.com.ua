'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FileUp, Plus } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { AcademicPlansFilters } from '@/features/academic-plans/components/academic-plans-filters'
import { AcademicPlansTable } from '@/features/academic-plans/components/academic-plans-table'
import { CreateCurriculumDialog } from '@/features/academic-plans/components/create-curriculum-dialog'
import { useCurricula } from '@/features/academic-plans/api'
import { DEFAULT_CURRICULUM_FILTERS, type CurriculumFilters } from '@/features/academic-plans/types'
import { useUser } from '@/store/auth.store'

const MANAGER_ROLES = ['HEAD_OF_DEPARTMENT', 'DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']
const IMPORT_ROLES = ['DEPUTY_DIRECTOR', 'DIRECTOR', 'ADMINISTRATOR']

function pluralPlans(n: number): string {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return 'план'
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'плани'
  return 'планів'
}

export function AcademicPlansClient() {
  const user = useUser()
  const canManage = !!user && MANAGER_ROLES.includes(user.role)
  const canImport = !!user && IMPORT_ROLES.includes(user.role)

  const [filters, setFilters] = useState<CurriculumFilters>(DEFAULT_CURRICULUM_FILTERS)
  const [createOpen, setCreateOpen] = useState(false)

  const { data: curricula = [], isLoading } = useCurricula(filters)
  const totalVisible = curricula.length

  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl font-medium tracking-tight">Навчальні плани</h1>
          <p className="text-sm text-muted-foreground">
            {isLoading ? (
              'Завантаження'
            ) : (
              <>
                <span className="tabular-nums">{totalVisible}</span> {pluralPlans(totalVisible)}
              </>
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canImport && (
            <Button asChild size="sm" variant="outline">
              <Link href="/academic-plans/import">
                <FileUp size={16} strokeWidth={1.5} />
                Імпорт з Excel
              </Link>
            </Button>
          )}
          {canManage && (
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus size={16} strokeWidth={1.5} />
              Новий план
            </Button>
          )}
        </div>
      </div>

      <AcademicPlansFilters filters={filters} onChange={setFilters} />
      <AcademicPlansTable curricula={curricula} isLoading={isLoading} filters={filters} />

      {canManage && (
        <CreateCurriculumDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      )}
    </div>
  )
}
