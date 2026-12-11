import type { Metadata } from 'next'

import { ElectivesAdminClient } from '@/components/electives/ElectivesAdminClient'

export const metadata: Metadata = {
  title: 'Адміністрування ВК',
}

export default function ElectivesAdminPage() {
  return <ElectivesAdminClient />
}
