import type { Metadata } from 'next'

import { JournalGridClient } from '@/features/attendance/components/JournalGridClient'

export const metadata: Metadata = {
  title: 'Журнал групи',
}

export default function JournalPage() {
  return <JournalGridClient />
}
