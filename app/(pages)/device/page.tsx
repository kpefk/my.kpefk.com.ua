import { Suspense } from 'react'
import type { Metadata } from 'next'

import { DeviceApproval } from '@/features/auth/components/device-approval'

export const metadata: Metadata = {
  title: 'Підключення застосунку',
}

export default function DevicePage() {
  return (
    <Suspense>
      <DeviceApproval />
    </Suspense>
  )
}
