import type { Metadata } from 'next'

import { ApiKeysClient } from '@/features/api-keys/components/ApiKeysClient'

export const metadata: Metadata = {
  title: 'API-ключі',
}

export default function ApiKeysPage() {
  return <ApiKeysClient />
}
