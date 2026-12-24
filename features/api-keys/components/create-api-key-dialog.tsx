'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Field, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'

import { useApiKeyScopes, useCreateApiKey } from '../api'
import { API_KEY_TTL_DAYS, type ApiKeyScopeDto, type ApiKeyTtlDays } from '../types'
import { CopyButton } from './copy-button'
import { groupScopes } from './group-scopes'

const TTL_LABELS: Record<ApiKeyTtlDays, string> = {
  30: '30 днів',
  90: '90 днів',
  180: '180 днів',
  365: '1 рік',
}

interface ScopeCheckboxProps {
  scope: ApiKeyScopeDto | undefined
  label: string
  selected: ReadonlySet<string>
  onToggle: (scope: string) => void
}

function ScopeCheckbox({ scope, label, selected, onToggle }: ScopeCheckboxProps) {
  if (!scope) return <span aria-hidden />
  const id = `scope-${scope.scope}`
  return (
    <span className="flex items-center gap-2">
      <Checkbox id={id} checked={selected.has(scope.scope)} onCheckedChange={() => onToggle(scope.scope)} />
      <label htmlFor={id} className="cursor-pointer text-sm">
        {label}
        <span className="sr-only">: {scope.resourceName}</span>
      </label>
    </span>
  )
}

function CreateForm({ onCreated }: { onCreated: (key: string) => void }) {
  const scopes = useApiKeyScopes()
  const create = useCreateApiKey()
  const [name, setName] = useState('')
  const [ttl, setTtl] = useState<ApiKeyTtlDays>(90)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())

  const toggle = (scope: string) =>
    setSelected((prev) => {
      const next = new Set(prev)
      if (!next.delete(scope)) next.add(scope)
      return next
    })

  const canSubmit = name.trim().length > 0 && selected.size > 0 && !create.isPending

  return (
    <form
      className="contents"
      onSubmit={(e) => {
        e.preventDefault()
        if (!canSubmit) return
        create.mutate(
          { name: name.trim(), scopes: [...selected], expiresInDays: ttl },
          { onSuccess: (created) => onCreated(created.key) }
        )
      }}
    >
      <DialogHeader>
        <DialogTitle>Новий API-ключ</DialogTitle>
        <DialogDescription>Програма з цим ключем діятиме від вашого імені в межах вибраних прав.</DialogDescription>
      </DialogHeader>

      <div className="grid gap-4 sm:grid-cols-[1fr_9rem]">
        <Field>
          <FieldLabel htmlFor="api-key-name">Назва</FieldLabel>
          <Input
            id="api-key-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Telegram-бот розкладу"
            maxLength={80}
            autoComplete="off"
            autoFocus
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="api-key-ttl">Діє</FieldLabel>
          <Select value={String(ttl)} onValueChange={(value) => setTtl(Number(value) as ApiKeyTtlDays)}>
            <SelectTrigger id="api-key-ttl" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {API_KEY_TTL_DAYS.map((days) => (
                <SelectItem key={days} value={String(days)}>
                  {TTL_LABELS[days]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </div>

      <fieldset className="flex min-h-0 flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Права</legend>
        {scopes.isLoading ? (
          <Skeleton className="h-64" />
        ) : scopes.data ? (
          <ul className="max-h-[45vh] divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {groupScopes(scopes.data).map((group) => (
              <li
                key={group.resource}
                className="grid grid-cols-2 items-center gap-x-4 gap-y-2 px-3 py-2.5 sm:grid-cols-[1fr_6.5rem_5.5rem]"
              >
                <span className="col-span-2 text-sm font-medium sm:col-span-1">{group.name}</span>
                <ScopeCheckbox scope={group.read} label="Перегляд" selected={selected} onToggle={toggle} />
                <ScopeCheckbox scope={group.write} label="Зміни" selected={selected} onToggle={toggle} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-destructive">Не вдалося завантажити перелік прав. Закрийте вікно й спробуйте ще раз.</p>
        )}
      </fieldset>

      <DialogFooter>
        <Button type="submit" disabled={!canSubmit}>
          {create.isPending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
          Створити ключ
        </Button>
      </DialogFooter>
    </form>
  )
}

function CreatedKey({ apiKey, onClose }: { apiKey: string; onClose: () => void }) {
  return (
    <>
      <DialogHeader>
        <DialogTitle>Ключ створено</DialogTitle>
        <DialogDescription>
          Скопіюйте його зараз: після закриття вікна побачити ключ знову не можна, лише створити новий.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col items-start gap-3">
        <code className="w-full rounded-lg bg-muted p-3 font-mono text-sm break-all select-all">{apiKey}</code>
        <CopyButton text={apiKey} label="Скопіювати ключ" />
        <p className="text-sm text-muted-foreground">
          Не публікуйте ключ у GitHub і не надсилайте в чати: хто має ключ, той діє від вашого імені.
        </p>
      </div>
      <DialogFooter>
        <Button onClick={onClose}>Готово</Button>
      </DialogFooter>
    </>
  )
}

export function CreateApiKeyDialog() {
  const [open, setOpen] = useState(false)
  const [createdKey, setCreatedKey] = useState<string | null>(null)

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) setCreatedKey(null)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button>Створити ключ</Button>
      </DialogTrigger>
      {/* Клік повз вікно не має закрити єдиний показ ключа. */}
      <DialogContent
        className="sm:max-w-lg"
        onInteractOutside={(e) => {
          if (createdKey) e.preventDefault()
        }}
      >
        {createdKey ? (
          <CreatedKey apiKey={createdKey} onClose={() => handleOpenChange(false)} />
        ) : (
          <CreateForm onCreated={setCreatedKey} />
        )}
      </DialogContent>
    </Dialog>
  )
}
