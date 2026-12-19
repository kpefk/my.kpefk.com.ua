import type { Metadata } from 'next'

import { AppAccessTokens } from '@/features/auth/components/app-access-tokens'
import { SecuritySettings } from '@/features/auth/components/security-settings'

export const metadata: Metadata = {
  title: 'Безпека',
}

export default function ProfileSettingsPage() {
  return (
    <div className="flex flex-col gap-6 p-4 sm:p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-medium tracking-tight">Безпека облікового запису</h1>
        <p className="text-sm text-muted-foreground">Пароль, email для входу, двофакторна автентифікація і підключені застосунки</p>
      </div>
      <SecuritySettings />
      <AppAccessTokens />
    </div>
  )
}
