'use client'

import { KeyRound } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { useApiTokens } from '@/features/auth/api/app-access'
import { RevokeTokenButton } from '@/features/auth/components/revoke-token-button'
import type { ApiTokenDto } from '@/features/auth/types'

import { useApiKeyScopes } from '../api'
import type { ApiKeyScopeDto } from '../types'

const date = new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' })
const dateTime = new Intl.DateTimeFormat('uk-UA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

function describeScopes(scopes: string[], catalog: ApiKeyScopeDto[] | undefined): string {
  return scopes
    .map((scope) => {
      const info = catalog?.find((item) => item.scope === scope)
      return info ? `${info.resourceName}: ${info.action === 'read' ? 'перегляд' : 'зміни'}` : scope
    })
    .join(', ')
}

function KeyRow({ apiKey, catalog }: { apiKey: ApiTokenDto; catalog: ApiKeyScopeDto[] | undefined }) {
  return (
    <li className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 py-3 sm:flex-nowrap">
      <div className="flex min-w-0 items-start gap-3">
        <KeyRound size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium break-words">{apiKey.name}</p>
          <p className="text-sm text-muted-foreground">{describeScopes(apiKey.scopes, catalog)}</p>
          <p className="text-xs text-muted-foreground">
            Діє до {date.format(new Date(apiKey.expiresAt))}
            {' · '}
            {apiKey.lastUsedAt
              ? `останній запит ${dateTime.format(new Date(apiKey.lastUsedAt))}`
              : 'ще не використовувався'}
          </p>
        </div>
      </div>
      <RevokeTokenButton
        tokenId={apiKey.id}
        title={`Відкликати ключ «${apiKey.name}»?`}
        description="Програми з цим ключем одразу втратять доступ. Відновити ключ не можна, лише створити новий."
      />
    </li>
  )
}

export function ApiKeyList() {
  const { data, isLoading, isError } = useApiTokens()
  const { data: catalog } = useApiKeyScopes()
  const keys = data?.filter((token) => token.kind === 'PERSONAL') ?? []

  return (
    <section
      aria-labelledby="api-keys-heading"
      className="flex flex-col gap-2 rounded-xl border border-border bg-card p-6"
    >
      <h2 id="api-keys-heading" className="text-base font-medium">
        Ваші ключі
      </h2>
      {isLoading ? (
        <Skeleton className="h-16" />
      ) : isError ? (
        <p className="text-sm text-muted-foreground">Не вдалося завантажити ключі. Оновіть сторінку.</p>
      ) : keys.length > 0 ? (
        <ul className="divide-y divide-border">
          {keys.map((apiKey) => (
            <KeyRow key={apiKey.id} apiKey={apiKey} catalog={catalog} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          Поки що жодного. Створіть ключ, щоб ваш бот чи програма отримували дані з MyKPEFK.
        </p>
      )}
    </section>
  )
}
