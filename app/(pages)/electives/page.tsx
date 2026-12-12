import type { Metadata } from 'next'

import { ElectivesClient } from '@/components/electives/ElectivesClient'

export const metadata: Metadata = {
  title: 'Вибіркові освітні компоненти',
}

export default function ElectivesPage() {
  return <ElectivesClient />
}
