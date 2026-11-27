import type { Metadata } from 'next'

import { CurriculumOverviewClient } from '@/features/academic-plans/components/CurriculumOverviewClient'

export const metadata: Metadata = {
  title: 'Навчальний план',
}

export default function CurriculumOverviewPage() {
  return <CurriculumOverviewClient />
}
