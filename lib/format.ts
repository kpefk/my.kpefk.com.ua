/** Дата `ДД.ММ.РРРР` (uk-UA); для порожнього значення — тире. */
export function formatDate(date: string | null | undefined): string {
  return date
    ? new Intl.DateTimeFormat('uk-UA', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(new Date(date))
    : '—'
}

/**
 * Форма слова для числа: `[1, 2–4, 5+]` — «1 заміна», «3 заміни», «11 замін».
 */
export function pluralUk(n: number, forms: [string, string, string]): string {
  const abs = Math.abs(n) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) return forms[2]
  if (last === 1) return forms[0]
  if (last >= 2 && last <= 4) return forms[1]
  return forms[2]
}
