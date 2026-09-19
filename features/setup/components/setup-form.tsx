'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from '@tanstack/react-form'
import { Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { toast } from 'sonner'

import { Button } from '@/components/ui/button'
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

import { useCreateFirstAdministrator, useSetupStatus } from '../api'
import { emailField, firstAdministratorSchema, firstIssue, passwordField } from '../schemas'

export function SetupForm({ className, ...props }: React.ComponentProps<'form'>) {
  const router = useRouter()
  const [showPassword, setShowPassword] = useState(false)
  const status = useSetupStatus()
  const createAdmin = useCreateFirstAdministrator()

  // Налаштування вже виконано — сторінка більше не має сенсу. Бекенд усе одно
  // віддасть 409, але краще не показувати форму, яку неможливо надіслати.
  useEffect(() => {
    if (status.data?.needsSetup === false) {
      toast.info('Систему вже налаштовано.')
      router.replace('/sign-in')
    }
  }, [status.data?.needsSetup, router])

  const form = useForm({
    defaultValues: { email: '', password: '', confirmPassword: '' },
    onSubmit: async ({ value }) => {
      // Підстраховка на випадок, коли жодне поле не змінювали і onChange-валідатори
      // не спрацювали: перевіряємо повну схему разом із правилом збігу паролів.
      const parsed = firstAdministratorSchema.safeParse(value)
      if (!parsed.success) {
        toast.error(parsed.error.issues[0]?.message ?? 'Перевірте заповнення полів')
        return
      }

      try {
        await createAdmin.mutateAsync({
          email: value.email,
          password: value.password,
        })
        router.replace('/sign-in')
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : 'Не вдалося створити адміністратора',
        )
      }
    },
  })

  if (status.isPending) {
    return (
      <div className="flex flex-col gap-3">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    )
  }

  return (
    <form
      className={cn('flex flex-col gap-6', className)}
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
      {...props}
    >
      <FieldGroup className="flex flex-col gap-3">
        <div className="flex flex-col items-center gap-1 text-center mb-1">
          <ShieldCheck className="size-8 text-primary mb-1" />
          <h1 className="text-2xl font-bold">Первинне налаштування</h1>
          <p className="text-sm text-balance text-muted-foreground">
            У системі ще немає жодного користувача. Створіть обліковий запис адміністратора —
            він отримає повні права.
          </p>
        </div>

        <form.Field
          name="email"
          validators={{ onChange: ({ value }) => firstIssue(emailField, value) }}
        >
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>
                Email <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id={field.name}
                type="email"
                placeholder="admin@kpefk.com.ua"
                autoComplete="email"
                required
                className="bg-background"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.length > 0 && (
                <p className="text-sm text-destructive">{String(field.state.meta.errors[0])}</p>
              )}
            </Field>
          )}
        </form.Field>

        <form.Field
          name="password"
          validators={{ onChange: ({ value }) => firstIssue(passwordField, value) }}
        >
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>
                Пароль <span className="text-destructive">*</span>
              </FieldLabel>
              <div className="relative">
                <Input
                  id={field.name}
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  className="bg-background pr-10"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                  aria-label={showPassword ? 'Приховати пароль' : 'Показати пароль'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Щонайменше 8 символів, великі та малі літери, цифри.
              </p>
              {field.state.meta.errors.length > 0 && (
                <p className="text-sm text-destructive">{String(field.state.meta.errors[0])}</p>
              )}
            </Field>
          )}
        </form.Field>

        <form.Field
          name="confirmPassword"
          validators={{
            onChange: ({ value, fieldApi }) =>
              value === fieldApi.form.getFieldValue('password')
                ? undefined
                : 'Паролі не збігаються',
          }}
        >
          {(field) => (
            <Field>
              <FieldLabel htmlFor={field.name}>
                Підтвердження паролю <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id={field.name}
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                className="bg-background"
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.length > 0 && (
                <p className="text-sm text-destructive">{String(field.state.meta.errors[0])}</p>
              )}
            </Field>
          )}
        </form.Field>

        <Button
          type="submit"
          className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
          disabled={createAdmin.isPending}
        >
          {createAdmin.isPending ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            'Створити адміністратора'
          )}
        </Button>

        <p className="text-center text-xs text-muted-foreground">
          Цей крок доступний лише один раз. Наступних користувачів створює адміністратор
          у розділі керування користувачами.
        </p>
      </FieldGroup>
    </form>
  )
}
