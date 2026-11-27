import type { Metadata } from 'next'

import { ProfileClient } from '@/features/users/components/ProfileClient'

export const metadata: Metadata = {
  title: 'Профіль',
}

export default function ProfilePage() {
  return <ProfileClient />
}
