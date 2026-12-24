'use client'

import { KeyRound } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/store/auth.store'

import { useApiTokens } from '../api/app-access'
import type { ApiTokenDto } from '../types'
import { RevokeTokenButton } from './revoke-token-button'

const dateTime = new Intl.DateTimeFormat('uk-UA', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const date = new Intl.DateTimeFormat('uk-UA', { day: '2-digit', month: '2-digit', year: 'numeric' })

function TokenRow({ token }: { token: ApiTokenDto }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
      <div className="flex min-w-0 items-start gap-3">
        <KeyRound size={18} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 space-y-0.5">
          <p className="truncate text-sm font-medium">{token.name}</p>
          <p className="text-xs text-muted-foreground">
            Підключено {dateTime.format(new Date(token.createdAt))} · діє до {date.format(new Date(token.expiresAt))}
            {' · '}
            {token.lastUsedAt
              ? `останній запит ${dateTime.format(new Date(token.lastUsedAt))}`
              : 'ще не використовувався'}
          </p>
        </div>
      </div>

      <RevokeTokenButton
        tokenId={token.id}
        title={`Відкликати доступ «${token.name}»?`}
        description="Застосунок одразу втратить доступ до вашого акаунта. Щоб підключити його знову, доведеться ще раз підтвердити запит у браузері."
      />
    </li>
  )
}

/** Застосунки (MCP-сервери, скрипти), яким користувач дозволив діяти від свого імені. */
export function AppAccessTokens() {
  const role = useAuthStore((s) => s.user?.role)
  const { data, isLoading } = useApiTokens()
  // Персональні ключі мають власну сторінку /api-keys.
  const tokens = data?.filter((token) => token.kind !== 'PERSONAL')

  // Студентам підключати застосунки не можна (бекенд відхиляє запит), тож і секція їм ні до чого.
  if (role === 'STUDENT') return null

  return (
    <section
      aria-labelledby="app-access-heading"
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6"
    >
      <div className="space-y-1">
        <h2 id="app-access-heading" className="text-base font-medium">
          Підключені застосунки
        </h2>
        <p className="text-sm text-muted-foreground">
          Застосунки, яким ви дозволили працювати від вашого імені, напр. MCP-сервер навчальних планів. Доступ діє 30
          днів, потім застосунок попросить підтвердження знову.
        </p>
      </div>

      {isLoading ? (
        <div className="space-y-2">
          <Skeleton className="h-12" />
          <Skeleton className="h-12" />
        </div>
      ) : tokens && tokens.length > 0 ? (
        <ul className="divide-y divide-border">
          {tokens.map((token) => (
            <TokenRow key={token.id} token={token} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">Жоден застосунок не має доступу до вашого акаунта.</p>
      )}
    </section>
  )
}
