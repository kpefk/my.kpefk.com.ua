/**
 * Запити до бекенду з СЕРВЕРА Next.js — лише для публічних сторінок із
 * серверним рендерингом (SEO): профіль викладача, sitemap.xml. Без кук і
 * сесії: дані ті самі, що бачить гість. Усе авторизоване йде через
 * lib/api/client.ts у браузері.
 *
 * API_INTERNAL_URL (необов'язкова) — адреса бекенду у внутрішній мережі
 * Docker, щоб не ходити через публічний Traefik; без неї — NEXT_PUBLIC_API_URL.
 */
const API_URL = (
  process.env.API_INTERNAL_URL ??
  process.env.NEXT_PUBLIC_API_URL ??
  'http://localhost:4000'
).replace(/\/+$/, '')

export class ServerApiError extends Error {
  constructor(
    readonly statusCode: number,
    path: string,
  ) {
    super(`GET ${path} → ${statusCode}`)
    this.name = 'ServerApiError'
  }
}

/** GET із кешем Next.js на `revalidate` секунд (ISR). */
export async function serverGet<T>(path: string, { revalidate }: { revalidate: number }): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { Accept: 'application/json' },
    next: { revalidate },
  })
  if (!response.ok) throw new ServerApiError(response.status, path)
  return (await response.json()) as T
}
