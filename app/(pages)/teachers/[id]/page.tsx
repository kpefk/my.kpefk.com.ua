import type { Metadata } from 'next'

import { TeacherProfileClient } from '@/features/teachers/components/profile/TeacherProfileClient'

export const metadata: Metadata = {
  title: 'Профіль викладача',
}

export default function TeacherProfilePage() {
  return <TeacherProfileClient />
}
