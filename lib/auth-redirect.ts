/**
 * Повернення на сторінку після входу: `/sign-in?next=/device?code=…`.
 * Приймаємо лише внутрішній шлях — інакше `?next=` став би відкритим редиректом.
 */
export function safeNextPath(raw: string | null | undefined): string | null {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/\\')) return null
  if (raw.startsWith('/sign-in')) return null
  return raw
}

/** Адреса входу, яка після успіху поверне на `current` (шлях + query). */
export function signInUrl(current?: string): string {
  const next = safeNextPath(current)
  return next && next !== '/' ? `/sign-in?next=${encodeURIComponent(next)}` : '/sign-in'
}
