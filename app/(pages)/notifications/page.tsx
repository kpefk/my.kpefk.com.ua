import type { Metadata } from 'next'

import { NotificationsClient } from '@/features/notifications/components/NotificationsClient'

export const metadata: Metadata = {
  title: 'Сповіщення',
}

export default function NotificationsPage() {
  return <NotificationsClient />
}
