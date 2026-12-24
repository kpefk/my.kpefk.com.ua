'use client'

import { ChevronRight, Download, Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'

import { useApiKeyScopes, useDownloadOpenApi } from '../api'
import type { ApiKeyScopeDto } from '../types'
import { groupScopes } from './group-scopes'

function EndpointList({ scope, title }: { scope: ApiKeyScopeDto; title: string }) {
  return (
    <div className="space-y-2">
      <h4 className="text-sm text-muted-foreground">
        {title} · <code className="font-mono">{scope.scope}</code>
      </h4>
      <ul className="space-y-3">
        {scope.endpoints.map((endpoint) => (
          <li key={`${endpoint.method} ${endpoint.path}`} className="space-y-0.5 text-sm">
            <p className="font-mono break-all">
              <span className="mr-2 font-medium">{endpoint.method}</span>
              {endpoint.path}
            </p>
            {endpoint.summary && <p className="text-muted-foreground">{endpoint.summary}</p>}
            {endpoint.query.length > 0 && (
              <p className="text-muted-foreground">
                Параметри:{' '}
                {endpoint.query.map((param, i) => (
                  <span key={param.name}>
                    {i > 0 && ', '}
                    <code className="font-mono text-foreground">{param.name}</code>
                    {!param.required && ' (необов’язковий)'}
                  </span>
                ))}
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Маршрути, доступні ключам поточної ролі, — перелік приходить із бекенду. */
export function ApiReference() {
  const { data, isLoading } = useApiKeyScopes()
  const download = useDownloadOpenApi()

  return (
    <section
      aria-labelledby="api-reference-heading"
      className="flex min-w-0 flex-col gap-4 rounded-xl border border-border bg-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="space-y-1">
          <h2 id="api-reference-heading" className="text-base font-medium">
            Доступні методи
          </h2>
          <p className="text-sm text-muted-foreground">
            Усе, що можна відкрити ключу у вашій ролі. Файл OpenAPI підходить для Postman і генераторів коду.
          </p>
        </div>
        <Button variant="outline" size="sm" disabled={download.isPending} onClick={() => download.mutate()}>
          {download.isPending ? (
            <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />
          ) : (
            <Download size={16} strokeWidth={1.5} />
          )}
          Завантажити OpenAPI
        </Button>
      </div>

      {isLoading ? (
        <Skeleton className="h-48" />
      ) : data ? (
        <div className="divide-y divide-border">
          {groupScopes(data).map((group) => (
            <details key={group.resource} className="group py-3">
              <summary className="flex cursor-pointer list-none items-center gap-2 text-sm font-medium [&::-webkit-details-marker]:hidden">
                <ChevronRight
                  size={16}
                  strokeWidth={1.5}
                  className="shrink-0 text-muted-foreground transition-transform group-open:rotate-90"
                />
                {group.name}
              </summary>
              <div className="space-y-5 pt-3 pl-6">
                {group.read && <EndpointList scope={group.read} title="Перегляд" />}
                {group.write && <EndpointList scope={group.write} title="Зміни" />}
              </div>
            </details>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">Не вдалося завантажити перелік методів. Оновіть сторінку.</p>
      )}
    </section>
  )
}
