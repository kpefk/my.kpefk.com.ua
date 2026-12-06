import type { Metadata } from 'next'

import { TeacherProfileEditClient } from '@/features/teachers/components/profile/TeacherProfileEditClient'

export const metadata: Metadata = {
  title: 'Редагування профілю викладача',
  robots: { index: false },
}

export default async function TeacherProfileEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  return <TeacherProfileEditClient teacherId={id} />
}
