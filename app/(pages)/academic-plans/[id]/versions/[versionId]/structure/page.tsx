import type { Metadata } from 'next'

import { VersionStructureClient } from '@/features/academic-plans/components/VersionStructureClient'

export const metadata: Metadata = {
  title: 'Структура навчального плану',
}

export default function StructurePage() {
  return <VersionStructureClient />
}
