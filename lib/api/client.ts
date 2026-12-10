import axios, { AxiosRequestConfig } from 'axios'

import { ApiError } from '@/types/api'
import { getRecaptchaToken, isRecaptchaProtected } from '@/lib/recaptcha'
import { ENDPOINTS } from './endpoints'

declare module 'axios' {
  interface AxiosRequestConfig {
    /**
     * Не перекидати на /sign-in, якщо сесії немає: для публічних сторінок,
     * які лише перевіряють, чи користувач увійшов.
     */
    skipAuthRedirect?: boolean
  }
}

let isRefreshing = false
let failedQueue: Array<{
  resolve: (value: unknown) => void
  reject: (reason?: unknown) => void
}> = []

function processQueue(error: unknown) {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error)
    else resolve(undefined)
  })
  failedQueue = []
}

// Запити, у яких 401 означає «хибні облікові дані», а не «сесія завершилась»:
// вхід, реєстрація, відновлення пароля, перевірка поточного пароля. Для них не
// пробуємо refresh і не перекидаємо на /sign-in — інакше сторінка
// перезавантажується і форма не встигає показати помилку.
const CREDENTIAL_CHECK_PATHS: readonly string[] = [
  ENDPOINTS.AUTH.LOGIN,
  ENDPOINTS.AUTH.REGISTER,
  ENDPOINTS.AUTH.OAUTH_TWO_FACTOR,
  ENDPOINTS.PASSWORD_RECOVERY.RESET,
  ENDPOINTS.USERS.CHANGE_PASSWORD,
  ENDPOINTS.USERS.REQUEST_EMAIL_CHANGE,
]
const CREDENTIAL_CHECK_PREFIXES: readonly string[] = [ENDPOINTS.PASSWORD_RECOVERY.NEW('')]

export function isCredentialCheckRequest(url: string | undefined): boolean {
  if (!url) return false
  const path = url.split('?')[0] ?? url
  return (
    CREDENTIAL_CHECK_PATHS.includes(path) ||
    CREDENTIAL_CHECK_PREFIXES.some((prefix) => path.startsWith(prefix))
  )
}

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
})

// Request interceptor — attaches a reCAPTCHA token to protected auth endpoints.
api.interceptors.request.use(
  async (config) => {
    if (isRecaptchaProtected(config.url)) {
      const token = await getRecaptchaToken('auth')
      if (token) config.headers.set('recaptcha', token)
    }
    return config
  },
  (error) => Promise.reject(error)
)

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config as AxiosRequestConfig & { _retry?: boolean }
    const status: number = error.response?.status ?? 0
    const data = error.response?.data as
      | { message?: string | string[]; errorMessage?: string }
      | undefined

    const rawMessage = data?.message
    const normalizedMessage = Array.isArray(rawMessage)
      ? rawMessage.join('; ')
      : (rawMessage ?? data?.errorMessage ?? 'Сталася невідома помилка')
    const errors = Array.isArray(rawMessage) ? rawMessage : undefined

    if (status === 401 && !originalRequest._retry && !isCredentialCheckRequest(originalRequest.url)) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject })
        })
          .then(() => api(originalRequest))
          .catch((e) => Promise.reject(e))
      }

      originalRequest._retry = true
      isRefreshing = true

      try {
        await api.post(ENDPOINTS.AUTH.REFRESH)
        processQueue(null)
        return api(originalRequest)
      } catch {
        const sessionError = new ApiError('Сесія завершена', 401)
        processQueue(sessionError)
        if (typeof window !== 'undefined') {
          const { useAuthStore } = await import('@/store/auth.store')
          useAuthStore.getState().logout()
          if (!originalRequest.skipAuthRedirect) window.location.href = '/sign-in'
        }
        return Promise.reject(sessionError)
      } finally {
        isRefreshing = false
      }
    }

    // `data` передаємо цілком: структуровані деталі помилки (напр.
    // blockingConflicts при публікації розкладу) інакше губляться тут.
    return Promise.reject(
      new ApiError(
        normalizedMessage,
        status,
        errors,
        data,
        status === 401 && isCredentialCheckRequest(originalRequest.url)
      )
    )
  }
)

export const apiGet = <T>(url: string, config?: Parameters<typeof api.get>[1]) =>
  api.get<T>(url, config).then((r) => r.data)

export const apiPost = <T>(url: string, data?: unknown, config?: Parameters<typeof api.post>[2]) =>
  api.post<T>(url, data, config).then((r) => r.data)

export const apiPatch = <T>(
  url: string,
  data?: unknown,
  config?: Parameters<typeof api.patch>[2]
) => api.patch<T>(url, data, config).then((r) => r.data)

export const apiPut = <T>(url: string, data?: unknown, config?: Parameters<typeof api.put>[2]) =>
  api.put<T>(url, data, config).then((r) => r.data)

export const apiDelete = <T>(url: string, config?: Parameters<typeof api.delete>[1]) =>
  api.delete<T>(url, config).then((r) => r.data)
