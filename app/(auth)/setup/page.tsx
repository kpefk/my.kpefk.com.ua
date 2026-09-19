import type { Metadata } from 'next'

import { SetupForm } from '@/features/setup/components/setup-form'

export const metadata: Metadata = {
  title: 'Первинне налаштування',
  robots: { index: false },
}

export default function SetupPage() {
  return <SetupForm />
}
