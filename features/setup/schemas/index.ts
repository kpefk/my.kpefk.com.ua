import { z } from 'zod'

/**
 * Правила пароля дослівно повторюють бекенд
 * (`CreateFirstAdministratorDto`): щонайменше 8 символів, великі та малі
 * літери, цифри. Якщо зміниться бекенд — міняти й тут, інакше форма
 * пропустить пароль, який сервер відхилить з 400.
 */
export const emailField = z.string().email('Невірний формат email')

export const passwordField = z
  .string()
  .min(8, 'Мінімум 8 символів')
  .regex(/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Потрібні великі та малі літери, а також цифри')

export const firstAdministratorSchema = z
  .object({
    email: emailField,
    password: passwordField,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: 'Паролі не збігаються',
    path: ['confirmPassword'],
  })

export type FirstAdministratorData = z.infer<typeof firstAdministratorSchema>

/**
 * Текст першої помилки або `undefined`.
 *
 * Валідатори полів у цьому проєкті повертають саме РЯДОК — рендер робить
 * `String(field.state.meta.errors[0])`. Якщо віддати сюди zod-схему цілком
 * (form-level `validators`), у `meta.errors` потраплять об'єкти-issue і
 * користувач побачить «[object Object]».
 */
export function firstIssue(schema: z.ZodType, value: unknown): string | undefined {
  return schema.safeParse(value).error?.issues[0]?.message
}
