import { Suspense } from 'react'
import type { Metadata } from 'next'

import { SignInForm } from '@/features/auth/components/sign-in-form'

// Єдина публічна сторінка платформи: сюди потрапляють і боти (решта — за
// авторизацією), тому її індексуємо — інакше сайт не з'являється в пошуку.
export const metadata: Metadata = {
  title: { absolute: 'Вхід — MyKPEFK, цифрова платформа КПЕФК ЛНТУ' },
  alternates: { canonical: '/sign-in' },
}

export default function SignInPage() {
  return (
    <Suspense>
      <SignInForm />
    </Suspense>
  )
}
