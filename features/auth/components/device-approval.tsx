'use client'

import { useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { CheckCircle2, Loader2, ShieldAlert, XCircle } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { ApiError } from '@/types/api'

import { useDecideDeviceRequest, useDeviceRequest } from '../api/app-access'

/** Код з MCP-сервера: XXXX-XXXX; регістр і дефіс користувач може не дотримати. */
function normalizeCode(raw: string): string | null {
  const letters = raw.toUpperCase().replace(/[^A-Z]/g, '')
  return letters.length === 8 ? `${letters.slice(0, 4)}-${letters.slice(4)}` : null
}

function CodeForm({ onSubmit }: { onSubmit: (code: string) => void }) {
  const [value, setValue] = useState('')
  const code = normalizeCode(value)

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (code) onSubmit(code)
      }}
    >
      <Field>
        <FieldLabel htmlFor="device-code">Код із застосунку</FieldLabel>
        <Input
          id="device-code"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="BCDF-GHJK"
          autoComplete="off"
          autoFocus
          className="font-mono tracking-widest uppercase"
        />
        <FieldDescription>Застосунок показує його разом із посиланням на цю сторінку.</FieldDescription>
      </Field>
      <div className="flex justify-end">
        <Button type="submit" disabled={!code}>
          Далі
        </Button>
      </div>
    </form>
  )
}

function Outcome({ approved }: { approved: boolean }) {
  return (
    <div className="flex items-start gap-3">
      {approved ? (
        <CheckCircle2 size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400" />
      ) : (
        <XCircle size={20} strokeWidth={1.5} className="mt-0.5 shrink-0 text-muted-foreground" />
      )}
      <div className="space-y-1">
        <p className="font-medium">{approved ? 'Доступ надано' : 'Запит відхилено'}</p>
        <p className="text-sm text-muted-foreground">
          {approved
            ? 'Можна повернутися до застосунку: він підключиться сам за кілька секунд. Відкликати доступ можна в розділі «Безпека» профілю.'
            : 'Застосунок не отримав доступу до вашого акаунта. Цю сторінку можна закрити.'}
        </p>
      </div>
    </div>
  )
}

function requestErrorText(error: unknown): string {
  if (error instanceof ApiError && error.statusCode === 403)
    return 'Ваша роль не дозволяє підключати застосунки до акаунта.'
  if (error instanceof ApiError && error.statusCode === 404)
    return 'Запит не знайдено або його строк минув (10 хвилин). Запустіть вхід у застосунку ще раз.'
  return error instanceof Error ? error.message : 'Не вдалося завантажити запит.'
}

/** Сторінка /device: користувач підтверджує запит застосунку (MCP) на доступ від свого імені. */
export function DeviceApproval() {
  const searchParams = useSearchParams()
  const [userCode, setUserCode] = useState<string | null>(() => normalizeCode(searchParams.get('code') ?? ''))
  const request = useDeviceRequest(userCode)
  const decide = useDecideDeviceRequest()

  return (
    <div className="mx-auto flex w-full max-w-lg flex-col gap-6 p-4 sm:p-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-medium tracking-tight">Підключення застосунку</h1>
        <p className="text-sm text-muted-foreground">Дозвіл застосунку працювати з MyKPEFK від вашого імені</p>
      </div>

      <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-6">
        {!userCode ? (
          <CodeForm onSubmit={setUserCode} />
        ) : request.isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-12" />
            <Skeleton className="h-16" />
          </div>
        ) : request.isError ? (
          <div className="flex flex-col gap-4">
            <p className="text-sm">{requestErrorText(request.error)}</p>
            <div>
              <Button variant="outline" size="sm" onClick={() => setUserCode(null)}>
                Ввести інший код
              </Button>
            </div>
          </div>
        ) : request.data && request.data.status !== 'PENDING' ? (
          <Outcome approved={request.data.status !== 'DENIED'} />
        ) : request.data ? (
          <>
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Застосунок просить доступ до вашого акаунта</p>
              <p className="text-lg font-medium">{request.data.clientName}</p>
            </div>

            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Код запиту</p>
              <p className="font-mono text-2xl tracking-[0.2em]">{request.data.userCode}</p>
            </div>

            <div className="flex items-start gap-3 rounded-lg bg-muted p-4 text-sm">
              <ShieldAlert size={18} strokeWidth={1.5} className="mt-0.5 shrink-0" />
              <p>
                Дозволяйте, лише якщо ви самі щойно запустили цей застосунок і він показав такий самий код. Протягом 30
                днів він зможе робити все, що можете ви. Якщо посилання вам надіслав хтось інший, відхиліть запит.
              </p>
            </div>

            <div className="flex flex-wrap justify-end gap-2">
              <Button
                variant="outline"
                disabled={decide.isPending}
                onClick={() => decide.mutate({ userCode: request.data.userCode, approve: false })}
              >
                Відхилити
              </Button>
              <Button
                disabled={decide.isPending}
                onClick={() => decide.mutate({ userCode: request.data.userCode, approve: true })}
              >
                {decide.isPending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
                Дозволити
              </Button>
            </div>
          </>
        ) : null}
      </section>
    </div>
  )
}
