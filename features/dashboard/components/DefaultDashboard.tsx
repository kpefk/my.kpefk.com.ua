'use client'

import { USER_ROLE_LABELS, type UserRole } from '@/lib/types/user-role.types'
import { getCurrentAcademicYear } from '@/lib/academic-year'

import { currentSemester, formatAcademicYear } from '../types'
import { useQuickLinks } from './dashboard-links'
import { DashboardSection, PageHeading, QuickLinks } from './dashboard-ui'
import { TeacherSection } from './TeacherSection'

/**
 * Кабінет ролей без власного дашборду (викладач, диспетчер, керівництво).
 * «Швидкі переходи» — один блок, наповнення якого залежить від ролі й
 * картки викладача; з карткою під ним ще й блок «Як викладач».
 */
export function DefaultDashboard({ role, teaches }: { role: UserRole; teaches: boolean }) {
  const links = useQuickLinks(role, teaches)

  const quickLinks =
    links.length > 0 ? (
      <DashboardSection title="Швидкі переходи">
        <QuickLinks links={links} />
      </DashboardSection>
    ) : null

  return (
    <div className="flex flex-col gap-6">
      <PageHeading
        title="Головна"
        context={`${USER_ROLE_LABELS[role]} · ${formatAcademicYear(getCurrentAcademicYear())} н. р., ${currentSemester()} семестр`}
      />

      {role === 'TEACHER' ? (
        <TeacherSection role={role} standalone>
          {quickLinks}
        </TeacherSection>
      ) : (
        <>
          {quickLinks}
          {teaches && <TeacherSection role={role} />}
        </>
      )}
    </div>
  )
}
