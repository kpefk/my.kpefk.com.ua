'use client'

import { useState } from 'react'
import { Eye, EyeOff, Loader2, Mail, Smartphone } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'
import { useAuthStore } from '@/store/auth.store'

import { useChangePassword, useEmailEnable2FA, useGet2FAStatus, useRequestEmailChange } from '../api/security'
import { Disable2FADialog } from './disable-2fa-dialog'
import { TotpSetupDialog } from './totp-setup-dialog'

// ─── 2FA status ───────────────────────────────────────────────────────────────

const METHOD_LABELS: Record<string, string> = {
  EMAIL: 'Увімкнено, код на пошту',
  TOTP: 'Увімкнено, застосунок-автентифікатор',
}

function MethodStatus({ method, email }: { method: string; email?: string | null }) {
  const active = method === 'EMAIL' || method === 'TOTP'
  return (
    <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
      <span
        aria-hidden
        className={cn(
          'size-2 rounded-full',
          active ? 'bg-foreground/70' : 'border border-muted-foreground/50',
        )}
      />
      {active ? METHOD_LABELS[method] : 'Не увімкнено'}
      {active && method === 'EMAIL' && email && <span className="break-all">· {email}</span>}
    </span>
  )
}

// ─── 2FA method card ──────────────────────────────────────────────────────────

interface MethodCardProps {
  icon: React.ReactNode
  title: string
  description: string
  isActive: boolean
  isOtherActive: boolean
  onEnable: () => void
  onDisable: () => void
  enablePending?: boolean
}

function MethodCard({
  icon,
  title,
  description,
  isActive,
  isOtherActive,
  onEnable,
  onDisable,
  enablePending,
}: MethodCardProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 rounded-lg border p-4 transition-colors',
        isActive ? 'border-foreground/20 bg-muted/40' : 'border-border',
      )}
    >
      <div className="flex items-start gap-3">
        <span className="mt-0.5 text-muted-foreground">{icon}</span>
        <div className="min-w-0 space-y-1">
          <p className="flex flex-wrap items-center gap-x-2 text-sm font-medium">
            {title}
            {isActive && (
              <span className="inline-flex items-center gap-2 text-sm font-normal text-muted-foreground">
                <span aria-hidden className="size-2 rounded-full bg-foreground/70" />
                Увімкнено
              </span>
            )}
          </p>
          <p className="text-sm text-muted-foreground">{description}</p>
        </div>
      </div>

      {isActive ? (
        <Button
          size="sm"
          variant="outline"
          onClick={onDisable}
          className="self-start text-destructive hover:bg-destructive/10 hover:text-destructive"
        >
          Вимкнути
        </Button>
      ) : (
        <Button
          size="sm"
          variant="outline"
          onClick={onEnable}
          disabled={isOtherActive || enablePending}
          className="self-start"
          title={isOtherActive ? 'Спочатку вимкніть поточний метод' : undefined}
        >
          {enablePending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
          Підключити
        </Button>
      )}
    </div>
  )
}

// ─── Change password ──────────────────────────────────────────────────────────

function ChangePasswordForm() {
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const [confirm, setConfirm] = useState('')
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNext, setShowNext] = useState(false)
  const changePassword = useChangePassword()

  const mismatch = next && confirm && next !== confirm
  const canSubmit = current.length >= 1 && next.length >= 8 && next === confirm

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    changePassword.mutate(
      { currentPassword: current, newPassword: next },
      {
        onSuccess: () => {
          setCurrent(''); setNext(''); setConfirm('')
        },
      }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="cur-pass">Поточний пароль</Label>
        <div className="relative">
          <Input
            id="cur-pass"
            type={showCurrent ? 'text' : 'password'}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password"
            className="pr-10"
          />
          <button
            type="button"
            aria-label={showCurrent ? 'Сховати пароль' : 'Показати пароль'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            onClick={() => setShowCurrent((v) => !v)}
          >
            {showCurrent ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="new-pass">Новий пароль</Label>
        <div className="relative">
          <Input
            id="new-pass"
            type={showNext ? 'text' : 'password'}
            value={next}
            onChange={(e) => setNext(e.target.value)}
            autoComplete="new-password"
            aria-describedby="new-pass-hint"
            className="pr-10"
          />
          <button
            type="button"
            aria-label={showNext ? 'Сховати пароль' : 'Показати пароль'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            onClick={() => setShowNext((v) => !v)}
          >
            {showNext ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
          </button>
        </div>
        <p id="new-pass-hint" className="text-xs text-muted-foreground">Щонайменше 8 символів</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="conf-pass" className={cn(mismatch && 'text-destructive')}>
          Підтвердження пароля
        </Label>
        <Input
          id="conf-pass"
          type="password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
          autoComplete="new-password"
          className={cn(mismatch && 'border-destructive focus-visible:ring-destructive')}
        />
        {mismatch && <p className="text-xs text-destructive">Паролі не збігаються</p>}
      </div>

      <div className="mt-auto flex justify-end pt-1">
        <Button type="submit" size="sm" disabled={!canSubmit || changePassword.isPending}>
          {changePassword.isPending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
          Змінити пароль
        </Button>
      </div>
    </form>
  )
}

// ─── Change email ─────────────────────────────────────────────────────────────

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function ChangeEmailForm({ currentEmail }: { currentEmail?: string }) {
  const [newEmail, setNewEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const requestEmailChange = useRequestEmailChange()

  const trimmed = newEmail.trim().toLowerCase()
  const invalidFormat = trimmed.length > 0 && !EMAIL_RE.test(trimmed)
  const sameAsCurrent =
    !!currentEmail && trimmed === currentEmail.trim().toLowerCase()
  const canSubmit =
    EMAIL_RE.test(trimmed) && !sameAsCurrent && password.length >= 1

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!canSubmit) return
    requestEmailChange.mutate(
      { newEmail: trimmed, password },
      {
        onSuccess: () => {
          setNewEmail('')
          setPassword('')
        },
      }
    )
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-1 flex-col gap-4">
      {currentEmail && (
        <p className="text-sm text-muted-foreground">
          Поточна адреса: <span className="break-all text-foreground">{currentEmail}</span>
        </p>
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="new-email" className={cn((invalidFormat || sameAsCurrent) && 'text-destructive')}>
          Нова email-адреса
        </Label>
        <Input
          id="new-email"
          type="email"
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          autoComplete="email"
          placeholder="new@kpefk.com.ua"
          className={cn((invalidFormat || sameAsCurrent) && 'border-destructive focus-visible:ring-destructive')}
        />
        {invalidFormat && <p className="text-xs text-destructive">Некоректний формат email</p>}
        {sameAsCurrent && <p className="text-xs text-destructive">Це ваша поточна адреса</p>}
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="email-pass">Поточний пароль</Label>
        <div className="relative">
          <Input
            id="email-pass"
            type={showPassword ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="pr-10"
          />
          <button
            type="button"
            aria-label={showPassword ? 'Сховати пароль' : 'Показати пароль'}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
            onClick={() => setShowPassword((v) => !v)}
          >
            {showPassword ? <EyeOff size={16} strokeWidth={1.5} /> : <Eye size={16} strokeWidth={1.5} />}
          </button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        На нову адресу буде надіслано лист із посиланням для підтвердження. Адреса
        зміниться лише після переходу за посиланням.
      </p>

      <div className="mt-auto flex justify-end pt-1">
        <Button type="submit" size="sm" disabled={!canSubmit || requestEmailChange.isPending}>
          {requestEmailChange.isPending && <Loader2 size={16} strokeWidth={1.5} className="animate-spin" />}
          Змінити email
        </Button>
      </div>
    </form>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export function SecuritySettings() {
  const { data: status, isLoading } = useGet2FAStatus()
  const emailEnable = useEmailEnable2FA()
  const currentEmail = useAuthStore((s) => s.user?.email)

  const [totpSetupOpen, setTotpSetupOpen] = useState(false)
  const [disableOpen, setDisableOpen] = useState(false)

  const method = status?.method ?? 'NONE'
  const isEmailActive = method === 'EMAIL'
  const isTotpActive = method === 'TOTP'
  const isAnyActive = method !== 'NONE'

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <section aria-labelledby="password-heading" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
        <h2 id="password-heading" className="text-base font-medium">Пароль</h2>
        <ChangePasswordForm />
      </section>

      <section aria-labelledby="email-heading" className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6">
        <h2 id="email-heading" className="text-base font-medium">Email</h2>
        <ChangeEmailForm currentEmail={currentEmail} />
      </section>

      <section
        aria-labelledby="twofa-heading"
        className="flex flex-col gap-4 rounded-xl border border-border bg-card p-6 lg:col-span-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
          <h2 id="twofa-heading" className="text-base font-medium">Двофакторна автентифікація</h2>
          {isLoading ? <Skeleton className="h-4 w-48" /> : <MethodStatus method={method} email={status?.email} />}
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            <MethodCard
              icon={<Mail size={18} strokeWidth={1.5} />}
              title="Код на пошту"
              description={`Одноразові коди надходять на email${status?.email ? ` ${status.email}` : ''}`}
              isActive={isEmailActive}
              isOtherActive={isTotpActive}
              onEnable={() => emailEnable.mutate()}
              onDisable={() => setDisableOpen(true)}
              enablePending={emailEnable.isPending}
            />
            <MethodCard
              icon={<Smartphone size={18} strokeWidth={1.5} />}
              title="Застосунок-автентифікатор"
              description="Коди генерує застосунок на телефоні: Google Authenticator, Authy або подібний"
              isActive={isTotpActive}
              isOtherActive={isEmailActive}
              onEnable={() => setTotpSetupOpen(true)}
              onDisable={() => setDisableOpen(true)}
            />
          </div>
        )}
      </section>

      {/* ── Dialogs ──────────────────────────────────────────────────── */}
      <TotpSetupDialog open={totpSetupOpen} onClose={() => setTotpSetupOpen(false)} />
      {isAnyActive && (
        <Disable2FADialog
          open={disableOpen}
          onClose={() => setDisableOpen(false)}
          method={method as 'EMAIL' | 'TOTP'}
        />
      )}
    </div>
  )
}
